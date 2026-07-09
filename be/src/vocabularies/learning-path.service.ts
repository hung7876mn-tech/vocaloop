import { Injectable } from '@nestjs/common';
import { THPT_WORDS } from './data/thpt-words';
import { THPT_TOPIC_WORDS } from './data/thpt-topic-words';
import { IELTS_PRE_INTERMEDIATE_WORDS } from './data/ielts-pre-intermediate-words';
import { IELTS_UPPER_INTERMEDIATE_WORDS } from './data/ielts-upper-intermediate-words';
import { IELTS_TOPIC_WORDS } from './data/ielts-topic-words';
import { IELTS_SKILL_WORDS } from './data/ielts-skill-words';
import { TOEIC_WORDS } from './data/toeic-words';
import { TOEIC_SKILL_WORDS } from './data/toeic-skill-words';

@Injectable()
export class LearningPathService {
    private readonly openaiApiKey: string;

    constructor() {
        this.openaiApiKey = process.env.OPENAI_API_KEY || '';
    }

    /**
     * Generate vocabulary list from learning path title
     * Uses OpenAI if API key is available, otherwise falls back to curated lists
     */
    async generateVocabularyFromTitle(title: string, count: number = 100) {
        // If no OpenAI key, use offline fallback
        if (!this.openaiApiKey) {
            return this.generateFallbackVocabulary(title, count);
        }

        const prompt = this.buildPrompt(title, count);

        try {
            const response = await fetch('https://api.openai.com/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.openaiApiKey}`
                },
                body: JSON.stringify({
                    model: 'gpt-4',
                    messages: [
                        {
                            role: 'system',
                            content: `You are an expert English vocabulary teacher. Generate high-quality vocabulary lists with accurate IPA pronunciation, collocations, and natural example sentences.`
                        },
                        {
                            role: 'user',
                            content: prompt
                        }
                    ],
                    temperature: 0.7,
                    response_format: { type: 'json_object' }
                })
            });

            if (!response.ok) {
                console.warn(`OpenAI API error: ${response.statusText}, falling back to offline data`);
                return this.generateFallbackVocabulary(title, count);
            }

            const data = await response.json();
            const content = JSON.parse(data.choices[0].message.content);

            return {
                success: true,
                vocabularies: content.vocabularies,
                metadata: {
                    title,
                    count: content.vocabularies.length,
                    generatedAt: new Date().toISOString()
                }
            };
        } catch (error) {
            console.error('Error generating vocabulary:', error);
            // Fall back to offline data instead of returning empty
            return this.generateFallbackVocabulary(title, count);
        }
    }

    /**
     * Generate fallback vocabulary from curated word lists
     * Each card title maps to its own dedicated word list
     */
    private generateFallbackVocabulary(title: string, count: number) {
        const titleLower = title.toLowerCase();
        let wordList: any[];

        // Match specific card titles to dedicated word lists
        if (titleLower.includes('trọng điểm') || titleLower.includes('sgk')) {
            // "100 TỪ VỰNG TRỌNG ĐIỂM 2025 (SGK + COLLOCATION + PHRASAL VERB)"
            wordList = THPT_WORDS;
        } else if (titleLower.includes('chủ đề từ vựng') && titleLower.includes('kỳ thi')) {
            // "5 Chủ Đề Từ Vựng Tiếng Anh Chắc Chắn Xuất Hiện Trong Kỳ Thi"
            wordList = THPT_TOPIC_WORDS;
        } else if (titleLower.includes('vocabulary in use') && titleLower.includes('pre-intermediate')) {
            // "100 Vocabulary in Use - Pre-intermediate & Intermediate"
            wordList = IELTS_PRE_INTERMEDIATE_WORDS;
        } else if (titleLower.includes('vocabulary in use') && titleLower.includes('upper')) {
            // "100 Vocabulary In Use - Upper-Intermediate"
            wordList = IELTS_UPPER_INTERMEDIATE_WORDS;
        } else if (titleLower.includes('ielts') && titleLower.includes('chủ đề')) {
            // "IELTS theo chủ đề"
            wordList = IELTS_TOPIC_WORDS;
        } else if (titleLower.includes('ielts') && titleLower.includes('kỹ năng')) {
            // "IELTS theo kỹ năng trong bài thi"
            wordList = IELTS_SKILL_WORDS;
        } else if (titleLower.includes('toeic') && titleLower.includes('kỹ năng')) {
            // "TOEIC theo kỹ năng trong bài thi"
            wordList = TOEIC_SKILL_WORDS;
        } else if (titleLower.includes('toeic')) {
            // "TOEIC 0-500+"
            wordList = TOEIC_WORDS;
        } else if (titleLower.includes('ielts')) {
            wordList = IELTS_TOPIC_WORDS;
        } else if (titleLower.includes('thpt')) {
            wordList = THPT_WORDS;
        } else {
            // Generic fallback: combine THPT + IELTS
            wordList = [...THPT_WORDS, ...IELTS_TOPIC_WORDS];
        }

        // Shuffle and take requested count
        const shuffled = wordList.sort(() => Math.random() - 0.5);
        const selected = shuffled.slice(0, Math.min(count, shuffled.length));

        return {
            success: true,
            vocabularies: selected,
            metadata: {
                title,
                count: selected.length,
                generatedAt: new Date().toISOString(),
                source: 'offline'
            }
        };
    }

    /**
     * Build OpenAI prompt based on learning path title
     */
    private buildPrompt(title: string, count: number): string {
        const isIELTS = title.toLowerCase().includes('ielts');
        const isTOEIC = title.toLowerCase().includes('toeic');
        const isTHPT = title.toLowerCase().includes('thpt') || title.toLowerCase().includes('sgk');
        const isCollocation = title.toLowerCase().includes('collocation');
        const isPhrasalVerb = title.toLowerCase().includes('phrasal');

        let context = '';
        let level = 'intermediate';

        if (isTHPT) {
            context = 'high school English curriculum in Vietnam (THPT)';
            level = 'high school / B1-B2';
        } else if (isIELTS) {
            context = 'IELTS test preparation';
            level = 'IELTS band 6.0-7.5';
        } else if (isTOEIC) {
            context = 'TOEIC test preparation';
            level = 'TOEIC 500-800';
        }

        return `Generate exactly ${count} English vocabulary words for: "${title}"

Context: ${context || 'General English learning'}
Level: ${level}

${isCollocation ? 'Focus heavily on collocations and word combinations.' : ''}
${isPhrasalVerb ? 'Include many phrasal verbs with clear usage examples.' : ''}

For each word, provide:
1. word: The English word
2. phonetic: IPA pronunciation (e.g., /həˈloʊ/)
3. partOfSpeech: noun, verb, adjective, etc.
4. meaning: Vietnamese translation
5. example: Natural English sentence using the word
6. collocation: Common word combination (if applicable)

Return ONLY valid JSON in this exact format:
{
  "vocabularies": [
    {
      "word": "accomplish",
      "phonetic": "/əˈkɑːmplɪʃ/",
      "partOfSpeech": "verb",
      "meaning": "hoàn thành, đạt được",
      "example": "She accomplished her goal of running a marathon.",
      "collocation": "accomplish a goal, accomplish a task"
    }
  ]
}

Generate diverse, useful words that match the title's theme. Ensure all examples are natural and realistic.`;
    }
}
