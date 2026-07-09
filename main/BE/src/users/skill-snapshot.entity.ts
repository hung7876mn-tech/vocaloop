import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from './user.entity';

@Entity('skill_snapshots')
export class SkillSnapshot {
    @PrimaryGeneratedColumn()
    id: number;

    @ManyToOne(() => User, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'userId' })
    user: User;

    @Column()
    userId: number;

    @Column({ type: 'float', default: 0 })
    vocabScore: number;

    @Column({ type: 'float', default: 0 })
    speakingScore: number;

    @Column({ type: 'float', default: 0 })
    writingScore: number;

    @Column({ type: 'float', default: 0 })
    srsScore: number;

    @Column({ type: 'float', default: 0 })
    confidence: number;

    @Column({ type: 'float', default: 0 })
    trend: number;

    @CreateDateColumn()
    createdAt: Date;
}
