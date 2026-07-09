import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, OneToMany, JoinColumn } from 'typeorm';
import { User } from '../users/user.entity';
import { Vocabulary } from '../vocabularies/vocabulary.entity';

@Entity('vocabulary_sets')
export class VocabularySet {
    @PrimaryGeneratedColumn()
    id: number;

    @Column()
    name: string;

    @Column({ nullable: true })
    description: string;

    @ManyToOne(() => User, (user) => user.vocabularySets)
    @JoinColumn({ name: 'userId' })
    user: User;

    @Column()
    userId: number;

    @OneToMany(() => Vocabulary, (vocab) => vocab.vocabularySet)
    vocabularies: Vocabulary[];

    @CreateDateColumn()
    createdAt: Date;
}
