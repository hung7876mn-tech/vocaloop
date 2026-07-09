import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, IsNull, Not, Repository } from 'typeorm';
import { RankedBot } from './ranked-bot.entity';
import { RankedWeeklyEntry } from './ranked-weekly-entry.entity';
import { RankedSessionEvent } from './ranked-session-event.entity';
import { tierFromExp, nextTierExp, type RankTier } from './ranked-utils';
import { User } from '../users/user.entity';

@Injectable()
export class RankedService {
  private readonly logger = new Logger(RankedService.name);

  private botsInitialized = false;

  /** Bot personality roster – each bot has a realistic Vietnamese name
   *  and a diligence level (0–1) that controls how much EXP they gain per tick.
   *  Higher diligence = more competitive bot = more motivation for real players. */
  private static readonly BOT_ROSTER = [
    { botKey: 'bot-1',  username: 'Minh Khoa',   diligence: 0.95 },  // Rất chăm – luôn top đầu
    { botKey: 'bot-2',  username: 'Thu Hà',     diligence: 0.85 },  // Chăm chỉ ổn định
    { botKey: 'bot-3',  username: 'Đức Anh',    diligence: 0.72 },  // Nhiệt tình
    { botKey: 'bot-4',  username: 'Lan Phương', diligence: 0.60 },  // Trung bình khá
    { botKey: 'bot-5',  username: 'Tùng Dương', diligence: 0.50 },  // Vừa phải
    { botKey: 'bot-6',  username: 'Ngọc Hân',   diligence: 0.42 },  // Thỉnh thoảng học
    { botKey: 'bot-7',  username: 'Hải Đăng',   diligence: 0.33 },  // Ít khi học
    { botKey: 'bot-8',  username: 'Quỳnh Anh',  diligence: 0.25 },  // Hiếm khi onl
    { botKey: 'bot-9',  username: 'Thanh Tùng', diligence: 0.18 },  // Gần như bỏ cuộc
    { botKey: 'bot-10', username: 'Bích Ngọc',  diligence: 0.10 },  // Rất lười
  ];

  constructor(
    @InjectRepository(RankedBot) private botRepo: Repository<RankedBot>,
    @InjectRepository(RankedWeeklyEntry) private weeklyRepo: Repository<RankedWeeklyEntry>,
    @InjectRepository(RankedSessionEvent) private sessionRepo: Repository<RankedSessionEvent>,
    @InjectRepository(User) private userRepo: Repository<User>,
  ) {}

