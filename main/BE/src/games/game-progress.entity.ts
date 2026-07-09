import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne } from 'typeorm';
import { User } from '../users/user.entity';
import { Vocabulary } from '../vocabularies/vocabulary.entity';

@Entity('game_progress')
export class GameProgress {
    @PrimaryGeneratedColumn()
    id: number;

    @ManyToOne(() => User)
    user: User;

    @Column()
    userId: number;

    @ManyToOne(() => Vocabulary)
    vocabulary: Vocabulary;

    @Column()
    vocabularyId: number;

    @Column()
    gameType: string;

    @Column({ default: 0 })
    correctCount: number;

    @CreateDateColumn()
    lastPlayed: Date;
}
