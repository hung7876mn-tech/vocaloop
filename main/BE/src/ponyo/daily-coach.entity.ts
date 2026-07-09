import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn, Unique } from 'typeorm';
import { User } from '../users/user.entity';

@Entity('daily_coach')
@Unique(['userId', 'date'])
export class DailyCoach {
    @PrimaryGeneratedColumn()
    id: number;

    @ManyToOne(() => User, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'userId' })
    user: User;

    @Column()
    userId: number;

    @Column()
    date: string; // YYYY-MM-DD

    @Column('simple-json')
    coachData: any; // { speaking, vocabulary, writing, motivation }

    @CreateDateColumn()
    createdAt: Date;
}
