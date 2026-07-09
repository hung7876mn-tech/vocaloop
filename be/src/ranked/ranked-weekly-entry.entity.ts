import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, Index } from 'typeorm';

@Entity('ranked_weekly_entries')
@Index(['weekKey', 'userId'], { unique: true })
@Index(['weekKey', 'botId'], { unique: true })
export class RankedWeeklyEntry {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  weekKey: string; // e.g. 2026-W25

  // Exactly one of userId or botId is set
  @Column({ type: 'int', nullable: true })
  userId: number | null;

  @Column({ type: 'int', nullable: true })
  botId: number | null;

  @Column({ default: 0 })
  weeklyExp: number;

  @Column({ default: 0 })
  weeklyRank: number;

  @CreateDateColumn()
  createdAt: Date;
}

