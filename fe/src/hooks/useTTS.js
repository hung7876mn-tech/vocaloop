import { useState, useCallback, useRef, useEffect } from 'react';
import { getVoiceById, DEFAULT_VOICE_ID, DEFAULT_SPEED } from '../utils/voiceConfig';

/**
 * TTS hook for Ponyo Studio.
 * - Cancels previous speech before new speak()
 * - Mode-specific voice memory (speaking vs writing)
 * - Configurable speed (persisted)
 * - Auto-selects best browser voice by lang + gender
 */
export default function useTTS(mode = 'speaking') {
    const storageKeyVoice = `ponyo_voice_${mode}`;
    const storageKeySpeed = `ponyo_voice_speed`;

    const [voiceId, setVoiceId] = useState(() =>
        localStorage.getItem(storageKeyVoice) || DEFAULT_VOICE_ID
    );
    const [speed, setSpeed] = useState(() =>
        parseFloat(localStorage.getItem(storageKeySpeed)) || DEFAULT_SPEED
    );
    const [isSpeaking, setIsSpeaking] = useState(false);
    const browserVoicesRef = useRef([]);

    // Load browser voices
    useEffect(() => {
        const loadVoices = () => {
            browserVoicesRef.current = window.speechSynthesis?.getVoices() || [];
        };
        loadVoices();
        window.speechSynthesis?.addEventListener?.('voiceschanged', loadVoices);
        return () => window.speechSynthesis?.removeEventListener?.('voiceschanged', loadVoices);
    }, []);

    // Persist voice selection per mode
    useEffect(() => {
        localStorage.setItem(storageKeyVoice, voiceId);
    }, [voiceId, storageKeyVoice]);

    // Persist speed
    useEffect(() => {
        localStorage.setItem(storageKeySpeed, String(speed));
    }, [speed, storageKeySpeed]);

    // Pick the best matching browser voice for a config entry
    const pickBrowserVoice = useCallback((voiceCfg) => {
        const voices = browserVoicesRef.current;
        if (!voices.length) return null;

        // Score each browser voice
        let best = null, bestScore = -1;
        for (const bv of voices) {
            let score = 0;
            const bvLang = bv.lang?.replace('_', '-') || '';

            // Exact lang match
            if (bvLang === voiceCfg.lang) score += 10;
            // Base lang match (en)
            else if (bvLang.startsWith(voiceCfg.lang.split('-')[0])) score += 3;

            // Gender heuristic from voice name
            const nameL = bv.name.toLowerCase();
            if (voiceCfg.gender === 'female' && /female|woman|girl|zira|hazel|susan|jenny|aria|jenny|samantha/i.test(nameL)) score += 5;
            if (voiceCfg.gender === 'male' && /male|man|boy|david|mark|james|guy|daniel|ryan|george/i.test(nameL)) score += 5;

            // Prefer non-compact, high-quality voices
            if (/premium|enhanced|neural|natural/i.test(nameL)) score += 2;
            if (bv.localService === false) score += 1; // network voices often higher quality

            if (score > bestScore) { best = bv; bestScore = score; }
        }
        return best;
    }, []);

    /** Stop any current speech */
    const stop = useCallback(() => {
        window.speechSynthesis?.cancel();
        setIsSpeaking(false);
    }, []);

    /** Speak text. Always cancels previous speech first. */
    const speak = useCallback((text) => {
        if (!text || !window.speechSynthesis) return;

        // Cancel overlap
        window.speechSynthesis.cancel();

        const voiceCfg = getVoiceById(voiceId);
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = voiceCfg.lang;
        utterance.rate = speed;
        utterance.pitch = voiceCfg.gender === 'female' ? 1.05 : 0.95;

        const browserVoice = pickBrowserVoice(voiceCfg);
        if (browserVoice) utterance.voice = browserVoice;

        utterance.onstart = () => setIsSpeaking(true);
        utterance.onend = () => setIsSpeaking(false);
        utterance.onerror = () => setIsSpeaking(false);

        window.speechSynthesis.speak(utterance);
    }, [voiceId, speed, pickBrowserVoice]);

    /** Preview a voice (used by VoicePicker) */
    const preview = useCallback((previewVoiceId, sampleText) => {
        if (!sampleText || !window.speechSynthesis) return;
        window.speechSynthesis.cancel();

        const voiceCfg = getVoiceById(previewVoiceId);
        const utterance = new SpeechSynthesisUtterance(sampleText);
        utterance.lang = voiceCfg.lang;
        utterance.rate = speed;
        utterance.pitch = voiceCfg.gender === 'female' ? 1.05 : 0.95;

        const browserVoice = pickBrowserVoice(voiceCfg);
        if (browserVoice) utterance.voice = browserVoice;

        window.speechSynthesis.speak(utterance);
    }, [speed, pickBrowserVoice]);

    const voiceConfig = getVoiceById(voiceId);

    return {
        speak,
        stop,
        preview,
        isSpeaking,
        voiceId,
        setVoiceId,
        voiceConfig,
        speed,
        setSpeed,
    };
}
