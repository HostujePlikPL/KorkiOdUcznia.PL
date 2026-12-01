/**
 * Pobiera aktualny token CSRF z ciasteczka XSRF-TOKEN (aktualizowanego przez Laravel po logowaniu/nawigacji Inertia),
 * a awaryjnie z tagu <meta name="csrf-token">.
 */
export function getLiveCsrfHeaders(): Record<string, string> {
    if (typeof document !== 'undefined') {
        const match = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]+)/);
        if (match && match[1]) {
            try {
                return {
                    'X-XSRF-TOKEN': decodeURIComponent(match[1]),
                };
            } catch {
                // Ignoruj niepoprawne kodowanie i użyj meta tagu
            }
        }

        const metaToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content');
        if (metaToken) {
            return {
                'X-CSRF-TOKEN': metaToken,
            };
        }
    }

    return {};
}

/**
 * Wykonuje żądanie fetch z aktualnym tokenem CSRF i automatycznie ponawia raz przy błędzie 419 (odświeżając sesję CSRF).
 */
export async function csrfFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
    const buildHeaders = (): Headers => {
        const headers = new Headers(init.headers ?? {});
        if (!headers.has('Accept')) {
            headers.set('Accept', 'application/json');
        }
        const csrfHeaders = getLiveCsrfHeaders();
        Object.entries(csrfHeaders).forEach(([key, value]) => {
            headers.set(key, value);
        });
        return headers;
    };

    const response = await fetch(input, {
        ...init,
        credentials: 'same-origin',
        headers: buildHeaders(),
    });

    if (response.status === 419) {
        try {
            await fetch('/', {
                method: 'GET',
                credentials: 'same-origin',
                headers: { Accept: 'text/html' },
            });
        } catch {
            // Jeśli nie udało się odświeżyć cookie, ponowienie zwróci oryginalny status
        }

        return fetch(input, {
            ...init,
            credentials: 'same-origin',
            headers: buildHeaders(),
        });
    }

    return response;
}
