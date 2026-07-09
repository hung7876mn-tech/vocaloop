import { playSound } from './audio';

/**
 * Shared combo effects logic for all game modes.
 * Updates glow level and combo message based on current streak.
 * 
 * @param {number} newStreak - Current streak count
 * @param {Function} setGlowLevel - State setter for glow level (0-4)
 * @param {Function} setComboMessage - State setter for combo message string
 */
export function updateComboEffects(newStreak, setGlowLevel, setComboMessage) {
    if (newStreak >= 10) {
        playSound('combo10');
        setGlowLevel(4);
        setComboMessage("👑 HỦY DIỆT!");
    } else if (newStreak >= 7) {
        playSound('combo5');
        setGlowLevel(3);
        setComboMessage("⚡ PHI THƯỜNG!");
    } else if (newStreak >= 5) {
        playSound('combo5');
        setGlowLevel(2);
        setComboMessage("🔥 XUẤT SẮC!");
    } else if (newStreak >= 3) {
        playSound('combo3');
        setGlowLevel(1);
        setComboMessage(newStreak === 3 ? "💪 RẤT TỐT!" : "💪");
    } else if (newStreak > 0) {
        playSound('correct');
        setGlowLevel(0);
        setComboMessage(newStreak === 1 ? "👍 Tốt" : "👍");
    } else {
        setGlowLevel(0);
        setComboMessage(null);
    }

    // Clear message after animation
    if (newStreak > 0) {
        setTimeout(() => setComboMessage(null), 1500);
    }
}
