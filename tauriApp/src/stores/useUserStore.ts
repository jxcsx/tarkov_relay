import { defineStore } from 'pinia';
import { ref, computed } from 'vue';

const STORAGE_KEY = 'tr_username';
export const MAX_USERNAME_LENGTH = 24;

export function sanitizeUsername(raw: string): string {
    return raw.replace(/[^\p{L}\p{N} _\-.]/gu, '').trim().slice(0, MAX_USERNAME_LENGTH);
}

function loadUsername(): string | null {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        return saved ? sanitizeUsername(saved) || null : null;
    } catch {
        return null;
    }
}

export const useUserStore = defineStore('user', () => {
    const username = ref<string | null>(loadUsername());
    const hasUsername = computed(() => !!username.value);

    function setUsername(raw: string): boolean {
        const clean = sanitizeUsername(raw);
        if (!clean) return false;
        username.value = clean;
        try { localStorage.setItem(STORAGE_KEY, clean); } catch { /* ignore */ }
        return true;
    }

    function clearUsername() {
        username.value = null;
        try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
    }

    return { username, hasUsername, setUsername, clearUsername };
});
