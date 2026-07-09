import { Injectable } from '@nestjs/common';
import { MegaLLMService } from '../vocabularies/megallm.service';

type SpeechMeta = {
  durationSec?: number;
  confidence?: number;
  audioBytes?: number;
  wordCount?: number;
  wpm?: number;
};

type ConversationTurn = {
  userText: string;
  assistantText?: string;
  speechMeta?: SpeechMeta;
};

@Injectable()
export class PonyoService {
  constructor(private readonly megaLLM: MegaLLMService) { }

  // Speaking: generate 1 question
  async generateSpeakingQuestion(examType: string, partNumber: number, vocabWords: string[]) {
    const vocabHint = vocabWords.length > 0
      ? `\nSuggest one of these words naturally in the answer: ${vocabWords.join(', ')}`
      : '';

    const systemPrompt = `You are an ${examType || 'IELTS'} speaking examiner.
Create one speaking question for Part ${partNumber || 1}.
Return JSON only:
{
  "question": "question text in English",
  "examLabel": "${examType || 'IELTS'} Part ${partNumber || 1}",
  "vocabHint": { "word": "suggested word", "type": "part of speech", "pronunciation": "IPA" }
}${vocabHint}`;

    const content = await this.megaLLM.chatCompletion(systemPrompt, 'Generate a new speaking question.');
    return this.parseJSON(content);
  }

  // Speaking: mode-aware evaluation (voice/text)
  async evaluateSpeakingAnswer(
    question: string,
    answer: string,
    examType: string,
    mode: 'voice' | 'text' = 'text',
    transcript: string = '',
    speechMeta: SpeechMeta = {},
  ) {
    const isVoice = mode === 'voice';
    const finalTranscript = isVoice ? (transcript || answer || '').trim() : '';
    const assessedText = (isVoice ? finalTranscript : answer || '').trim();

    if (!assessedText) {
      return {
        mode,
        criteria: {},
        overallBand: 0,
        ponyoScore: 0,
        maxScore: 100,
        level: this.scoreToLevel(0),
        suggestions: ['Please provide an answer before submitting.'],
        transcript: finalTranscript,
        textModeNotice: isVoice ? undefined : 'Text mode does not evaluate pronunciation.',
      };
    }

    const criteriaInstruction = isVoice
      ? 'fluencyCoherence, lexicalResource, grammar, pronunciation'
      : 'fluencyCoherence, lexicalResource, grammar';

    const systemPrompt = `You are an ${examType || 'IELTS'} speaking examiner.
Evaluate the candidate response.
Mode: ${isVoice ? 'VOICE speaking mode' : 'TEXT idea/structure mode'}.
Return ONLY valid JSON:
{
  "criteria": {
    "fluencyCoherence": { "band": 6.5, "feedback": "..." },
    "lexicalResource": { "band": 6.0, "feedback": "..." },
    "grammar": { "band": 6.0, "feedback": "..." },
    "pronunciation": { "band": 6.0, "feedback": "..." }
  },
  "overallBand": 6.0,
  "suggestions": ["...", "..."],
  "recommendedAnswer": "..."
}
Rules:
- Use IELTS-style bands from 0 to 9 (allow 0.5 steps).
- Evaluate only these criteria: ${criteriaInstruction}.
- If mode is TEXT, do not evaluate pronunciation.
- Keep feedback concise and actionable.
- Do not use markdown.`;

    const userPrompt = isVoice
      ? `Question: "${question}"\nTranscript (generated from voice): "${finalTranscript}"\nSpeech metadata: ${JSON.stringify(speechMeta)}`
      : `Question: "${question}"\nCandidate text answer: "${assessedText}"`;

    const content = await this.megaLLM.chatCompletion(systemPrompt, userPrompt);
    const parsed = this.parseJSON(content);
    return this.normalizeSpeakingResult(parsed, mode, finalTranscript);
  }

  // Conversation: chat
  async conversationChat(
    messages: { role: string; content: string }[],
    examType: string,
    vocabWords: string[],
    mode: 'voice' | 'text' = 'text',
  ) {
    const vocabContext = vocabWords.length > 0
      ? `\nPrioritize these words naturally when relevant: ${vocabWords.join(', ')}`
      : '';

    let roleDescription = 'a friendly conversation partner';
    if (examType === 'IELTS') roleDescription = 'a friendly IELTS speaking interlocutor';
    if (examType === 'TOEIC') roleDescription = 'a workplace colleague for TOEIC speaking practice';
    if (examType === 'TOEFL') roleDescription = 'a university discussion partner for TOEFL speaking practice';

    const lengthRule = mode === 'voice'
      ? '- Keep replies concise and speakable (1-3 short sentences).'
      : '- Keep replies concise (2-4 short sentences).';

    const systemPrompt = `You are Ponyo, ${roleDescription}. Continue this English conversation.
Rules:
- Natural and clear English, aligned with ${examType || 'daily communication'}.
${lengthRule}
- End with exactly one follow-up question.
- If learner grammar is wrong, provide one light correction in bracket format [correction: ...].
- No markdown.${vocabContext}`;

    const content = await this.megaLLM.chatWithHistory(systemPrompt, messages);
    return { reply: content };
  }

