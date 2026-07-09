import { Module, OnModuleInit, Injectable } from '@nestjs/common';
import { TypeOrmModule, InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { VocabularySetsModule } from './vocabulary-sets/vocabulary-sets.module';
import { VocabulariesModule } from './vocabularies/vocabularies.module';
import { GamesModule } from './games/games.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { PonyoModule } from './ponyo/ponyo.module';
import { RankedModule } from './ranked/ranked.module';
import { CollaborativeModule } from './collaborative/collaborative.module';
import { FriendshipsModule } from './users/friendships.module';
import { GameLobbyModule } from './game-lobby/game-lobby.module';
import { ScheduleModule } from '@nestjs/schedule';
import { User } from './users/user.entity';
import { Friendship } from './users/friendship.entity';
import { VocabularySet } from './vocabulary-sets/vocabulary-set.entity';
import { Vocabulary } from './vocabularies/vocabulary.entity';
import * as bcrypt from 'bcrypt';

function readEnv(name: string, fallback: string, isProduction: boolean): string {
    const value = process.env[name]?.trim();
    if (value) return value;
    if (isProduction) {
        throw new Error(`${name} is required in production.`);
    }
    return fallback;
}

function parsePort(value: string | undefined, fallback: number): number {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
}

@Injectable()
export class SeedService implements OnModuleInit {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
    @InjectRepository(Friendship)
    private friendshipsRepository: Repository<Friendship>,
    @InjectRepository(VocabularySet)
    private vocabSetRepository: Repository<VocabularySet>,
    @InjectRepository(Vocabulary)
    private vocabRepository: Repository<Vocabulary>,
  ) {}

  async onModuleInit() {
    await this.seedTestData();
  }

  private async seedTestData() {
    try {
      // Check if test users already exist
      const existingUserA = await this.usersRepository.findOne({ where: { username: 'usera' } });
      const existingUserB = await this.usersRepository.findOne({ where: { username: 'userb' } });

      let userA: User | null = existingUserA;
      let userB: User | null = existingUserB;

      if (!userA) {
        const hashedPassword = await bcrypt.hash('password123', 10);
        userA = this.usersRepository.create({
          username: 'usera',
          email: 'usera@test.com',
          password: hashedPassword,
          friendId: 'VL-AAAAAA',
          coins: 1000,
          totalXP: 500,
          level: 3,
          title: 'Cử nhân',
          learningLevel: 'B1',
        });
        userA = await this.usersRepository.save(userA);
        console.log(`✅ Seeded User A with ID: ${userA.id}, Username: ${userA.username}, Password: password123`);
      }

      if (!userB) {
        const hashedPassword = await bcrypt.hash('password123', 10);
        userB = this.usersRepository.create({
          username: 'userb',
          email: 'userb@test.com',
          password: hashedPassword,
          friendId: 'VL-BBBBBB',
          coins: 1500,
          totalXP: 800,
          level: 4,
          title: 'Thạc sĩ',
          learningLevel: 'B2',
        });
        userB = await this.usersRepository.save(userB);
        console.log(`✅ Seeded User B with ID: ${userB.id}, Username: ${userB.username}, Password: password123`);
      }

      // Check if friendship already exists
      // No pre-seeded friendship — users can test the full search → send request → accept flow

      // Seed vocabulary for User A
      await this.seedVocabularyForUser(userA, 'Basic English', [
        { word: 'hello', meaning: 'xin chào', type: 'noun', pronunciation: '/həˈloʊ/' },
        { word: 'goodbye', meaning: 'tạm biệt', type: 'noun', pronunciation: '/ɡʊdˈbaɪ/' },
        { word: 'thank', meaning: 'cảm ơn', type: 'verb', pronunciation: '/θæŋk/' },
        { word: 'please', meaning: 'làm ơn', type: 'adverb', pronunciation: '/pliːz/' },
        { word: 'sorry', meaning: 'xin lỗi', type: 'adjective', pronunciation: '/ˈsɒri/' },
        { word: 'water', meaning: 'nước', type: 'noun', pronunciation: '/ˈwɔːtər/' },
        { word: 'food', meaning: 'thức ăn', type: 'noun', pronunciation: '/fuːd/' },
        { word: 'happy', meaning: 'hạnh phúc', type: 'adjective', pronunciation: '/ˈhæpi/' },
        { word: 'beautiful', meaning: 'đẹp', type: 'adjective', pronunciation: '/ˈbjuːtɪfəl/' },
        { word: 'friend', meaning: 'bạn bè', type: 'noun', pronunciation: '/frend/' },
        { word: 'study', meaning: 'học tập', type: 'verb', pronunciation: '/ˈstʌdi/' },
        { word: 'book', meaning: 'sách', type: 'noun', pronunciation: '/bʊk/' },
        { word: 'computer', meaning: 'máy tính', type: 'noun', pronunciation: '/kəmˈpjuːtər/' },
        { word: 'teacher', meaning: 'giáo viên', type: 'noun', pronunciation: '/ˈtiːtʃər/' },
        { word: 'student', meaning: 'học sinh', type: 'noun', pronunciation: '/ˈstjuːdənt/' },
        { word: 'morning', meaning: 'buổi sáng', type: 'noun', pronunciation: '/ˈmɔːrnɪŋ/' },
        { word: 'evening', meaning: 'buổi tối', type: 'noun', pronunciation: '/ˈiːvnɪŋ/' },
        { word: 'weather', meaning: 'thời tiết', type: 'noun', pronunciation: '/ˈweðər/' },
        { word: 'travel', meaning: 'du lịch', type: 'verb', pronunciation: '/ˈtrævəl/' },
        { word: 'music', meaning: 'âm nhạc', type: 'noun', pronunciation: '/ˈmjuːzɪk/' },
      ]);

      // Seed vocabulary for User B (more advanced)
      await this.seedVocabularyForUser(userB, 'Intermediate English', [
        { word: 'adventure', meaning: 'cuộc phiêu lưu', type: 'noun', pronunciation: '/ədˈventʃər/' },
        { word: 'brilliant', meaning: 'xuất sắc', type: 'adjective', pronunciation: '/ˈbrɪliənt/' },
        { word: 'challenge', meaning: 'thử thách', type: 'noun', pronunciation: '/ˈtʃælɪndʒ/' },
        { word: 'discover', meaning: 'khám phá', type: 'verb', pronunciation: '/dɪˈskʌvər/' },
        { word: 'essential', meaning: 'cần thiết', type: 'adjective', pronunciation: '/ɪˈsenʃəl/' },
        { word: 'freedom', meaning: 'tự do', type: 'noun', pronunciation: '/ˈfriːdəm/' },
        { word: 'generous', meaning: 'hào phóng', type: 'adjective', pronunciation: '/ˈdʒenərəs/' },
        { word: 'honest', meaning: 'trung thực', type: 'adjective', pronunciation: '/ˈɒnɪst/' },
        { word: 'imagine', meaning: 'tưởng tượng', type: 'verb', pronunciation: '/ɪˈmædʒɪn/' },
        { word: 'journey', meaning: 'hành trình', type: 'noun', pronunciation: '/ˈdʒɜːrni/' },
        { word: 'knowledge', meaning: 'kiến thức', type: 'noun', pronunciation: '/ˈnɒlɪdʒ/' },
        { word: 'language', meaning: 'ngôn ngữ', type: 'noun', pronunciation: '/ˈlæŋɡwɪdʒ/' },
        { word: 'memory', meaning: 'ký ức', type: 'noun', pronunciation: '/ˈmeməri/' },
        { word: 'natural', meaning: 'tự nhiên', type: 'adjective', pronunciation: '/ˈnætʃərəl/' },
        { word: 'opportunity', meaning: 'cơ hội', type: 'noun', pronunciation: '/ˌɒpəˈtjuːnɪti/' },
        { word: 'practice', meaning: 'thực hành', type: 'verb', pronunciation: '/ˈpræktɪs/' },
        { word: 'research', meaning: 'nghiên cứu', type: 'noun', pronunciation: '/rɪˈsɜːrtʃ/' },
        { word: 'schedule', meaning: 'lịch trình', type: 'noun', pronunciation: '/ˈʃedjuːl/' },
        { word: 'success', meaning: 'thành công', type: 'noun', pronunciation: '/səkˈses/' },
        { word: 'volunteer', meaning: 'tình nguyện viên', type: 'noun', pronunciation: '/ˌvɒlənˈtɪər/' },
      ]);
    } catch (error) {
      console.error('❌ Error seeding test data:', error);
    }
  }

  private async seedVocabularyForUser(user: User, setName: string, words: Array<{ word: string; meaning: string; type: string; pronunciation: string }>) {
    let set = await this.vocabSetRepository.findOne({ where: { name: setName, userId: user.id } });
    if (!set) {
      set = this.vocabSetRepository.create({
        name: setName,
        userId: user.id,
        description: `Sample vocabulary for ${user.username}`,
      });
      set = await this.vocabSetRepository.save(set);
    }

    for (const w of words) {
      const existing = await this.vocabRepository.findOne({ where: { word: w.word, setId: set.id } });
      if (!existing) {
        const vocab = this.vocabRepository.create({
          word: w.word,
          meaning: w.meaning,
          type: w.type,
          pronunciation: w.pronunciation,
          setId: set.id,
          memoryLevel: Math.floor(Math.random() * 3),
        });
        await this.vocabRepository.save(vocab);
      }
    }
    console.log(`✅ Seeded ${words.length} vocabulary items for user "${user.username}" in set "${setName}"`);
  }
}