  private getWeekKey(d: Date = new Date()): string {
    const tmp = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
    const dayNum = tmp.getUTCDay() || 7;
    tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
    const weekNo = Math.ceil(((tmp.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
    return `${tmp.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
  }

  async ensureBotsInitialized(): Promise<void> {
    if (this.botsInitialized) return;
    this.botsInitialized = true;

    try {
      const existingBots = await this.botRepo.find();

      if (existingBots.length === 0) {
        for (const r of RankedService.BOT_ROSTER) {
          try {
            await this.botRepo.save(this.botRepo.create({
              botKey: r.botKey,
              username: r.username,
              diligence: r.diligence,
              lifetimeExp: 0,
            }));
          } catch (e) {
            this.logger.warn(`Bot ${r.botKey} may already exist, skipping`);
          }
        }
        this.logger.log('Ranked bots initialized: 10 bots created with Vietnamese names & diligence');
      } else {
        const rosterMap = new Map(RankedService.BOT_ROSTER.map(r => [r.botKey, r]));
        const botsToUpdate = existingBots
          .filter(bot => {
            const roster = rosterMap.get(bot.botKey);
            return roster && (bot.username !== roster.username || bot.diligence !== roster.diligence);
          })
          .map(bot => {
            const roster = rosterMap.get(bot.botKey)!;
            bot.username = roster.username;
            bot.diligence = roster.diligence;
            return bot;
          });

        if (botsToUpdate.length > 0) {
          await this.botRepo.save(botsToUpdate);
          this.logger.log(`Synced ${botsToUpdate.length} ranked bot profiles`);
        }
      }
    } catch (e) {
      this.logger.error('Failed to initialize ranked bots', e);
    }

    await this.ensureBotWeeklyEntries();
  }

  private async ensureBotWeeklyEntries(): Promise<void> {
    const weekKey = this.getWeekKey();
    const botCount = await this.botRepo.count();
    if (botCount === 0) return;

    const botEntryCount = await this.weeklyRepo.count({
      where: { weekKey, botId: Not(IsNull()) },
    });

    if (botEntryCount < botCount) {
      await this.botTickUpdate();
    }
  }

  private tierInfoFromWeeklyExp(weeklyExp: number) {
    const t = tierFromExp(weeklyExp);
    return {
      tier: t.tier,
      sub: t.sub,
      tierProgress: (() => {
        if (t.tierMax === Number.POSITIVE_INFINITY) {
          return Math.min(100, Math.floor(((weeklyExp - t.tierMin) / 1000) * 100));
        }
        const denom = Math.max(1, t.tierMax - t.tierMin);
        return Math.min(100, Math.max(0, Math.floor(((weeklyExp - t.tierMin) / denom) * 100)));
      })(),
    };
  }

  async awardExp(params: {
    userId: number;
    sourceType: 'practice' | 'srs' | 'srs_early';
    sourceId: string;
    exp: number;
  }): Promise<{ awarded: number; weekKey: string }> {
    await this.ensureBotsInitialized();

    const weekKey = this.getWeekKey();
    const exp = Math.max(0, Math.floor(params.exp) || 0);
    if (exp === 0) return { awarded: 0, weekKey };

    const already = await this.sessionRepo.findOne({
      where: { weekKey, sourceType: params.sourceType, sourceId: params.sourceId },
    });
    if (already) return { awarded: 0, weekKey };

    // record event
    await this.sessionRepo.save(
      this.sessionRepo.create({
        weekKey,
        sourceType: params.sourceType,
        sourceId: params.sourceId,
        userId: params.userId,
        expAwarded: exp,
      }),
    );

    // upsert weekly entry (user)
    let entry = await this.weeklyRepo.findOne({
      where: { weekKey, userId: params.userId, botId: null },
    });

    if (!entry) {
      entry = this.weeklyRepo.create({ weekKey, userId: params.userId, botId: null, weeklyExp: 0, weeklyRank: 0 });
    }

    entry.weeklyExp += exp;
    await this.weeklyRepo.save(entry);

    // recompute ranks lazily: just recompute top ranks by ordering
    await this.recomputeWeeklyRanks(weekKey);

    return { awarded: exp, weekKey };
  }

  private async recomputeWeeklyRanks(weekKey: string) {
    const entries = await this.weeklyRepo.find({ where: { weekKey }, order: { weeklyExp: 'DESC', createdAt: 'ASC' } });
    for (let i = 0; i < entries.length; i++) {
      const expectedRank = i + 1;
      if (entries[i].weeklyRank !== expectedRank) {
        entries[i].weeklyRank = expectedRank;
        await this.weeklyRepo.save(entries[i]);
      }
    }
  }

  async getMySnapshot(userId: number): Promise<any> {
    await this.ensureBotsInitialized();
    const weekKey = this.getWeekKey();

    const meEntry = await this.weeklyRepo.findOne({ where: { weekKey, userId, botId: null } });
    const weeklyExp = meEntry?.weeklyExp || 0;

    const tier = this.tierInfoFromWeeklyExp(weeklyExp);
    const next = nextTierExp(weeklyExp);

    return {
      weekKey,
      weeklyExp,
      ...tier,
      nextRankExp: next,
    };
  }

  async getWeeklyLeaderboard(userId: number, limit = 10): Promise<any> {
    await this.ensureBotsInitialized();
    const weekKey = this.getWeekKey();

    // Ensure user entry exists for display
    const meEntry = await this.weeklyRepo.findOne({ where: { weekKey, userId, botId: null } });
    if (!meEntry) {
      const created = this.weeklyRepo.create({ weekKey, userId, botId: null, weeklyExp: 0, weeklyRank: 0 });
      await this.weeklyRepo.save(created);
    }

    // Load top candidates
    const entries = await this.weeklyRepo.find({
      where: { weekKey },
      order: { weeklyExp: 'DESC' },
      take: 50,
    });

    const top = entries.slice(0, limit);

    const userIds = top.filter((e) => !!e.userId).map((e) => e.userId!) as number[];
    const botIds = top.filter((e) => !!e.botId).map((e) => e.botId!) as number[];

    const [users, bots] = await Promise.all([
      userIds.length ? this.userRepo.find({ where: { id: In(userIds) } }) : Promise.resolve([]),
      botIds.length ? this.botRepo.find({ where: { id: In(botIds) } }) : Promise.resolve([]),
    ]);

    const userMap = new Map(users.map((u) => [u.id, u]));
    const botMap = new Map(bots.map((b) => [b.id, b]));

    return {
      weekKey,
      top: top.map((e) => ({
        rank: e.weeklyRank || 0,
        userId: e.userId,
        botId: e.botId,
        username: e.userId ? userMap.get(e.userId)?.username : botMap.get(e.botId!)?.username,
        weeklyExp: e.weeklyExp,
        isBot: !!e.botId,
      })),
      my: await this.getMySnapshot(userId),
    };
  }

  async botTickUpdate(): Promise<void> {
    await this.ensureBotsInitialized();

    const weekKey = this.getWeekKey();
    const bots = await this.botRepo.find();

    // Pressure: based on average real-user weeklyExp (bots chase real users)
    const real = await this.weeklyRepo.query(
      `SELECT "userId", "weeklyExp" FROM ranked_weekly_entries WHERE "weekKey" = $1 AND "botId" IS NULL`,
      [weekKey],
    );

    const avgWeeklyExp = real.length ? real.reduce((a: number, r: any) => a + Number(r.weeklyExp || 0), 0) / real.length : 0;
    const pressure = Math.max(0.1, Math.min(1.5, avgWeeklyExp / 300));

    // Days elapsed in the current week – bots gain more as week progresses
    const dayOfWeek = new Date().getDay(); // 0=Sun … 6=Sat
    const weekProgress = dayOfWeek / 6; // 0→1 over the week

    for (const bot of bots) {
      const diligence = bot.diligence ?? 0.5;

      // Base EXP depends on diligence: diligent bots earn ~55, lazy bots earn ~10
      const baseExp = 5 + diligence * 50;

      // Pressure multiplier: when real users are active, bots compete harder
      const pressureMul = diligence > 0.5 ? (1.0 + pressure * 0.3) : (0.7 + pressure * 0.2);

      // Week progress: bots accumulate more EXP as the week goes on (natural look)
      const weekMul = 0.6 + weekProgress * 0.8;

      // Random variation ±30% to make it feel human, not robotic
      const randomVar = 0.7 + Math.random() * 0.6;

      const gained = Math.floor(baseExp * pressureMul * weekMul * randomVar);

      // upsert bot entry
      let entry = await this.weeklyRepo.findOne({ where: { weekKey, botId: bot.id, userId: null } });
      if (!entry) {
        entry = this.weeklyRepo.create({ weekKey, botId: bot.id, userId: null, weeklyExp: 0, weeklyRank: 0 });
      }
      entry.weeklyExp += gained;
      await this.weeklyRepo.save(entry);
    }

    await this.recomputeWeeklyRanks(weekKey);
  }

  async weeklyResetAndSnapshot(): Promise<void> {
    const weekKey = this.getWeekKey();

    // Before reset: check user ranks and award coins for promotions
    await this.awardPromotionCoins(weekKey);

    await this.weeklyRepo.query(`UPDATE ranked_weekly_entries SET "weeklyExp" = 0, "weeklyRank" = 0 WHERE "weekKey" = $1`, [weekKey]);
    await this.sessionRepo.delete({ weekKey });

    // Bot tick immediately once after reset to make leaderboard non-empty
    await this.botTickUpdate();
  }

  /**
   * Award coins to users based on their tier when weekly reset happens.
   * Higher tier = more coins rewarded.
   * Coin rewards:
   * - Tập Sự: 50 coins
   * - Chuyên Nghiệp: 150 coins
   * - Thế Giới: 300 coins
   * - Huyền Thoại: 600 coins
   * - Cao Thủ: 1000 coins
   */
  private async awardPromotionCoins(weekKey: string): Promise<void> {
    const tierCoinRewards: Record<string, number> = {
      'TAP_SU': 50,
      'CHUYEN_NGHIEP': 150,
      'THE_GIOI': 300,
      'HUYEN_THOAI': 600,
      'CAO_THU': 1000,
    };

    // Get all user entries (not bots) for this week
    const userEntries = await this.weeklyRepo.find({
      where: { weekKey, botId: null },
      order: { weeklyExp: 'DESC' },
    });

    for (const entry of userEntries) {
      if (!entry.userId) continue;

      // Calculate tier from weekly EXP
      const tier = tierFromExp(entry.weeklyExp);
      const coinReward = tierCoinRewards[tier.tier] || 50;

      // Award coins to user
      const user = await this.userRepo.findOne({ where: { id: entry.userId } });
      if (user) {
        user.coins = (user.coins || 0) + coinReward;
        await this.userRepo.save(user);
        this.logger.log(`Awarded ${coinReward} coins to user ${user.username} (Tier: ${tier.tier}, EXP: ${entry.weeklyExp})`);
      }
    }
  }
}