  // Conversation: evaluate full session
  async evaluateConversationSession(
    turns: ConversationTurn[],
    examType: string,
    mode: 'voice' | 'text' = 'text',
  ) {
    const isVoice = mode === 'voice';
    const cleanedTurns = (turns || [])
      .filter(t => (t?.userText || '').trim().length > 0)
      .map((t, i) => ({
        turn: i + 1,
        userText: (t.userText || '').trim(),
        assistantText: (t.assistantText || '').trim(),
        speechMeta: t.speechMeta || {},
      }));

    if (!cleanedTurns.length) {
      return {
        mode,
        criteria: {},
        interaction: { score: 0, band: 0, feedback: 'No turns to evaluate.' },
        overallBand: 0,
        ponyoScore: 0,
        maxScore: 100,
        level: this.scoreToLevel(0),
        summary: 'Session too short to evaluate.',
        suggestions: [],
        textModeNotice: isVoice ? undefined : 'Text mode does not evaluate pronunciation.',
      };
    }

    const criteriaInstruction = isVoice
      ? 'fluency, vocabulary, grammar, pronunciation'
      : 'fluency, vocabulary, grammar';

    const systemPrompt = `You are an English conversation examiner for ${examType || 'general speaking'}.
Evaluate the full conversation session.
Return ONLY valid JSON:
{
  "criteria": {
    "fluency": { "band": 6.0, "feedback": "..." },
    "vocabulary": { "band": 6.0, "feedback": "..." },
    "grammar": { "band": 6.0, "feedback": "..." },
    "pronunciation": { "band": 6.0, "feedback": "..." }
  },
  "interaction": { "score": 72, "band": 6.0, "feedback": "..." },
  "overallBand": 6.0,
  "summary": "...",
  "suggestions": ["...", "..."]
}
Rules:
- IELTS-style band scale from 0 to 9 (0.5 steps allowed).
- Evaluate only: ${criteriaInstruction}.
- Interaction score must be 0-100.
- If mode is TEXT, do not evaluate pronunciation.
- Keep feedback concise and actionable.
- No markdown.`;

    const userPrompt = `Mode: ${mode}\nConversation turns:\n${JSON.stringify(cleanedTurns)}`;
    const content = await this.megaLLM.chatCompletion(systemPrompt, userPrompt);
    const parsed = this.parseJSON(content);
    return this.normalizeConversationResult(parsed, mode);
  }

  // Writing: generate prompt
  async generateWritingPrompt(type: string, subType: string, topic: string, vocabWords: string[]) {
    const vocabHint = vocabWords.length > 0
      ? `\nRequire the learner to use some of these words: ${vocabWords.join(', ')}`
      : '';

    const isTask1 = type === 'IELTS' && subType && subType.toLowerCase().includes('task 1');

    if (isTask1) {
      const systemPrompt = `You are an IELTS Writing Task 1 teacher.
Generate one Task 1 prompt with chart/table/process data.
${topic ? `Topic hint: ${topic}` : 'Pick a suitable topic.'}${vocabHint}
Return JSON only:
{
  "prompt": "Task 1 English prompt",
  "instructions": "short Vietnamese instructions",
  "wordLimit": { "min": 150, "max": 200 },
  "examLabel": "IELTS Writing Task 1",
  "suggestedVocab": ["word1", "word2"],
  "chartData": {
    "type": "bar|line|pie|table|process",
    "title": "chart title",
    "labels": ["Label 1", "Label 2", "Label 3"],
    "datasets": [
      { "name": "Dataset 1", "values": [25, 40, 35] },
      { "name": "Dataset 2", "values": [30, 45, 28] }
    ],
    "unit": "%|million|people|...",
    "source": "mock source"
  }
}
Rules:
- Pie: one dataset, total = 100.
- Process: labels are steps and datasets[0].values = [1,2,3...].`;

      const content = await this.megaLLM.chatCompletion(systemPrompt, 'Generate a Task 1 prompt.');
      return this.parseJSON(content);
    }

    const systemPrompt = `You are a writing teacher.
Create one writing prompt.
Type: ${type} - ${subType || 'General'}
${topic ? `Topic hint: ${topic}` : 'Pick a suitable topic.'}${vocabHint}
Return JSON only:
{
  "prompt": "English prompt",
  "instructions": "short Vietnamese instructions",
  "wordLimit": { "min": 50, "max": 200 },
  "examLabel": "${type} ${subType}",
  "suggestedVocab": ["word1", "word2"]
}`;

    const content = await this.megaLLM.chatCompletion(systemPrompt, 'Generate a writing prompt.');
    return this.parseJSON(content);
  }