@Module({
    imports: [
        (() => {
            const isProduction = process.env.NODE_ENV === 'production';
            const dbType = readEnv('DB_TYPE', 'postgres', isProduction).toLowerCase();
            const usePgMem = dbType === 'pgmem';

            const synchronize =
                process.env.DB_SYNCHRONIZE !== undefined
                    ? process.env.DB_SYNCHRONIZE === 'true'
                    : !isProduction;
            const dbHost = usePgMem ? 'localhost' : readEnv('DB_HOST', 'localhost', isProduction);
            const dbPort = usePgMem ? 5432 : parsePort(readEnv('DB_PORT', '5432', isProduction), 5432);
            const dbUsername = usePgMem ? 'postgres' : readEnv('DB_USERNAME', 'postgres', isProduction);
            const dbPassword = usePgMem ? 'postgres' : readEnv('DB_PASSWORD', '123456', isProduction);
            const dbName = usePgMem ? 'vocabulary_db' : readEnv('DB_DATABASE', 'vocabulary_db', isProduction);
            // Tự động bật SSL nếu host không phải localhost (tức là đang dùng DB trên mây)
            const isCloudDb = !usePgMem && dbHost !== 'localhost' && dbHost !== '127.0.0.1';

            return TypeOrmModule.forRoot({
                type: 'postgres',
                host: dbHost,
                port: dbPort,
                username: dbUsername,
                password: dbPassword,
                database: dbName,
                entities: [__dirname + '/**/*.entity{.ts,.js}'],
                synchronize,
                ssl: isCloudDb ? { rejectUnauthorized: false } : false,
            });
        })(),
        TypeOrmModule.forFeature([User, Friendship, VocabularySet, Vocabulary]),
        AuthModule,
        UsersModule,
        VocabularySetsModule,
        VocabulariesModule,
        GamesModule,
        DashboardModule,
        PonyoModule,
        RankedModule,
        CollaborativeModule,
        FriendshipsModule,
        GameLobbyModule,
        ScheduleModule.forRoot(),
    ],
    providers: [SeedService],
})
export class AppModule { }
