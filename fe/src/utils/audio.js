// Simple audio synthesizer using Web Audio API
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

const playTone = (frequency, type, duration, volume = 0.1) => {
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();

    oscillator.type = type;
    oscillator.frequency.value = frequency;

    gainNode.gain.setValueAtTime(volume, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + duration);

    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    oscillator.start();
    oscillator.stop(audioCtx.currentTime + duration);
};

export const playSound = (type) => {
    switch (type) {
        case 'correct':
            playTone(600, 'sine', 0.1, 0.1);
            setTimeout(() => playTone(800, 'sine', 0.2, 0.1), 100);
            break;
        case 'wrong':
            playTone(300, 'sawtooth', 0.3, 0.1);
            setTimeout(() => playTone(200, 'sawtooth', 0.3, 0.1), 150);
            break;
        case 'combo3': // Small success
            playTone(500, 'sine', 0.1, 0.1);
            setTimeout(() => playTone(700, 'sine', 0.1, 0.1), 100);
            setTimeout(() => playTone(900, 'sine', 0.3, 0.1), 200);
            break;
        case 'combo5': // Stronger
            playTone(400, 'triangle', 0.1, 0.15);
            setTimeout(() => playTone(600, 'triangle', 0.1, 0.15), 80);
            setTimeout(() => playTone(800, 'triangle', 0.1, 0.15), 160);
            setTimeout(() => playTone(1000, 'triangle', 0.4, 0.15), 240);
            break;
        case 'combo10': // Victory / "Hủy diệt"
            // Arpeggio
            [523.25, 659.25, 783.99, 1046.50, 1318.51, 1567.98].forEach((freq, i) => {
                setTimeout(() => playTone(freq, 'sine', 0.4, 0.2), i * 80);
            });
            break;
        default:
            break;
    }
};
