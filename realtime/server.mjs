import express from 'express';
import { createServer } from 'node:http';
import { Server } from 'socket.io';
import { ExpressPeerServer } from 'peer';

const PORT = Number(process.env.REALTIME_PORT || 3001);
const HOST = process.env.REALTIME_HOST || '0.0.0.0';

const app = express();
const httpServer = createServer(app);

app.use((req, res, next) => {
    const origin = req.headers.origin || '*';
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') {
        res.sendStatus(204);
        return;
    }
    next();
});

const peerServer = ExpressPeerServer(httpServer, {
    path: '/',
    allow_discovery: true,
    proxied: false,
});

// Zapobiega nieobsłużonemu wyjątkowi PeerJS, gdy serwer HTTP zgłosi błąd gniazda (np. EADDRINUSE)
peerServer.on('error', (err) => {
    if (err?.code === 'EADDRINUSE') {
        return;
    }
    console.error('[KorkiOdUcznia PeerJS Error]', err);
});

app.use('/peerjs', peerServer);

// Przechowuje aktualny stan obecności i ostatnią migawkę tablicy w pamięci pokoju
const rooms = new Map();

function getRoom(token) {
    if (!rooms.has(token)) {
        rooms.set(token, {
            peers: {}, // role -> { peerId, name, cam, mic, socketId }
            boardLocked: null,
            latestBoard: null,
        });
    }
    return rooms.get(token);
}

app.get('/health', (_req, res) => {
    res.json({
        ok: true,
        service: 'korkioducznia-realtime',
        port: PORT,
        activeRooms: rooms.size,
    });
});

const io = new Server(httpServer, {
    cors: {
        origin: true,
        methods: ['GET', 'POST'],
        credentials: true,
    },
    maxHttpBufferSize: 8 * 1024 * 1024, // 8 MB dla obrazków w Excalidraw
});

io.on('connection', (socket) => {
    let joinedToken = null;
    let joinedRole = null;

    socket.on('join-room', ({ token, role, name, peerId, cam = false, mic = false }) => {
        if (!token || !role) return;

        joinedToken = token;
        joinedRole = role;

        const roomKey = `classroom:${token}`;
        socket.join(roomKey);

        const room = getRoom(token);
        room.peers[role] = {
            peerId,
            name,
            role,
            cam: Boolean(cam),
            mic: Boolean(mic),
            socketId: socket.id,
        };

        io.to(roomKey).emit('room-peers', room.peers);

        if (room.boardLocked !== null) {
            socket.emit('board-lock-changed', { locked: room.boardLocked });
        }
        if (room.latestBoard) {
            socket.emit('board-update', room.latestBoard);
        }
    });

    socket.on('media-state', ({ token, role, peerId, cam, mic }) => {
        if (!token || !role) return;
        const room = getRoom(token);
        if (room.peers[role]) {
            room.peers[role] = {
                ...room.peers[role],
                peerId: peerId || room.peers[role].peerId,
                cam: Boolean(cam),
                mic: Boolean(mic),
            };
        }
        io.to(`classroom:${token}`).emit('room-peers', room.peers);
    });

    socket.on('board-sync', ({ token, elements, files, senderId, version }) => {
        if (!token) return;
        const room = getRoom(token);
        const payload = { elements, files, senderId, version, ts: Date.now() };
        room.latestBoard = payload;
        socket.to(`classroom:${token}`).emit('board-update', payload);
    });

    socket.on('board-lock', ({ token, locked }) => {
        if (!token) return;
        const room = getRoom(token);
        room.boardLocked = Boolean(locked);
        io.to(`classroom:${token}`).emit('board-lock-changed', { locked: Boolean(locked) });
    });

    socket.on('tasks-sync', ({ token, preparedTasks }) => {
        if (!token) return;
        socket.to(`classroom:${token}`).emit('tasks-updated', { preparedTasks });
    });

    socket.on('timer-sync', ({ token, timerState, agenda }) => {
        if (!token) return;
        socket.to(`classroom:${token}`).emit('timer-updated', { timerState, agenda });
    });

    socket.on('notes-sync', ({ token, sharedNotes, homeworkNotes }) => {
        if (!token) return;
        socket.to(`classroom:${token}`).emit('notes-updated', { sharedNotes, homeworkNotes });
    });

    socket.on('chat-notify', ({ token }) => {
        if (!token) return;
        socket.to(`classroom:${token}`).emit('chat-updated');
    });

    socket.on('disconnect', () => {
        if (!joinedToken || !joinedRole) return;
        const room = rooms.get(joinedToken);
        if (!room) return;
        if (room.peers[joinedRole]?.socketId === socket.id) {
            delete room.peers[joinedRole];
            io.to(`classroom:${joinedToken}`).emit('room-peers', room.peers);
        }
        if (Object.keys(room.peers).length === 0) {
            rooms.delete(joinedToken);
        }
    });
});

httpServer.on('error', async (err) => {
    if (err?.code === 'EADDRINUSE') {
        try {
            const response = await fetch(`http://127.0.0.1:${PORT}/health`);
            const data = response.ok ? await response.json() : null;
            if (data?.service === 'korkioducznia-realtime') {
                console.log(`[KorkiOdUcznia Realtime] Serwer już działa na http://127.0.0.1:${PORT} — używam aktywnej instancji.`);
                process.exit(0);
            }
        } catch {
            // Port jest zajęty przez inny proces
        }
        console.error(`[KorkiOdUcznia Realtime] Port ${PORT} jest już zajęty przez inny proces.`);
        process.exit(1);
    }
    console.error('[KorkiOdUcznia Realtime] Błąd serwera:', err);
    process.exit(1);
});

httpServer.listen(PORT, HOST, () => {
    console.log(`[KorkiOdUcznia Realtime] Socket.IO + PeerJS Server listening on http://127.0.0.1:${PORT} (PeerJS path: /peerjs)`);
});
