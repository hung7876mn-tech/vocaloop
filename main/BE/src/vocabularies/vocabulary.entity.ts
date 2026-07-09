import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { VocabularySet } from '../vocabulary-sets/vocabulary-set.entity';

@Entity('vocabularies')
export class Vocabulary {
    @PrimaryGeneratedColumn()
    id: number;

    @Column()
    word: string;

    @Column()
    meaning: string;

    @Column({ nullable: true })
    example: string;

    @Column({ nullable: true })
    pronunciation: string;

    @Column({ nullable: true })
    type: string;

    @ManyToOne(() => VocabularySet, (set) => set.vocabularies, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'setId' })
    vocabularySet: VocabularySet;

    @Column()
    setId: number;

    @CreateDateColumn()
    createdAt: Date;

    @Column({ default: false })
    isMastered: boolean;

    @Column({ type: 'timestamp', nullable: true })
    lastReviewDate: Date;

    @Column({ type: 'timestamp', nullable: true })
    nextReviewDate: Date;

    @Column({ default: 0 })
    memoryLevel: number; // 0-5, higher = better retention

    @Column({ default: 0 })
    consecutiveWrong: number; // Tracks consecutive wrong answers

    @Column({ default: 0 })
    consecutiveCorrect: number; // Tracks consecutive correct answers, auto-master at 5

    @Column({ default: 0 })
    practiceCount: number; // Tracks total mini-game practice count. SRS unlocks at 3.
}
