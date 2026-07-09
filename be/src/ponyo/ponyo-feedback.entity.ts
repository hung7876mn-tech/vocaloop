import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from '../users/user.entity';

@Entity('ponyo_feedback')
export class PonyoFeedback {
    @PrimaryGeneratedColumn()
    id: number;

    @ManyToOne(() => User, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'userId' })
    user: User;

    @Column()
    userId: number;

    @Column()
    type: string; // 'speaking' | 'writing'

    @Column({ nullable: true })
    examType: string; // 'IELTS', 'TOEIC', 'TOEFL', etc.

    @Column('text')
    question: string; // The question or prompt

    @Column('text')
    userAnswer: string; // User's answer or essay

    @Column('simple-json')
    feedback: any; // Full AI feedback JSON

    @Column('float')
    ponyoScore: number; // 0-100 Ponyo Score

    @Column({ nullable: true })
    level: string; // 'Expert', 'Advanced', etc.

    @CreateDateColumn()
    createdAt: Date;
}
