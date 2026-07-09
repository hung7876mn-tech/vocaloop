import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { TwinPuzzleSession } from './twin-puzzle-session.entity';

export type QuestionType = 'fill_blank' | 'matching' | 'correction' | 'vocabulary';

@Entity('twin_puzzle_questions')
export class TwinPuzzleQuestion {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => TwinPuzzleSession)
  @JoinColumn({ name: 'session_id' })
  session: TwinPuzzleSession;

  @Column()
  sessionId: number;

  @Column()
  playerId: number;

  @Column('text')
  questionText: string;

  @Column({ length: 20 })
  questionType: QuestionType;

  @Column('text')
  correctAnswer: string;

  @Column({ length: 10 })
  difficulty: string; // A1, A2, B1, B2, C1, C2

  @Column({ nullable: true })
  options: string; // JSON array for multiple choice

  @Column({ nullable: true })
  playerAnswer: string;

  @Column({ nullable: true })
  isCorrect: boolean;

  @Column({ nullable: true })
  answeredAt: Date;

  @CreateDateColumn()
  createdAt: Date;
}
