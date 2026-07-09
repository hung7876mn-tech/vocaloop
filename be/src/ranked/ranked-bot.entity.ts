import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('ranked_bots')
export class RankedBot {
  @PrimaryGeneratedColumn()
  id: number;

  // Stable key so bots are consistent across resets
  @Column({ unique: true })
  botKey: string;

  @Column()
  username: string;

  /** Diligence level 0–1: how "active" this bot is.
   *  Higher = more EXP per tick, creating competitive pressure. */
  @Column({ type: 'float', default: 0.5 })
  diligence: number;

  @Column({ default: 0 })
  weeklyExp: number;

  @Column({ default: 0 })
  lifetimeExp: number;

  @CreateDateColumn()
  createdAt: Date;
}

