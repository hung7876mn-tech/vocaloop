import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { TwinPuzzleSession } from './twin-puzzle-session.entity';

@Entity('twin_puzzle_chats')
export class TwinPuzzleChat {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => TwinPuzzleSession)
  @JoinColumn({ name: 'session_id' })
  session: TwinPuzzleSession;

  @Column()
  sessionId: number;

  @Column()
  senderId: number;

  @Column('text')
  message: string;

  @CreateDateColumn()
  createdAt: Date;
}
