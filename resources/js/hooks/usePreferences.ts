import { router, usePage } from '@inertiajs/react';
import { useCallback, useEffect, useState } from 'react';
import { translate, TranslationKey } from '@/lib/i18n';
import { DisplayPreferences, PageProps } from '@/types';

const STORAGE_KEY = 'korki_display_preferences_v1';

export const DEFAULT_PREFERENCES: DisplayPreferences = {
    theme: 'light',
    ui_scale: 108,
    locale: 'pl',
    reduced_motion: false,
};

export function applyDisplayPreferencesToDom(prefs: DisplayPreferences): void {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;

    const prefersDark =
        typeof window !== 'undefined' &&
        window.matchMedia &&
        window.matchMedia('(prefers-color-scheme: dark)').matches;

    const isDark = prefs.theme === 'dark' || (prefs.theme === 'system' && prefersDark);

    root.classList.toggle('dark', isDark);
    root.dataset.theme = isDark ? 'dark' : 'light';
    root.dataset.uiScale = String(prefs.ui_scale || 108);
    root.classList.toggle('reduced-motion', Boolean(prefs.reduced_motion));
    root.lang = prefs.locale === 'en' ? 'en' : 'pl';

    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
        // Ignoruj ograniczenia localStorage w trybie prywatnym
    }
}

export function readStoredPreferences(fallback?: DisplayPreferences): DisplayPreferences {
    const base = fallback ?? DEFAULT_PREFERENCES;
    if (typeof window === 'undefined') return base;
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return base;
        const parsed = JSON.parse(raw);
        return {
            theme: ['light', 'dark', 'system'].includes(parsed.theme) ? parsed.theme : base.theme,
            ui_scale: [100, 108, 115, 122].includes(Number(parsed.ui_scale)) ? Number(parsed.ui_scale) : base.ui_scale,
            locale: parsed.locale === 'en' ? 'en' : 'pl',
            reduced_motion: typeof parsed.reduced_motion === 'boolean' ? parsed.reduced_motion : base.reduced_motion,
        };
    } catch {
        return base;
    }
}

export function usePreferences() {
    const { auth, preferences: serverPrefs } = usePage<PageProps>().props;
    const initial: DisplayPreferences = auth.user
        ? (serverPrefs ?? DEFAULT_PREFERENCES)
        : readStoredPreferences(serverPrefs ?? DEFAULT_PREFERENCES);

    const [prefs, setPrefs] = useState<DisplayPreferences>(initial);

    useEffect(() => {
        const resolved = auth.user
            ? (serverPrefs ?? DEFAULT_PREFERENCES)
            : readStoredPreferences(serverPrefs ?? DEFAULT_PREFERENCES);
        setPrefs(resolved);
        applyDisplayPreferencesToDom(resolved);
    }, [
        auth.user?.id,
        serverPrefs?.theme,
        serverPrefs?.ui_scale,
        serverPrefs?.locale,
        serverPrefs?.reduced_motion,
    ]);

    useEffect(() => {
        if (prefs.theme !== 'system' || typeof window === 'undefined' || !window.matchMedia) return;
        const mq = window.matchMedia('(prefers-color-scheme: dark)');
        const listener = () => applyDisplayPreferencesToDom(prefs);
        mq.addEventListener?.('change', listener);
        return () => mq.removeEventListener?.('change', listener);
    }, [prefs]);

    const updatePreferences = useCallback(
        (patch: Partial<DisplayPreferences>, persist = true) => {
            setPrefs((prev) => {
                const next = { ...prev, ...patch };
                applyDisplayPreferencesToDom(next);
                if (persist) {
                    router.post(
                        route('preferences.display'),
                        next as unknown as Record<string, string | number | boolean>,
                        { preserveScroll: true, preserveState: true }
                    );
                }
                return next;
            });
        },
        []
    );

    const t = useCallback(
        (key: TranslationKey) => translate(prefs.locale, key),
        [prefs.locale]
    );

    return {
        preferences: prefs,
        isDark:
            prefs.theme === 'dark' ||
            (prefs.theme === 'system' &&
                typeof window !== 'undefined' &&
                window.matchMedia?.('(prefers-color-scheme: dark)').matches),
        updatePreferences,
        t,
    };
}
