import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from '../users/user.entity';

export type SessionStatus = 'waiting' | 'active' | 'completed' | 'timeout' | 'abandoned';

@Entity('twin_puzzle_sessions')
export class TwinPuzzleSession {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 20, unique: true })
  roomCode: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'player_a_id' })
  playerA: User;

  @Column()
  playerAId: number;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'player_b_id' })
  playerB: User;

  @Column({ nullable: true })
  playerBId: number;

  @Column({ length: 20, default: 'waiting' })
  status: SessionStatus;

  @Column({ default: 0 })
  playerAProgress: number; // percentage 0-100

  @Column({ default: 0 })
  playerBProgress: number;

  @Column({ default: 0 })
  playerACoinsEarned: number;

  @Column({ default: 0 })
  playerBCoinsEarned: number;

  @Column({ nullable: true })
  playerALevel: string;

  @Column({ nullable: true })
  playerBLevel: string;

  @Column({ nullable: true })
  startedAt: Date;

  @Column({ nullable: true })
  completedAt: Date;

  @CreateDateColumn()
  createdAt: Date;
}
