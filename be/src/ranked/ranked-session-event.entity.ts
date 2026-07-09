import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, Index } from 'typeorm';

@Entity('ranked_sessions')
@Index(['weekKey', 'sourceType', 'sourceId'], { unique: true })
export class RankedSessionEvent {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  weekKey: string;

  @Column()
  sourceType: 'practice' | 'srs' | 'srs_early';

  @Column()
  sourceId: string; // deterministic key to prevent double-award

  @Column({ type: 'int' })
  userId: number;

  @Column({ type: 'int', default: 0 })
  expAwarded: number;

  @CreateDateColumn()
  createdAt: Date;
}

