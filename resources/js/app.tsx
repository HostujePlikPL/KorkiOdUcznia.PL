import '../css/app.css';

import { createInertiaApp } from '@inertiajs/react';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import { createRoot } from 'react-dom/client';
import { applyDisplayPreferencesToDom, DEFAULT_PREFERENCES, readStoredPreferences } from './hooks/usePreferences';
import { DisplayPreferences } from './types';

const appName = import.meta.env.VITE_APP_NAME || 'KorkiOdUcznia.pl';

createInertiaApp({
    title: (title) => (title ? `${title} — ${appName}` : appName),
    resolve: (name) =>
        resolvePageComponent(
            `./Pages/${name}.tsx`,
            import.meta.glob('./Pages/**/*.tsx'),
        ) as Promise<never>,
    setup({ el, App, props }) {
        if (!el) return;
        const pageProps = props.initialPage.props as {
            auth?: { user?: unknown };
            preferences?: DisplayPreferences;
        };
        const initialPrefs = pageProps.auth?.user
            ? (pageProps.preferences ?? DEFAULT_PREFERENCES)
            : readStoredPreferences(pageProps.preferences ?? DEFAULT_PREFERENCES);
        applyDisplayPreferencesToDom(initialPrefs);

        createRoot(el).render(<App {...props} />);
    },
    progress: {
        color: '#2563EB',
        showSpinner: false,
    },
});