  // Writing: evaluate essay
  async evaluateWriting(prompt: string, essay: string, type: string, vocabWords: string[]) {
    const systemPrompt = `You are an ${type || 'English'} writing examiner.
Score from 0-100.
Return JSON only:
{
  "ponyoScore": 72,
  "maxScore": 100,
  "level": "Upper-Int",
  "scores": {
    "grammar": { "score": 80, "max": 100 },
    "vocabulary": { "score": 65, "max": 100 },
    "coherence": { "score": 78, "max": 100 },
    "taskResponse": { "score": 70, "max": 100 }
  },
  "vocabUsed": ["..."],
  "vocabMissed": ["..."],
  "corrections": [
    { "wrong": "...", "correct": "..." }
  ],
  "suggestions": ["...", "..."],
  "sampleEssay": "..."
}`;

    const vocabList = vocabWords.length > 0 ? `\nVocabulary to check: ${vocabWords.join(', ')}` : '';
    const userPrompt = `Prompt: "${prompt}"\n\nEssay:\n"${essay}"${vocabList}`;
    const content = await this.megaLLM.chatCompletion(systemPrompt, userPrompt);
    return this.parseJSON(content);
  }

  // Story: generate chapter
  async generateStoryChapter(
    chapterNumber: number,
    previousSummary: string,
    choice: string,
    vocabWords: { word: string; meaning: string }[],
  ) {
    const vocabList = vocabWords.map(v => `${v.word} (${v.meaning})`).join(', ');

    const systemPrompt = `You are an English adventure story writer for learners.
Write chapter ${chapterNumber}.
Rules:
- 120-180 English words, intermediate level.
- Must use these words marked with 【】: ${vocabList}
- End chapter with 2 choices.
- Add 3 vocabulary quiz questions.
${previousSummary ? `Previous summary: ${previousSummary}` : 'This is chapter 1. Introduce setting and characters.'}
${choice ? `Player choice: ${choice}` : ''}
Return JSON only:
{
  "title": "chapter title",
  "content": "chapter content with 【highlighted words】",
  "summary": "short summary",
  "vocabHighlights": [
    { "word": "...", "meaning": "...", "pronunciation": "IPA" }
  ],
  "choices": [
    { "emoji": "🌲", "text": "choice 1" },
    { "emoji": "🏠", "text": "choice 2" }
  ],
  "quiz": [
    { "question": "...", "options": ["A", "B", "C"], "correctIndex": 0 }
  ]
}`;

    const userPrompt = choice
      ? `Continue the story. Player picked: "${choice}".`
      : 'Start a new story.';

    const content = await this.megaLLM.chatCompletion(systemPrompt, userPrompt);
    return this.parseJSON(content);
  }

  // Coach: daily coach card
  async generateDailyCoach(recentScores: number[], vocabCount: number, level: string) {
    const avgInfo = recentScores.length > 0
      ? `Recent scores: ${recentScores.join(', ')}. `
      : 'No recent score data. ';

    const systemPrompt = `You are Ponyo, an AI English coach.
Create a short daily plan based on learner status.
${avgInfo}Vocabulary count: ${vocabCount}. Level: ${level || 'unknown'}.
Rules:
- Suggest 2-3 small actionable tasks.
- Balance speaking, vocabulary, writing.
- Keep it practical and motivating.
Return JSON only:
{
  "speaking": "...",
  "vocabulary": "...",
  "writing": "...",
  "motivation": "..."
}`;

    const content = await this.megaLLM.chatCompletion(systemPrompt, 'Generate today plan.');
    return this.parseJSON(content);
  }

  // Coach: identify one bottleneck
  async detectWeakness(question: string, answer: string, type: string) {
    const systemPrompt = `Analyze one main weakness slowing learner progress.
Task type: ${type}
Choose only one category:
- Grammar
- Vocabulary
- Fluency
- Coherence
- Sentence length control
- Pronunciation clarity (for speaking)
Return JSON only:
{
  "weakness": "...",
  "reason": "...",
  "action": "..."
}
Keep it short and actionable.`;

    const userPrompt = `Question: "${question}"\nAnswer: "${answer}"`;
    const content = await this.megaLLM.chatCompletion(systemPrompt, userPrompt);
    return this.parseJSON(content);
  }

