import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, OneToMany } from 'typeorm';
import { VocabularySet } from '../vocabulary-sets/vocabulary-set.entity';

@Entity('users')
export class User {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ unique: true })
    username: string;

    @Column({ unique: true })
    email: string;

    @Column()
    password: string;

    @Column({ nullable: true, unique: true })
    googleId: string;

    @Column({ default: 'local' })
    authProvider: string;

    @Column({ default: 'user' })
    role: string;

    @CreateDateColumn()
    createdAt: Date;

    @OneToMany(() => VocabularySet, (set) => set.user)
    vocabularySets: VocabularySet[];

    @Column({ default: 0 })
    currentStreak: number;

    @Column({ type: 'date', nullable: true })
    lastStudyDate: Date;

    @Column({ default: 0 })
    totalXP: number;

    @Column({ default: 1 })
    level: number;

    @Column({ default: 'Người mới' })
    title: string;

    @Column({ default: 0 })
    coins: number;

    @Column({ unique: true, nullable: true })
    friendId: string; // Unique friend ID for finding players (e.g., VL-ABC123)

    @Column({ nullable: true })
    avatar: string;

    @Column("simple-json", { nullable: true })
    ownedItems: string[];

    @Column({ default: false })
    isOnboarded: boolean;

    @Column({ nullable: true })
    learningLevel: string;

    @Column({ nullable: true })
    dailyTime: number;

    @Column({ default: false })
    reminderEnabled: boolean;

    @Column({ nullable: true })
    reminderTime: string;

    @Column("simple-json", { nullable: true })
    personalPlan: object;

    @Column('simple-json', { nullable: true })
    seenUpdates: string[];
}
