export function getSocketIoConfig(): { url: string; path: string } {
    const explicit = import.meta.env.VITE_REALTIME_URL as string | undefined;
    if (explicit) {
        return { url: explicit, path: '/socket.io' };
    }

    if (typeof window === 'undefined') {
        return { url: 'http://127.0.0.1:3001', path: '/socket.io' };
    }

    const loc = window.location;
    if (['8000', '8015', '5173'].includes(loc.port)) {
        return { url: `http://${loc.hostname}:3001`, path: '/socket.io' };
    }

    return { url: loc.origin, path: '/socket.io' };
}

export function getPeerJsConfig(): { host: string; port: number; path: string; secure: boolean } {
    const explicit = import.meta.env.VITE_REALTIME_URL as string | undefined;
    if (explicit) {
        const parsed = new URL(explicit);
        const secure = parsed.protocol === 'https:';
        return {
            host: parsed.hostname,
            port: parsed.port ? Number(parsed.port) : secure ? 443 : 80,
            path: '/peerjs',
            secure,
        };
    }

    if (typeof window === 'undefined') {
        return { host: '127.0.0.1', port: 3001, path: '/peerjs', secure: false };
    }

    const loc = window.location;
    if (['8000', '8015', '5173'].includes(loc.port)) {
        return {
            host: loc.hostname,
            port: 3001,
            path: '/peerjs',
            secure: false,
        };
    }

    const secure = loc.protocol === 'https:';

    return {
        host: loc.hostname,
        port: loc.port ? Number(loc.port) : secure ? 443 : 80,
        path: '/peerjs',
        secure,
    };
}