  // Coach: progress story
  async generateProgressStory(feedbackHistory: { ponyoScore: number; level: string; type: string; feedback: any }[]) {
    const summary = feedbackHistory.map((f, i) =>
      `Attempt ${i + 1}: ${f.type}, score ${f.ponyoScore}, level ${f.level}`,
    ).join('\n');

    const systemPrompt = `You are Ponyo, a learning coach tracking progress over time.
Based on recent sessions, write a short progress reflection.
Return JSON only:
{
  "progress": "...",
  "needsWork": "...",
  "nextAction": "..."
}
No long technical analysis.`;

    const userPrompt = `History:\n${summary}`;
    const content = await this.megaLLM.chatCompletion(systemPrompt, userPrompt);
    return this.parseJSON(content);
  }

  // Coach: 7-day speaking roadmap
  async generateLearningRoadmap(level: string) {
    const systemPrompt = `Create a practical 7-day speaking roadmap for level ${level || 'basic to intermediate'}.
Rules:
- 1 small speaking topic per day.
- Increase difficulty gradually.
- Use practical real-life topics.
Return JSON only:
{
  "days": [
    { "day": 1, "topic": "...", "instruction": "..." },
    { "day": 2, "topic": "...", "instruction": "..." },
    { "day": 3, "topic": "...", "instruction": "..." },
    { "day": 4, "topic": "...", "instruction": "..." },
    { "day": 5, "topic": "...", "instruction": "..." },
    { "day": 6, "topic": "...", "instruction": "..." },
    { "day": 7, "topic": "...", "instruction": "..." }
  ]
}`;

    const content = await this.megaLLM.chatCompletion(systemPrompt, 'Generate a 7-day roadmap.');
    return this.parseJSON(content);
  }

  // Coach: one micro suggestion
  async generateMicroFeedback(answer: string) {
    const systemPrompt = `Give one tiny improvement suggestion for this learner response.
Focus on linker use, expansion, grammar, or better vocabulary.
Return JSON only:
{
  "suggestion": "...",
  "example": "..."
}
Short and practical.`;

    const userPrompt = `Learner answer: "${answer}"`;
    const content = await this.megaLLM.chatCompletion(systemPrompt, userPrompt);
    return this.parseJSON(content);
  }

  private normalizeSpeakingResult(raw: any, mode: 'voice' | 'text', transcript: string) {
    const isVoice = mode === 'voice';
    const criteriaRaw = raw?.criteria || raw?.scores || {};

    const criteria: any = {
      fluencyCoherence: this.normalizeCriterion(
        criteriaRaw.fluencyCoherence ?? criteriaRaw.fluency_coherence ?? criteriaRaw.fluency ?? criteriaRaw.coherence,
      ),
      lexicalResource: this.normalizeCriterion(
        criteriaRaw.lexicalResource ?? criteriaRaw.lexical_resource ?? criteriaRaw.vocabulary ?? criteriaRaw.lexical,
      ),
      grammar: this.normalizeCriterion(
        criteriaRaw.grammar ?? criteriaRaw.grammaticalRangeAccuracy,
      ),
    };

    if (isVoice) {
      criteria.pronunciation = this.normalizeCriterion(criteriaRaw.pronunciation);
    }

    const allBands = Object.values(criteria).map((c: any) => c.band);
    const overallBand = this.toBand(raw?.overallBand, this.averageBand(allBands));
    const ponyoScore = this.toScore(raw?.ponyoScore, this.bandToScore(overallBand));

    return {
      mode,
      criteria,
      overallBand,
      ponyoScore,
      maxScore: 100,
      level: raw?.level || this.scoreToLevel(ponyoScore),
      suggestions: this.normalizeSuggestions(raw?.suggestions),
      recommendedAnswer: typeof raw?.recommendedAnswer === 'string' ? raw.recommendedAnswer : '',
      transcript: isVoice ? transcript : '',
      textModeNotice: isVoice ? undefined : 'Text mode does not evaluate pronunciation.',
    };
  }

