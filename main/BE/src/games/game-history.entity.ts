import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from '../users/user.entity';

@Entity('game_history')
export class GameHistory {
    @PrimaryGeneratedColumn()
    id: number;

    @ManyToOne(() => User)
    @JoinColumn({ name: 'userId' })
    user: User;

    @Column()
    userId: number;

    @Column({ nullable: true, default: '' })
    gameType: string;

    @Column({ default: 0 })
    score: number;

    @Column({ default: 0 })
    maxScore: number;

    @Column({ default: 0 })
    correctCount: number;

    @Column({ default: 0 })
    totalCount: number;

    @Column({ default: 0 })
    coinsEarned: number;

    @CreateDateColumn()
    playedAt: Date;
}
