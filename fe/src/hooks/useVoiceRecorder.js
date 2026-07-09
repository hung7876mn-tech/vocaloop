import { useState, useCallback, useRef, useEffect } from 'react';

const MAX_DURATION = 180; // 3 minutes in seconds

/**
 * Voice recording hook with Speech-to-Text + raw audio capture.
 * - Dynamic STT language
 * - 3-minute max recording with countdown
 * - Captures audio blob for voice-mode evidence
 * - Exposes speech metadata for backend evaluation
 */
export default function useVoiceRecorder(lang = 'en-US') {
    const [isRecording, setIsRecording] = useState(false);
    const [transcript, setTranscript] = useState('');
    const [interimTranscript, setInterimTranscript] = useState('');
    const [timeLeft, setTimeLeft] = useState(MAX_DURATION);
    const [confidence, setConfidence] = useState(null); // 0-1 or null
    const [audioBlob, setAudioBlob] = useState(null);
    const [audioUrl, setAudioUrl] = useState('');
    const [recordingDurationSec, setRecordingDurationSec] = useState(0);

    const recognitionRef = useRef(null);
    const timerRef = useRef(null);
    const startTimeRef = useRef(null);
    const isRecordingRef = useRef(false);

    const mediaStreamRef = useRef(null);
    const mediaRecorderRef = useRef(null);
    const mediaChunksRef = useRef([]);

    const isSttSupported = typeof window !== 'undefined' &&
        ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window);

    const isAudioCaptureSupported = typeof window !== 'undefined' &&
        !!window.MediaRecorder &&
        !!navigator.mediaDevices?.getUserMedia;

    const isSupported = isSttSupported;

    const revokeAudioUrl = useCallback(() => {
        if (audioUrl) {
            URL.revokeObjectURL(audioUrl);
        }
    }, [audioUrl]);

    const stopMediaStream = useCallback(() => {
        if (mediaStreamRef.current) {
            mediaStreamRef.current.getTracks().forEach(track => track.stop());
            mediaStreamRef.current = null;
        }
    }, []);

    const stopRecording = useCallback(() => {
        isRecordingRef.current = false;
        setIsRecording(false);
        clearInterval(timerRef.current);
        timerRef.current = null;

        const startedAt = startTimeRef.current;
        startTimeRef.current = null;
        if (startedAt) {
            const elapsed = Math.max(0, Math.round((Date.now() - startedAt) / 1000));
            setRecordingDurationSec(elapsed);
            setTimeLeft(Math.max(0, MAX_DURATION - elapsed));
        }

        if (recognitionRef.current) {
            try { recognitionRef.current.stop(); } catch (_) { }
            recognitionRef.current = null;
        }

        if (mediaRecorderRef.current) {
            try {
                if (mediaRecorderRef.current.state !== 'inactive') {
                    mediaRecorderRef.current.stop();
                }
            } catch (_) { }
            mediaRecorderRef.current = null;
        } else {
            stopMediaStream();
        }

        setInterimTranscript('');
    }, [stopMediaStream]);

    const startRecording = useCallback(async () => {
        if (!isSupported || isRecording) return;

        revokeAudioUrl();
        setAudioBlob(null);
        setAudioUrl('');
        setRecordingDurationSec(0);
        setTranscript('');
        setInterimTranscript('');
        setConfidence(null);
        setTimeLeft(MAX_DURATION);

        // Start raw audio capture (best-effort).
        if (isAudioCaptureSupported) {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                mediaStreamRef.current = stream;
                mediaChunksRef.current = [];

                const mediaRecorder = new MediaRecorder(stream);
                mediaRecorderRef.current = mediaRecorder;

                mediaRecorder.ondataavailable = (event) => {
                    if (event.data && event.data.size > 0) {
                        mediaChunksRef.current.push(event.data);
                    }
                };

                mediaRecorder.onstop = () => {
                    const chunks = mediaChunksRef.current;
                    mediaChunksRef.current = [];
                    if (chunks.length > 0) {
                        const mimeType = mediaRecorder.mimeType || 'audio/webm';
                        const blob = new Blob(chunks, { type: mimeType });
                        setAudioBlob(blob);
                        const nextUrl = URL.createObjectURL(blob);
                        setAudioUrl(nextUrl);
                    }
                    stopMediaStream();
                };

                mediaRecorder.start();
            } catch (err) {
                console.warn('[VoiceRecorder] Audio capture unavailable:', err);
                stopMediaStream();
                mediaRecorderRef.current = null;
            }
        }

        const SpeechRecognition = window.webkitSpeechRecognition || window.SpeechRecognition;
        const recognition = new SpeechRecognition();

        recognition.lang = lang;
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.maxAlternatives = 1;

        let finalText = '';

        recognition.onresult = (event) => {
            let interim = '';
            let maxConf = null;

            for (let i = event.resultIndex; i < event.results.length; i++) {
                const result = event.results[i];
                const text = result[0]?.transcript || '';
                const conf = result[0]?.confidence;

                if (typeof conf === 'number' && (maxConf === null || conf > maxConf)) {
                    maxConf = conf;
                }

                if (result.isFinal) {
                    finalText += text + ' ';
                } else {
                    interim += text;
                }
            }

            setTranscript(finalText.trim());
            setInterimTranscript(interim);
            if (maxConf !== null) setConfidence(maxConf);
        };

        recognition.onerror = (event) => {
            console.warn('[VoiceRecorder] STT error:', event.error);
            if (event.error !== 'no-speech') {
                stopRecording();
            }
        };

        recognition.onend = () => {
            // Auto-restart while recording, until time limit reached.
            if (isRecordingRef.current && startTimeRef.current) {
                const elapsed = (Date.now() - startTimeRef.current) / 1000;
                if (elapsed < MAX_DURATION) {
                    try { recognition.start(); } catch (_) { }
                }
            }
        };

        recognitionRef.current = recognition;
        startTimeRef.current = Date.now();
        isRecordingRef.current = true;
        setIsRecording(true);

        try {
            recognition.start();
        } catch (err) {
            console.error('[VoiceRecorder] Failed to start STT:', err);
            stopRecording();
            return;
        }

        timerRef.current = setInterval(() => {
            if (!startTimeRef.current) return;
            const elapsed = Math.floor((Date.now() - startTimeRef.current) / 1000);
            const remaining = Math.max(0, MAX_DURATION - elapsed);
            setTimeLeft(remaining);

            if (remaining <= 0) {
                stopRecording();
            }
        }, 1000);
    }, [isSupported, isRecording, lang, isAudioCaptureSupported, revokeAudioUrl, stopMediaStream, stopRecording]);

    const reset = useCallback(() => {
        stopRecording();
        revokeAudioUrl();
        setTranscript('');
        setInterimTranscript('');
        setConfidence(null);
        setTimeLeft(MAX_DURATION);
        setAudioBlob(null);
        setAudioUrl('');
        setRecordingDurationSec(0);
    }, [stopRecording, revokeAudioUrl]);

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            try { stopRecording(); } catch (_) { }
            try { revokeAudioUrl(); } catch (_) { }
            stopMediaStream();
            clearInterval(timerRef.current);
        };
    }, [stopRecording, revokeAudioUrl, stopMediaStream]);

    /** Format seconds to M:SS */
    const formatTime = (sec) => {
        const m = Math.floor(sec / 60);
        const s = sec % 60;
        return `${m}:${s.toString().padStart(2, '0')}`;
    };

    /** Confidence level to visual label */
    const confidenceLevel = confidence === null ? null
        : confidence >= 0.8 ? { label: 'Cao', color: '#10b981', icon: '●' }
            : confidence >= 0.5 ? { label: 'Trung bình', color: '#f59e0b', icon: '●' }
                : { label: 'Thấp', color: '#ef4444', icon: '●' };

    const finalDuration = recordingDurationSec || Math.max(0, MAX_DURATION - timeLeft);
    const wordCount = transcript.trim() ? transcript.trim().split(/\s+/).length : 0;
    const wpm = finalDuration > 0 ? Math.round((wordCount / finalDuration) * 60) : 0;

    const speechMeta = {
        durationSec: finalDuration,
        confidence: typeof confidence === 'number' ? Number(confidence.toFixed(3)) : undefined,
        audioBytes: audioBlob?.size || 0,
        wordCount,
        wpm,
    };

    return {
        isRecording,
        startRecording,
        stopRecording,
        reset,
        transcript,
        interimTranscript,
        timeLeft,
        formatTime,
        confidence,
        confidenceLevel,
        isSupported,
        isAudioCaptureSupported,
        MAX_DURATION,
        audioBlob,
        audioUrl,
        recordingDurationSec,
        speechMeta,
        hasCapturedInput: !!(transcript.trim() || audioBlob),
    };
}
