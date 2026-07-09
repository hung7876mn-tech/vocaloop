import mascot from '../assets/mascot.png';
import mascotIdle from '../assets/mascot_idle.png';
import mascotHappy from '../assets/mascot_happy.png';
import mascotStreak from '../assets/mascot_streak.png';
import mascotBattle from '../assets/mascot_battle.png';
import mascotWrong from '../assets/mascot_wrong.png';

/**
 * Ponyo Learning Companion – State Engine
 * 
 * Priority order:
 *   streak >= 5       → mascot_streak   (on fire)
 *   wrongStreak >= 3  → mascot_wrong    (needs practice)
 *   sessionWin        → mascot_happy    (progress)
 *   inactive > 24h    → mascot_idle     (dormant)
 *   default           → mascot          (calm)
 * 
 * Page-specific overrides can be passed via `override` param.
 */

export const PONYO_MOODS = {
    calm: {
        image: mascot,
        mood: 'calm',
        tooltip: 'Ponyo đang chờ bạn học bài 📚',
        animation: ''
    },
    idle: {
        image: mascotIdle,
        mood: 'idle',
        tooltip: 'Tụi mình đang chờ bạn ôn lại đó... 😴',
        animation: 'ponyo-fade-in'
    },
    happy: {
        image: mascotHappy,
        mood: 'happy',
        tooltip: 'Bạn đang tiến bộ tốt lắm! 🎉',
        animation: 'ponyo-bounce'
    },
    streak: {
        image: mascotStreak,
        mood: 'streak',
        tooltip: 'Bạn đang on fire! Giữ vững nhé! 🔥',
        animation: 'ponyo-glow'
    },
    battle: {
        image: mascotBattle,
        mood: 'battle',
        tooltip: 'Chế độ tập trung cao! 💪',
        animation: 'ponyo-bounce'
    },
    wrong: {
        image: mascotWrong,
        mood: 'wrong',
        tooltip: 'Mình luyện lại nhé? Đừng bỏ cuộc! 💪',
        animation: 'ponyo-fade-in'
    }
};

/**
 * Determine Ponyo mood based on user data and context.
 * 
 * @param {Object} params
 * @param {Object} params.user - User object from AuthContext
 * @param {Object} [params.stats] - Dashboard stats (wordsDue, etc.)
 * @param {string} [params.override] - Force a specific mood ('happy', 'battle', 'wrong', etc.)
 * @param {string} [params.page] - Current page context ('home', 'game', 'leaderboard', 'shop')
 * @returns {{ image, mood, tooltip, animation }}
 */
export function getPonyoState({ user, stats, override, page } = {}) {
    // 1. Explicit override takes highest priority
    if (override && PONYO_MOODS[override]) {
        return PONYO_MOODS[override];
    }

    const currentStreak = user?.currentStreak || 0;
    const lastStudyDate = user?.lastStudyDate;
    const wordsDue = stats?.wordsDue || 0;

    // 2. Streak >= 5 → on fire
    if (currentStreak >= 5) {
        return PONYO_MOODS.streak;
    }

    // 3. Inactive > 24h or has SRS due words → idle
    if (lastStudyDate) {
        const hoursSinceStudy = (Date.now() - new Date(lastStudyDate).getTime()) / (1000 * 60 * 60);
        if (hoursSinceStudy > 24) {
            return PONYO_MOODS.idle;
        }
    }

    // 4. SRS words due → idle (gentle nudge)
    if (wordsDue > 0 && page === 'home') {
        return PONYO_MOODS.idle;
    }

    // 5. Default → calm
    return PONYO_MOODS.calm;
}

/**
 * Get Ponyo state for game results.
 * 
 * @param {number} accuracy - 0-100
 * @param {number} correctStreak - consecutive correct answers
 * @returns {{ image, mood, tooltip, animation }}
 */
export function getGamePonyo(accuracy, correctStreak = 0) {
    if (accuracy >= 80 || correctStreak >= 20) {
        return PONYO_MOODS.battle;
    }
    if (accuracy >= 50) {
        return PONYO_MOODS.happy;
    }
    if (accuracy < 40) {
        return PONYO_MOODS.wrong;
    }
    return PONYO_MOODS.happy;
}

// ─── Event Dispatchers (communicate with MascotEngine) ───

/** Trigger a mood change on the living mascot */
export function triggerPonyoEmotion(emotion) {
    window.dispatchEvent(new CustomEvent('ponyo:emotion', { detail: { emotion } }));
}

/** Show a speech bubble on the mascot */
export function triggerPonyoSay(text, duration) {
    window.dispatchEvent(new CustomEvent('ponyo:say', { detail: { text, duration } }));
}

/** Guide the mascot to a UI element */
export function triggerPonyoGuide(selector, text) {
    window.dispatchEvent(new CustomEvent('ponyo:guide', { detail: { selector, text } }));
}

/** Trigger celebration animation */
export function triggerPonyoCelebrate() {
    window.dispatchEvent(new CustomEvent('ponyo:celebrate'));
}
