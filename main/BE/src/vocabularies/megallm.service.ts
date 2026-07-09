import { Injectable } from '@nestjs/common';

@Injectable()
export class MegaLLMService {
    private readonly baseUrl = 'https://ai.megallm.io/v1';
    private readonly apiKey: string;
    private readonly model = 'openai-gpt-oss-20b';
    private readonly MAX_RETRIES = 3;

    constructor() {
        const configuredKey = process.env.MEGALLM_API_KEY?.trim();
        const isProduction = process.env.NODE_ENV === 'production';

        if (!configuredKey) {
            if (isProduction) {
                throw new Error('MEGALLM_API_KEY is required in production.');
            }
            this.apiKey = '';
            return;
        }

        this.apiKey = configuredKey;
    }

    private ensureApiKey(): void {
        if (!this.apiKey) {
            throw new Error('MEGALLM_API_KEY is not configured.');
        }
    }

    // ─── Retry wrapper: only retry on 429 or 5xx ───
    private async fetchWithRetry(url: string, options: RequestInit): Promise<Response> {
        for (let attempt = 0; attempt <= this.MAX_RETRIES; attempt++) {
            const response = await fetch(url, options);

            if (response.ok) return response;

            // Only retry on 429 (rate limit) or 5xx (server error)
            const isRetryable = response.status === 429 || response.status >= 500;
            if (isRetryable && attempt < this.MAX_RETRIES) {
                const delay = Math.pow(2, attempt) * 1000; // 1s, 2s, 4s
                console.warn(`MegaLLM ${response.status} — retry ${attempt + 1}/${this.MAX_RETRIES} in ${delay}ms`);
                await new Promise(r => setTimeout(r, delay));
                continue;
            }

            // Non-retryable error (400, 401, 403…) or retries exhausted
            const errorText = await response.text();
            console.error('MegaLLM API error:', response.status, errorText);
            throw new Error(`MegaLLM API error: ${response.status}`);
        }

        // Should never reach here, but TypeScript needs it
        throw new Error('MegaLLM API: unexpected retry loop exit');
    }

    async chatWithHistory(systemPrompt: string, messages: { role: string; content: string }[]): Promise<string> {
        this.ensureApiKey();

        const response = await this.fetchWithRetry(`${this.baseUrl}/chat/completions`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${this.apiKey}`,
            },
            body: JSON.stringify({
                model: this.model,
                messages: [
                    { role: 'system', content: systemPrompt },
                    ...messages,
                ],
                temperature: 0.7,
                max_tokens: 4000,
            }),
        });

        const data = await response.json();
        return data.choices?.[0]?.message?.content || '';
    }

    async chatCompletion(systemPrompt: string, userPrompt: string): Promise<string> {
        this.ensureApiKey();

        const response = await this.fetchWithRetry(`${this.baseUrl}/chat/completions`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${this.apiKey}`,
            },
            body: JSON.stringify({
                model: this.model,
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: userPrompt },
                ],
                temperature: 0.7,
                max_tokens: 4000,
            }),
        });

        const data = await response.json();
        return data.choices?.[0]?.message?.content || '';
    }

    async generateVocabularyByTopic(topic: string, count: number = 10): Promise<any[]> {
        const systemPrompt = `Bạn là một trợ lý giáo dục tiếng Anh chuyên nghiệp. Hãy tạo danh sách từ vựng tiếng Anh theo chủ đề được yêu cầu.
Trả về KẾT QUẢ DƯỚI DẠNG JSON ARRAY thuần túy, không có markdown, không có backtick, không có text thừa.
Mỗi từ có cấu trúc:
{
  "word": "từ tiếng Anh",
  "meaning": "nghĩa tiếng Việt",
  "pronunciation": "phiên âm IPA (không có dấu /)",
  "type": "NOUN/VERB/ADJECTIVE/ADVERB",
  "example": "câu ví dụ tiếng Anh (kèm nghĩa tiếng Việt trong ngoặc)"
}`;

        const userPrompt = `Tạo ${count} từ vựng tiếng Anh về chủ đề: "${topic}". Chọn các từ phổ biến, hữu ích cho IELTS. Trả về JSON array.`;

        const content = await this.chatCompletion(systemPrompt, userPrompt);

        try {
            // Try to extract JSON array from the response
            const jsonMatch = content.match(/\[[\s\S]*\]/);
            if (jsonMatch) {
                return JSON.parse(jsonMatch[0]);
            }
            return JSON.parse(content);
        } catch (e) {
            console.error('Failed to parse MegaLLM response:', content);
            throw new Error('Không thể phân tích kết quả từ AI. Vui lòng thử lại.');
        }
    }

    async extractVocabularyFromText(text: string, highlightedWords: string[]): Promise<any[]> {
        const systemPrompt = `Bạn là một trợ lý giáo dục tiếng Anh chuyên nghiệp. Người dùng sẽ cung cấp một đoạn văn tiếng Anh và một danh sách các từ được bôi đen.
Hãy phân tích từng từ được bôi đen trong ngữ cảnh đoạn văn và trả về thông tin chi tiết.
Trả về KẾT QUẢ DƯỚI DẠNG JSON ARRAY thuần túy, không có markdown, không có backtick, không có text thừa.
Mỗi từ có cấu trúc:
{
  "word": "từ tiếng Anh",
  "meaning": "nghĩa tiếng Việt (phù hợp với ngữ cảnh đoạn văn)",
  "pronunciation": "phiên âm IPA (không có dấu /)",
  "type": "NOUN/VERB/ADJECTIVE/ADVERB",
  "example": "câu ví dụ từ chính đoạn văn hoặc câu mới (kèm nghĩa tiếng Việt trong ngoặc)"
}`;

        const userPrompt = `Đoạn văn: "${text}"

Các từ được bôi đen cần phân tích: ${highlightedWords.join(', ')}

Hãy phân tích từng từ trong ngữ cảnh đoạn văn trên. Trả về JSON array.`;

        const content = await this.chatCompletion(systemPrompt, userPrompt);

        try {
            const jsonMatch = content.match(/\[[\s\S]*\]/);
            if (jsonMatch) {
                return JSON.parse(jsonMatch[0]);
            }
            return JSON.parse(content);
        } catch (e) {
            console.error('Failed to parse MegaLLM response:', content);
            throw new Error('Không thể phân tích kết quả từ AI. Vui lòng thử lại.');
        }
    }
}