  private normalizeConversationResult(raw: any, mode: 'voice' | 'text') {
    const isVoice = mode === 'voice';
    const criteriaRaw = raw?.criteria || raw?.scores || {};

    const criteria: any = {
      fluency: this.normalizeCriterion(criteriaRaw.fluency ?? criteriaRaw.fluencyCoherence),
      vocabulary: this.normalizeCriterion(criteriaRaw.vocabulary ?? criteriaRaw.lexicalResource),
      grammar: this.normalizeCriterion(criteriaRaw.grammar),
    };

    if (isVoice) {
      criteria.pronunciation = this.normalizeCriterion(criteriaRaw.pronunciation);
    }

    const interactionRaw = raw?.interaction || {};
    const interactionBand = this.toBand(interactionRaw?.band, this.averageBand(Object.values(criteria).map((c: any) => c.band)));
    const interactionScore = this.toScore(interactionRaw?.score, this.bandToScore(interactionBand));

    const baseBands = Object.values(criteria).map((c: any) => c.band);
    baseBands.push(interactionBand);
    const overallBand = this.toBand(raw?.overallBand, this.averageBand(baseBands));
    const ponyoScore = this.toScore(raw?.ponyoScore, this.bandToScore(overallBand));

    return {
      mode,
      criteria,
      interaction: {
        score: interactionScore,
        band: interactionBand,
        feedback: typeof interactionRaw?.feedback === 'string' ? interactionRaw.feedback : '',
      },
      overallBand,
      ponyoScore,
      maxScore: 100,
      level: raw?.level || this.scoreToLevel(ponyoScore),
      summary: typeof raw?.summary === 'string' ? raw.summary : '',
      suggestions: this.normalizeSuggestions(raw?.suggestions),
      textModeNotice: isVoice ? undefined : 'Text mode does not evaluate pronunciation.',
    };
  }

  private normalizeCriterion(raw: any) {
    return {
      band: this.toBand(raw?.band ?? raw?.score ?? raw, 5),
      feedback: typeof raw?.feedback === 'string'
        ? raw.feedback
        : typeof raw === 'string'
          ? raw
          : '',
    };
  }

  private normalizeSuggestions(raw: any): string[] {
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((s: any) => typeof s === 'string')
      .map((s: string) => s.trim())
      .filter(Boolean)
      .slice(0, 5);
  }

  private toBand(value: any, fallback: number): number {
    const num = this.toNumber(value);
    if (num === null) return this.roundBand(fallback);

    if (num <= 9) return this.roundBand(num);
    if (num <= 100) {
      const converted = 1 + (num / 100) * 8;
      return this.roundBand(converted);
    }

    return this.roundBand(9);
  }

  private toScore(value: any, fallback: number): number {
    const num = this.toNumber(value);
    if (num === null) return this.clampScore(fallback);

    if (num <= 9) return this.bandToScore(num);
    return this.clampScore(num);
  }

  private toNumber(value: any): number | null {
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value === 'string') {
      const parsed = parseFloat(value);
      return Number.isFinite(parsed) ? parsed : null;
    }
    return null;
  }

  private averageBand(values: number[]): number {
    const list = values.filter(v => Number.isFinite(v));
    if (!list.length) return 0;
    return list.reduce((a, b) => a + b, 0) / list.length;
  }

  private roundBand(value: number): number {
    const clamped = Math.min(9, Math.max(0, value));
    return Math.round(clamped * 2) / 2;
  }

  private bandToScore(band: number): number {
    const safeBand = Math.min(9, Math.max(0, band));
    if (safeBand <= 0) return 0;
    const normalized = ((safeBand - 1) / 8) * 100;
    return this.clampScore(normalized);
  }

  private clampScore(value: number): number {
    const clamped = Math.min(100, Math.max(0, value));
    return Math.round(clamped);
  }

  private scoreToLevel(score: number): string {
    if (score >= 95) return 'Expert';
    if (score >= 90) return 'Advanced+';
    if (score >= 85) return 'Advanced';
    if (score >= 80) return 'Strong';
    if (score >= 70) return 'Upper-Int';
    if (score >= 65) return 'Competent';
    if (score >= 60) return 'Int+';
    if (score >= 55) return 'Intermediate';
    if (score >= 50) return 'Developing';
    if (score >= 45) return 'Basic+';
    if (score >= 40) return 'Basic';
    if (score >= 35) return 'Limited';
    if (score >= 30) return 'Very Basic';
    if (score >= 20) return 'Beginner';
    if (score >= 10) return 'Starter';
    return 'No ability';
  }

  // Helper: Parse JSON safely
  private parseJSON(content: string) {
    try {
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) return JSON.parse(jsonMatch[0]);
      const arrayMatch = content.match(/\[[\s\S]*\]/);
      if (arrayMatch) return JSON.parse(arrayMatch[0]);
      return JSON.parse(content);
    } catch (e) {
      console.error('Failed to parse Ponyo AI response:', content);
      throw new Error('Khong the phan tich ket qua tu AI. Vui long thu lai.');
    }
  }
}
