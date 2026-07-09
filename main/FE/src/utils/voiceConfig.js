/**
 * Voice configuration for Ponyo Studio TTS.
 * 10 named voices grouped by accent, mapped to browser SpeechSynthesis voices.
 */

export const VOICES = [
    // ── American Accent ──
    { id: 'thalia', name: 'Thalia', gender: 'female', accent: 'American', lang: 'en-US' },
    { id: 'andromeda', name: 'Andromeda', gender: 'female', accent: 'American', lang: 'en-US' },
    { id: 'helena', name: 'Helena', gender: 'female', accent: 'American', lang: 'en-US' },
    { id: 'apollo', name: 'Apollo', gender: 'male', accent: 'American', lang: 'en-US' },
    { id: 'arcas', name: 'Arcas', gender: 'male', accent: 'American', lang: 'en-US' },
    { id: 'aries', name: 'Aries', gender: 'male', accent: 'American', lang: 'en-US' },
    { id: 'asteria', name: 'Asteria', gender: 'male', accent: 'American', lang: 'en-US' },
    // ── British Accent ──
    { id: 'draco', name: 'Draco', gender: 'male', accent: 'British', lang: 'en-GB' },
    { id: 'pandora', name: 'Pandora', gender: 'female', accent: 'British', lang: 'en-GB' },
    // ── Filipino Accent ──
    { id: 'amalthea', name: 'Amalthea', gender: 'female', accent: 'Filipino', lang: 'en-PH' },
];

/** Group voices by accent for UI rendering */
export const VOICE_GROUPS = [
    { accent: 'American', flag: '🇺🇸', voices: VOICES.filter(v => v.accent === 'American') },
    { accent: 'British', flag: '🇬🇧', voices: VOICES.filter(v => v.accent === 'British') },
    { accent: 'Filipino', flag: '🇵🇭', voices: VOICES.filter(v => v.accent === 'Filipino') },
];

/** Default voice */
export const DEFAULT_VOICE_ID = 'thalia';

/** Speed options */
export const SPEED_OPTIONS = [
    { value: 0.75, label: '0.75x' },
    { value: 1, label: '1x' },
    { value: 1.25, label: '1.25x' },
];

/** Default speed */
export const DEFAULT_SPEED = 1;

/** Get a voice config by id */
export const getVoiceById = (id) => VOICES.find(v => v.id === id) || VOICES[0];

/** Sample sentences for voice preview, varied by voice to sound natural */
const SAMPLES = [
    "Hello! I'm here to help you practice English.",
    "Let me read this question for you.",
    "Welcome to your speaking practice session!",
    "Your pronunciation is getting better every day.",
    "Are you ready to begin the next question?",
];

export const getSampleText = (voiceName) =>
    `Hi, I'm ${voiceName}. ${SAMPLES[Math.floor(Math.random() * SAMPLES.length)]}`;
