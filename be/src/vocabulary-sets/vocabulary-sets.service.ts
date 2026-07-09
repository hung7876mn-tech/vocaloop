import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { VocabularySet } from './vocabulary-set.entity';
import { Vocabulary } from '../vocabularies/vocabulary.entity';

@Injectable()
export class VocabularySetsService {
    constructor(
        @InjectRepository(VocabularySet)
        private setsRepository: Repository<VocabularySet>,
        @InjectRepository(Vocabulary)
        private vocabulariesRepository: Repository<Vocabulary>,
    ) { }

    async findAll(userId: number): Promise<any[]> {
        const sets = await this.setsRepository.find({
            where: { userId },
            order: { createdAt: 'DESC' },
        });

        const result = await Promise.all(
            sets.map(async (set) => {
                const vocabularies = await this.vocabulariesRepository.find({
                    where: { setId: set.id },
                });
                const wordCount = vocabularies.length;
                const masteredCount = vocabularies.filter(v => v.isMastered).length;
                return {
                    ...set,
                    vocabularies,
                    wordCount,
                    masteredCount,
                };
            })
        );

        return result;
    }

    async findAllAdmin(page: number = 1, limit: number = 10, search?: string): Promise<any> {
        const qb = this.setsRepository.createQueryBuilder('set')
            .leftJoinAndSelect('set.user', 'user')
            .loadRelationCountAndMap('set.wordCount', 'set.vocabularies');

        if (search) {
            qb.where('set.name ILIKE :search', { search: `%${search}%` });
        }

        const total = await qb.getCount();
        const sets = await qb
            .orderBy('set.createdAt', 'DESC')
            .skip((page - 1) * limit)
            .take(limit)
            .getMany();

        const result = sets.map((s: any) => ({
            id: s.id,
            name: s.name,
            description: s.description,
            createdAt: s.createdAt,
            userId: s.userId,
            username: s.user?.username || 'N/A',
            wordCount: s.wordCount || 0,
        }));

        return { sets: result, total, page, totalPages: Math.ceil(total / limit) };
    }

    async getAdminStats(): Promise<any> {
        const totalSets = await this.setsRepository.count();
        const totalVocabularies = await this.vocabulariesRepository.count();
        return { totalSets, totalVocabularies };
    }

    async findOne(id: number): Promise<any> {
        const set = await this.setsRepository.findOne({
            where: { id },
        });

        if (!set) return null;

        const vocabularies = await this.vocabulariesRepository.find({
            where: { setId: id },
        });

        return {
            ...set,
            vocabularies,
            wordCount: vocabularies.length,
            masteredCount: vocabularies.filter(v => v.isMastered).length,
        };
    }

    async create(data: Partial<VocabularySet>): Promise<VocabularySet> {
        const set = this.setsRepository.create(data);
        return this.setsRepository.save(set);
    }

    async update(id: number, data: Partial<VocabularySet>): Promise<VocabularySet> {
        await this.setsRepository.update(id, data);
        return this.findOne(id);
    }

    async addBulkVocabularies(setId: number, userId: number, vocabulariesData: Array<Partial<any>>): Promise<any> {
        console.log(`Adding bulk vocabularies to setId: ${setId}, userId: ${userId}`);
        const set = await this.setsRepository.findOne({
            where: { id: setId, userId },
        });

        if (!set) {
            console.log(`Set not found or unauthorized: setId ${setId}, userId ${userId}`);
            throw new Error('Vocabulary set not found or unauthorized');
        }

        console.log(`Set found: "${set.name}". Creating ${vocabulariesData.length} vocabularies...`);
        const vocabularies = vocabulariesData.map(vocabData => {
            // Remap frontend field names to entity field names
            const { exampleSentence, partOfSpeech, ...rest } = vocabData;
            const vocab = this.vocabulariesRepository.create({
                ...rest,
                example: exampleSentence || rest.example || '',
                type: partOfSpeech || rest.type || 'NOUN',
                setId: setId,
            });
            console.log(`Created vocabulary "${vocab.word}" with setId: ${vocab.setId}`);
            return vocab;
        });

        const savedVocabularies = await this.vocabulariesRepository.save(vocabularies);
        console.log(`Saved ${savedVocabularies.length} vocabularies to database`);

        return {
            message: `Successfully added ${savedVocabularies.length} vocabularies`,
            count: savedVocabularies.length,
            vocabularies: savedVocabularies
        };
    }

    async delete(id: number): Promise<void> {
        await this.setsRepository.delete(id);
    }
}
