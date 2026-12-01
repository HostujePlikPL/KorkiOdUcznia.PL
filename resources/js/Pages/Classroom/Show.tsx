import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    CaptureUpdateAction,
    Excalidraw,
    convertToExcalidrawElements,
    getSceneVersion,
    reconcileElements,
} from '@excalidraw/excalidraw';
import '@excalidraw/excalidraw/index.css';
import type { ExcalidrawImperativeAPI } from '@excalidraw/excalidraw/types';
import type { OrderedExcalidrawElement } from '@excalidraw/excalidraw/element/types';
import {
    ArrowLeft,
    BookOpen,
    CheckCircle2,
    Clock,
    Coffee,
    Eye,
    EyeOff,
    FileText,
    ListChecks,
    Lock,
    Maximize,
    MessageSquare,
    Minimize,
    Moon,
    PanelRightClose,
    PanelRightOpen,
    Pause,
    Play,
    Plus,
    RotateCcw,
    Save,
    Send,
    SlidersHorizontal,
    Sparkles,
    Sun,
    Trash2,
    Unlock,
    Wifi,
    WifiOff,
    X,
} from 'lucide-react';
import { FormEvent, PointerEvent as ReactPointerEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Socket, io } from 'socket.io-client';
import { csrfFetch } from '@/lib/csrf';
import { getSocketIoConfig } from '@/lib/realtime';
import { usePreferences } from '@/hooks/usePreferences';
import {
    PreparedTaskItem,
    TaskBankPanel,
    TaskSetItem,
} from '@/Components/classroom/TaskBankPanel';
import {
    SocketRoomPeer,
    VideoVoiceDock,
} from '@/Components/classroom/VideoVoiceDock';
import { Avatar } from '@/Components/ui/Avatar';
import { Badge } from '@/Components/ui/Badge';
import { Button } from '@/Components/ui/Button';
import { Modal } from '@/Components/ui/Modal';
import { ToastContainer } from '@/Components/ui/ToastContainer';
import { UserBadgePill } from '@/Components/ui/UserBadgePill';
import { UserBadgeItem } from '@/types';

type StudioTab = 'tasks' | 'plan' | 'chat' | 'notes';
type VideoPlacement = 'sidebar' | 'top-right' | 'bottom-right' | 'top-left' | 'bottom-left';
type VideoSize = 'sm' | 'md' | 'lg';
type VideoViewMode = 'other-focus' | 'both';

interface ClassroomLayoutPrefs {
    videoPlacement: VideoPlacement;
    videoSize: VideoSize;
    videoViewMode: VideoViewMode;
    showSelfPreview: boolean;
    mirrorSelf: boolean;
    focusBoardOnly: boolean;
    boardTheme: 'light' | 'dark';
    studioTheme: 'dark' | 'light';
}

const CLASSROOM_LAYOUT_STORAGE_KEY = 'korki_classroom_layout_v1';

function readClassroomLayoutPrefs(defaultDark: boolean): ClassroomLayoutPrefs {
    const fallback: ClassroomLayoutPrefs = {
        videoPlacement: 'sidebar',
        videoSize: 'md',
        videoViewMode: 'other-focus',
        showSelfPreview: true,
        mirrorSelf: true,
        focusBoardOnly: false,
        boardTheme: 'light',
        studioTheme: defaultDark ? 'dark' : 'dark',
    };

    if (typeof window === 'undefined') return fallback;
    try {
        const raw = window.localStorage.getItem(CLASSROOM_LAYOUT_STORAGE_KEY);
        if (!raw) return fallback;
        const parsed = JSON.parse(raw);
        return {
            videoPlacement: ['sidebar', 'top-right', 'bottom-right', 'top-left', 'bottom-left'].includes(parsed.videoPlacement)
                ? parsed.videoPlacement
                : fallback.videoPlacement,
            videoSize: ['sm', 'md', 'lg'].includes(parsed.videoSize) ? parsed.videoSize : fallback.videoSize,
            videoViewMode: ['other-focus', 'both'].includes(parsed.videoViewMode) ? parsed.videoViewMode : fallback.videoViewMode,
            showSelfPreview: typeof parsed.showSelfPreview === 'boolean' ? parsed.showSelfPreview : fallback.showSelfPreview,
            mirrorSelf: typeof parsed.mirrorSelf === 'boolean' ? parsed.mirrorSelf : fallback.mirrorSelf,
            focusBoardOnly: typeof parsed.focusBoardOnly === 'boolean' ? parsed.focusBoardOnly : fallback.focusBoardOnly,
            boardTheme: parsed.boardTheme === 'dark' ? 'dark' : 'light',
            studioTheme: parsed.studioTheme === 'light' ? 'light' : 'dark',
        };
    } catch {
        return fallback;
    }
}

interface AgendaItem {
    id: string;
    title: string;
    duration_minutes: number;
    status: 'pending' | 'active' | 'done';
}

interface ChecklistItem {
    id: string;
    text: string;
    done: boolean;
}

interface TimerState {
    status: 'idle' | 'running' | 'paused';
    accumulated_seconds: number;
    started_timestamp_ms: number | null;
    extended_minutes: number;
    current_phase: string;
    break_until_ms: number | null;
}

function parseInitialBoard(raw: string): {
    elements: OrderedExcalidrawElement[];
    files: Record<string, unknown>;
} {
    try {
        const parsed = JSON.parse(raw || '{}');
        if (parsed && parsed.format === 'excalidraw' && Array.isArray(parsed.elements)) {
            return {
                elements: parsed.elements,
                files: parsed.files && typeof parsed.files === 'object' ? parsed.files : {},
            };
        }
    } catch {
        // Ignoruj nie-excalidraw dane ze starszej wersji tablicy
    }
    return { elements: [], files: {} };
}

export default function ClassroomShow({
    booking,
    session,
    taskSets: initialTaskSets,
    conversationId,
    chatMessages: initialChatMessages,
}: {
    booking: {
        id: number;
        booking_code: string;
        subject_id: number;
        subject_name: string;
        subject_color?: string;
        topic: string | null;
        student_notes?: string | null;
        duration_minutes: number;
        scheduled_start_at: string;
        status: string;
        classroom_token: string;
        student_name: string;
        student_avatar: string | null;
        student_badges: UserBadgeItem[];
        tutor_name: string;
        tutor_avatar: string | null;
        tutor_badges: UserBadgeItem[];
        is_tutor: boolean;
    };
    session: {
        shared_notes: string;
        homework_notes: string;
        whiteboard_data: string;
        board_locked: boolean;
        board_version: number;
        agenda_items: AgendaItem[];
        timer_state: TimerState;
        lesson_checklist: ChecklistItem[];
        prepared_tasks: PreparedTaskItem[];
        webrtc_provider: string;
        recording_enabled: boolean;
        started_at_iso: string | null;
        ended_at_iso: string | null;
    };
    taskSets: TaskSetItem[];
    conversationId: number;
    chatMessages: {
        id: number;
        sender_name: string;
        body: string | null;
        time: string;
        is_mine: boolean;
    }[];
}) {
    const myRole: 'tutor' | 'student' = booking.is_tutor ? 'tutor' : 'student';
    const myName = booking.is_tutor ? booking.tutor_name : booking.student_name;
    const otherName = booking.is_tutor ? booking.student_name : booking.tutor_name;

    const clientIdRef = useRef<string>(`${myRole}-${Math.random().toString(36).slice(2, 10)}`);
    const socketRef = useRef<Socket | null>(null);
    const excalidrawApiRef = useRef<ExcalidrawImperativeAPI | null>(null);

    const initialBoard = useMemo(() => parseInitialBoard(session.whiteboard_data), [session.whiteboard_data]);
    const lastBroadcastVersionRef = useRef<number>(getSceneVersion(initialBoard.elements));
    const isApplyingRemoteRef = useRef<boolean>(false);
    const boardEmitThrottleRef = useRef<number>(0);
    const dbSaveDebounceRef = useRef<number | null>(null);
    const boardVersionRef = useRef<number>(session.board_version || 1);

    const { isDark } = usePreferences();
    const classroomRootRef = useRef<HTMLDivElement | null>(null);
    const workspaceRef = useRef<HTMLDivElement | null>(null);
    const floatingVideoRef = useRef<HTMLDivElement | null>(null);

    const [layoutPrefs, setLayoutPrefs] = useState<ClassroomLayoutPrefs>(() => readClassroomLayoutPrefs(isDark));
    const [customizeOpen, setCustomizeOpen] = useState(false);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [isVideoSpotlight, setIsVideoSpotlight] = useState(false);
    const [floatingPos, setFloatingPos] = useState<{ x: number; y: number } | null>(null);

    const updateLayoutPrefs = useCallback((patch: Partial<ClassroomLayoutPrefs>) => {
        setLayoutPrefs((prev) => {
            const next = { ...prev, ...patch };
            try {
                window.localStorage.setItem(CLASSROOM_LAYOUT_STORAGE_KEY, JSON.stringify(next));
            } catch {
                // Ignoruj ograniczenia localStorage
            }
            return next;
        });
    }, []);

    useEffect(() => {
        const onFsChange = () => {
            setIsFullscreen(Boolean(document.fullscreenElement));
        };
        document.addEventListener('fullscreenchange', onFsChange);
        return () => document.removeEventListener('fullscreenchange', onFsChange);
    }, []);

    const toggleBrowserFullscreen = useCallback(async () => {
        try {
            if (!document.fullscreenElement) {
                const target = classroomRootRef.current ?? document.documentElement;
                await target.requestFullscreen();
            } else {
                await document.exitFullscreen();
            }
        } catch {
            // Przeglądarka zablokowała tryb pełnoekranowy
        }
    }, []);

    const handleFloatingDragStart = useCallback((e: ReactPointerEvent<HTMLDivElement>) => {
        const box = floatingVideoRef.current;
        const container = workspaceRef.current;
        if (!box || !container) return;

        e.preventDefault();
        const boxRect = box.getBoundingClientRect();
        const containerRect = container.getBoundingClientRect();
        const offsetX = e.clientX - boxRect.left;
        const offsetY = e.clientY - boxRect.top;

        const onMove = (moveEvent: PointerEvent) => {
            const maxX = Math.max(8, containerRect.width - boxRect.width - 8);
            const maxY = Math.max(8, containerRect.height - boxRect.height - 8);
            const nextX = Math.min(maxX, Math.max(8, moveEvent.clientX - containerRect.left - offsetX));
            const nextY = Math.min(maxY, Math.max(8, moveEvent.clientY - containerRect.top - offsetY));
            setFloatingPos({ x: nextX, y: nextY });
        };

        const onUp = () => {
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', onUp);
        };

        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
    }, []);

    const [activeTab, setActiveTab] = useState<StudioTab>('tasks');
    const [completeModalOpen, setCompleteModalOpen] = useState(false);

    const [realtimeConnected, setRealtimeConnected] = useState(false);
    const [roomPeers, setRoomPeers] = useState<Record<string, SocketRoomPeer>>({});
    const peerInfoRef = useRef<{ peerId: string; cam: boolean; mic: boolean } | null>(null);

    const [bookingStatus, setBookingStatus] = useState(booking.status);
    const [boardLocked, setBoardLocked] = useState<boolean>(Boolean(session.board_locked));
    const [timerState, setTimerState] = useState<TimerState>(session.timer_state);
    const [agenda, setAgenda] = useState<AgendaItem[]>(session.agenda_items ?? []);
    const [checklist, setChecklist] = useState<ChecklistItem[]>(session.lesson_checklist ?? []);
    const [preparedTasks, setPreparedTasks] = useState<PreparedTaskItem[]>(session.prepared_tasks ?? []);
    const [taskSets, setTaskSets] = useState<TaskSetItem[]>(initialTaskSets ?? []);
    const [chatMessages, setChatMessages] = useState(initialChatMessages);
    const [sharedNotes, setSharedNotes] = useState(session.shared_notes);
    const [homeworkNotes, setHomeworkNotes] = useState(session.homework_notes);

    const [nowMs, setNowMs] = useState<number>(() => Date.now());
    const [savingState, setSavingState] = useState(false);
    const [syncIndicator, setSyncIndicator] = useState<'synced' | 'syncing' | 'locked' | 'error'>('synced');
    const [syncErrorDetail, setSyncErrorDetail] = useState<string | null>(null);
    const syncInFlightRef = useRef<boolean>(false);

    const notesFocusedRef = useRef<boolean>(false);
    const homeworkFocusedRef = useRef<boolean>(false);

    const canWriteBoard = booking.is_tutor || !boardLocked;
    const canWriteBoardRef = useRef<boolean>(canWriteBoard);
    useEffect(() => {
        canWriteBoardRef.current = canWriteBoard;
    }, [canWriteBoard]);

    useEffect(() => {
        const interval = setInterval(() => setNowMs(Date.now()), 1000);
        return () => clearInterval(interval);
    }, []);

    const elapsedSeconds = useMemo(() => {
        const base = timerState.accumulated_seconds || 0;
        if (timerState.status === 'running' && timerState.started_timestamp_ms) {
            return base + Math.max(0, Math.floor((nowMs - timerState.started_timestamp_ms) / 1000));
        }
        return base;
    }, [timerState, nowMs]);

    const totalPlannedMinutes = booking.duration_minutes + (timerState.extended_minutes || 0);
    const totalPlannedSeconds = totalPlannedMinutes * 60;
    const remainingSeconds = totalPlannedSeconds - elapsedSeconds;
    const progressPercent = Math.min(100, Math.round((elapsedSeconds / Math.max(1, totalPlannedSeconds)) * 100));
    const isNearEnd = remainingSeconds > 0 && remainingSeconds <= 300;
    const isOvertime = remainingSeconds < 0;

    const breakSecondsLeft = useMemo(() => {
        if (!timerState.break_until_ms) return 0;
        return Math.max(0, Math.ceil((timerState.break_until_ms - nowMs) / 1000));
    }, [timerState.break_until_ms, nowMs]);

    const formatClock = (sec: number) => {
        const abs = Math.abs(sec);
        const m = String(Math.floor(abs / 60)).padStart(2, '0');
        const s = String(abs % 60).padStart(2, '0');
        return `${sec < 0 ? '+' : ''}${m}:${s}`;
    };

    const serializeCurrentBoard = useCallback(() => {
        const api = excalidrawApiRef.current;
        if (!api) return undefined;
        return JSON.stringify({
            format: 'excalidraw',
            elements: api.getSceneElementsIncludingDeleted(),
            files: api.getFiles(),
        });
    }, []);

    // Zapis trwałego stanu do MySQL
    const pushStateToServer = useCallback(
        async (overrides?: {
            whiteboardJson?: string;
            includeBoard?: boolean;
            boardLocked?: boolean;
            timer?: TimerState;
            agendaItems?: AgendaItem[];
            checklistItems?: ChecklistItem[];
            tasks?: PreparedTaskItem[];
            notes?: string;
            homework?: string;
        }) => {
            setSyncIndicator('syncing');
            setSyncErrorDetail(null);
            setSavingState(true);
            try {
                const payload: Record<string, unknown> = {
                    lesson_checklist: (overrides?.checklistItems ?? checklist).map((item) => ({
                        id: String(item.id),
                        text: String(item.text).slice(0, 180),
                        done: Boolean(item.done),
                    })),
                };

                const shouldSendBoard = overrides?.whiteboardJson !== undefined || overrides?.includeBoard === true;
                if (shouldSendBoard) {
                    const boardStr = overrides?.whiteboardJson ?? serializeCurrentBoard();
                    if ((canWriteBoardRef.current || overrides?.whiteboardJson !== undefined) && boardStr !== undefined) {
                        payload.whiteboard_data = boardStr;
                    }
                }
                if (canWriteBoardRef.current || overrides?.notes !== undefined) {
                    payload.shared_notes = overrides?.notes ?? sharedNotes;
                }
                if (canWriteBoardRef.current || overrides?.homework !== undefined) {
                    payload.homework_notes = overrides?.homework ?? homeworkNotes;
                }

                if (booking.is_tutor) {
                    const nextTimer = overrides?.timer ?? timerState;
                    payload.board_locked = overrides?.boardLocked ?? boardLocked;
                    payload.agenda_items = (overrides?.agendaItems ?? agenda).map((item) => ({
                        id: String(item.id),
                        title: String(item.title).slice(0, 120),
                        duration_minutes: Math.min(180, Math.max(1, Math.round(Number(item.duration_minutes) || 10))),
                        status: item.status,
                    }));
                    payload.timer_state = {
                        status: nextTimer.status,
                        accumulated_seconds: Math.min(86400, Math.max(0, Math.round(Number(nextTimer.accumulated_seconds) || 0))),
                        started_timestamp_ms: nextTimer.started_timestamp_ms != null ? Math.max(0, Math.round(Number(nextTimer.started_timestamp_ms))) : null,
                        extended_minutes: Math.min(120, Math.max(0, Math.round(Number(nextTimer.extended_minutes) || 0))),
                        current_phase: nextTimer.current_phase ? String(nextTimer.current_phase).slice(0, 120) : null,
                        break_until_ms: nextTimer.break_until_ms != null ? Math.max(0, Math.round(Number(nextTimer.break_until_ms))) : null,
                    };
                    payload.prepared_tasks = (overrides?.tasks ?? preparedTasks).map((item) => ({
                        ...item,
                        title: String(item.title || 'Zadanie').slice(0, 180),
                        content: String(item.content ?? '').slice(0, 8000),
                    }));
                }

                const res = await csrfFetch(route('classroom.save', booking.classroom_token, false), {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Accept: 'application/json',
                    },
                    body: JSON.stringify(payload),
                });

                if (res.status === 423) {
                    setBoardLocked(true);
                    setSyncIndicator('locked');
                    setSyncErrorDetail(null);
                    return;
                }

                if (res.ok) {
                    const data = await res.json();
                    if (typeof data.board_version === 'number') {
                        boardVersionRef.current = data.board_version;
                    }
                    setSyncIndicator('synced');
                    setSyncErrorDetail(null);
                } else {
                    const errBody = await res.json().catch(() => null);
                    setSyncIndicator('error');
                    setSyncErrorDetail(errBody?.message ? `${res.status}: ${errBody.message}` : `HTTP ${res.status}`);
                }
            } catch (err) {
                setSyncIndicator('error');
                setSyncErrorDetail(err instanceof Error ? err.message : 'Brak połączenia z serwerem');
            } finally {
                setSavingState(false);
            }
        },
        [
            agenda,
            boardLocked,
            booking.classroom_token,
            booking.is_tutor,
            checklist,
            homeworkNotes,
            preparedTasks,
            serializeCurrentBoard,
            sharedNotes,
            timerState,
        ]
    );

    const applyRemoteBoard = useCallback(
        (remoteElements: OrderedExcalidrawElement[], remoteFiles?: Record<string, unknown>) => {
            const api = excalidrawApiRef.current;
            if (!api || !Array.isArray(remoteElements)) return;

            isApplyingRemoteRef.current = true;
            try {
                if (remoteFiles && Object.keys(remoteFiles).length > 0) {
                    api.addFiles(Object.values(remoteFiles) as never[]);
                }
                const reconciled = reconcileElements(
                    api.getSceneElementsIncludingDeleted(),
                    remoteElements as never[],
                    api.getAppState()
                );
                lastBroadcastVersionRef.current = getSceneVersion(reconciled);
                api.updateScene({
                    elements: reconciled,
                    captureUpdate: CaptureUpdateAction.NEVER,
                });
            } finally {
                window.setTimeout(() => {
                    isApplyingRemoteRef.current = false;
                }, 0);
            }
        },
        []
    );

    const refreshChatAndDbFallback = useCallback(async () => {
        if (syncInFlightRef.current) return;
        syncInFlightRef.current = true;
        try {
            const url = `${route('classroom.sync', booking.classroom_token, false)}?since_board_version=${boardVersionRef.current}`;
            const res = await fetch(url, {
                headers: { Accept: 'application/json' },
                credentials: 'same-origin',
            });
            if (!res.ok) return;
            const data = await res.json();

            if (data.booking_status) setBookingStatus(data.booking_status);
            if (typeof data.board_locked === 'boolean') setBoardLocked(data.board_locked);
            if (Array.isArray(data.chat_messages)) setChatMessages(data.chat_messages);
            if (Array.isArray(data.lesson_checklist)) setChecklist(data.lesson_checklist);
            if (!booking.is_tutor) {
                if (data.timer_state) setTimerState(data.timer_state);
                if (Array.isArray(data.agenda_items)) setAgenda(data.agenda_items);
                if (Array.isArray(data.prepared_tasks)) setPreparedTasks(data.prepared_tasks);
            }
            if (!notesFocusedRef.current && typeof data.shared_notes === 'string') {
                setSharedNotes(data.shared_notes);
            }
            if (!homeworkFocusedRef.current && typeof data.homework_notes === 'string') {
                setHomeworkNotes(data.homework_notes);
            }
            if (typeof data.whiteboard_data === 'string' && typeof data.board_version === 'number' && data.board_version !== boardVersionRef.current) {
                const parsed = parseInitialBoard(data.whiteboard_data);
                if (parsed.elements.length > 0) {
                    applyRemoteBoard(parsed.elements, parsed.files);
                }
                boardVersionRef.current = data.board_version;
            }
        } catch {
            // Ignoruj chwilowe rozłączenie
        } finally {
            syncInFlightRef.current = false;
        }
    }, [applyRemoteBoard, booking.classroom_token, booking.is_tutor]);

    // Oficjalny klient Socket.IO podłączony do serwera realtime (/socket.io)
    useEffect(() => {
        const socketCfg = getSocketIoConfig();
        const socket = io(socketCfg.url, {
            path: socketCfg.path,
            transports: ['websocket', 'polling'],
            reconnectionAttempts: Infinity,
            reconnectionDelay: 1200,
        });

        socketRef.current = socket;

        socket.on('connect', () => {
            setRealtimeConnected(true);
            socket.emit('join-room', {
                token: booking.classroom_token,
                role: myRole,
                name: myName,
                peerId: peerInfoRef.current?.peerId ?? '',
                cam: peerInfoRef.current?.cam ?? false,
                mic: peerInfoRef.current?.mic ?? false,
            });
        });

        socket.on('disconnect', () => {
            setRealtimeConnected(false);
        });

        socket.on('connect_error', () => {
            setRealtimeConnected(false);
        });

        socket.on('room-peers', (peers: Record<string, SocketRoomPeer>) => {
            setRoomPeers(peers ?? {});
        });

        socket.on('board-update', (payload: { elements: OrderedExcalidrawElement[]; files?: Record<string, unknown>; senderId?: string }) => {
            if (!payload || payload.senderId === clientIdRef.current) return;
            applyRemoteBoard(payload.elements, payload.files);
        });

        socket.on('board-lock-changed', ({ locked }: { locked: boolean }) => {
            setBoardLocked(Boolean(locked));
        });

        socket.on('tasks-updated', ({ preparedTasks: nextTasks }: { preparedTasks: PreparedTaskItem[] }) => {
            if (!booking.is_tutor && Array.isArray(nextTasks)) {
                setPreparedTasks(nextTasks);
            }
        });

        socket.on('timer-updated', ({ timerState: nextTimer, agenda: nextAgenda }: { timerState?: TimerState; agenda?: AgendaItem[] }) => {
            if (!booking.is_tutor) {
                if (nextTimer) setTimerState(nextTimer);
                if (Array.isArray(nextAgenda)) setAgenda(nextAgenda);
            }
        });

        socket.on('notes-updated', ({ sharedNotes: nextNotes, homeworkNotes: nextHw }: { sharedNotes?: string; homeworkNotes?: string }) => {
            if (!notesFocusedRef.current && typeof nextNotes === 'string') setSharedNotes(nextNotes);
            if (!homeworkFocusedRef.current && typeof nextHw === 'string') setHomeworkNotes(nextHw);
        });

        socket.on('chat-updated', () => {
            refreshChatAndDbFallback();
        });

        return () => {
            socket.disconnect();
            socketRef.current = null;
        };
    }, [applyRemoteBoard, booking.classroom_token, booking.is_tutor, myName, myRole, refreshChatAndDbFallback]);

    // Okresowe odświeżanie czatu i backupu MySQL (co 15s przy aktywnym Socket.IO, co 5s jako fallback offline)
    useEffect(() => {
        const timer = window.setInterval(() => {
            if (!document.hidden) {
                refreshChatAndDbFallback();
            }
        }, realtimeConnected ? 15000 : 5000);
        return () => window.clearInterval(timer);
    }, [realtimeConnected, refreshChatAndDbFallback]);

    const handlePeerReady = useCallback(
        (peerId: string, cam: boolean, mic: boolean) => {
            peerInfoRef.current = { peerId, cam, mic };
            socketRef.current?.emit('join-room', {
                token: booking.classroom_token,
                role: myRole,
                name: myName,
                peerId,
                cam,
                mic,
            });
        },
        [booking.classroom_token, myName, myRole]
    );

    const handleMediaStateChange = useCallback(
        (peerId: string, cam: boolean, mic: boolean) => {
            peerInfoRef.current = { peerId, cam, mic };
            socketRef.current?.emit('media-state', {
                token: booking.classroom_token,
                role: myRole,
                peerId,
                cam,
                mic,
            });
        },
        [booking.classroom_token, myRole]
    );

    // Natychmiastowe nadawanie zmian z Excalidraw przez Socket.IO + zapis z debouncem do MySQL
    const handleExcalidrawChange = useCallback(
        (els: readonly OrderedExcalidrawElement[], _appState: unknown, files: Record<string, unknown>) => {
            if (isApplyingRemoteRef.current || !canWriteBoardRef.current) return;

            const version = getSceneVersion(els);
            if (version === lastBroadcastVersionRef.current) return;

            const now = Date.now();
            if (now - boardEmitThrottleRef.current < 45) return;

            boardEmitThrottleRef.current = now;
            lastBroadcastVersionRef.current = version;

            socketRef.current?.emit('board-sync', {
                token: booking.classroom_token,
                elements: els,
                files,
                senderId: clientIdRef.current,
                version,
            });

            if (dbSaveDebounceRef.current !== null) {
                window.clearTimeout(dbSaveDebounceRef.current);
            }
            dbSaveDebounceRef.current = window.setTimeout(() => {
                pushStateToServer({
                    whiteboardJson: JSON.stringify({
                        format: 'excalidraw',
                        elements: els,
                        files,
                    }),
                });
            }, 900);
        },
        [booking.classroom_token, pushStateToServer]
    );

    async function uploadClassroomImage(file: File): Promise<string | null> {
        const fd = new FormData();
        fd.append('image', file);
        try {
            const res = await csrfFetch(route('classroom.upload-image', booking.classroom_token, false), {
                method: 'POST',
                headers: {
                    Accept: 'application/json',
                },
                body: fd,
            });
            if (!res.ok) return null;
            const json = await res.json();
            return json.url ?? null;
        } catch {
            return null;
        }
    }

    // Wrzucenie gotowego lub naszykowanego zadania wprost na tablicę Excalidraw
    function sendTaskToBoard(task: PreparedTaskItem) {
        const api = excalidrawApiRef.current;
        if (!api || !booking.is_tutor) return;

        const currentEls = api.getSceneElementsIncludingDeleted();
        const existingTasks = currentEls.filter((el) => !el.isDeleted && el.type === 'rectangle').length;
        const yPos = 60 + (existingTasks % 4) * 210;

        const wrappedContent = `${task.title}\n\n${task.content}`.slice(0, 480);
        const newElements = convertToExcalidrawElements([
            {
                type: 'rectangle',
                x: 80,
                y: yPos,
                width: 520,
                height: 170,
                backgroundColor: '#DBEAFE',
                strokeColor: '#2563EB',
                fillStyle: 'solid',
                roundness: { type: 3 },
                label: {
                    text: wrappedContent,
                    fontSize: 16,
                    strokeColor: '#0F172A',
                },
            },
        ]);

        const merged = [...currentEls, ...newElements];
        lastBroadcastVersionRef.current = getSceneVersion(merged);
        api.updateScene({ elements: merged });
        api.scrollToContent(newElements, { fitToContent: false, animate: true });

        const files = api.getFiles();
        socketRef.current?.emit('board-sync', {
            token: booking.classroom_token,
            elements: merged,
            files,
            senderId: clientIdRef.current,
            version: lastBroadcastVersionRef.current,
        });
        pushStateToServer({
            whiteboardJson: JSON.stringify({
                format: 'excalidraw',
                elements: merged,
                files,
            }),
        });
    }

    function toggleBoardLock() {
        if (!booking.is_tutor) return;
        const nextLocked = !boardLocked;
        setBoardLocked(nextLocked);
        socketRef.current?.emit('board-lock', { token: booking.classroom_token, locked: nextLocked });
        pushStateToServer({ boardLocked: nextLocked });
    }

    // Akcje czasu korepetytora
    function broadcastTimer(nextTimer: TimerState, nextAgenda: AgendaItem[] = agenda) {
        socketRef.current?.emit('timer-sync', {
            token: booking.classroom_token,
            timerState: nextTimer,
            agenda: nextAgenda,
        });
    }

    function startOrResumeTimer() {
        if (!booking.is_tutor) return;
        const next: TimerState = {
            ...timerState,
            status: 'running',
            started_timestamp_ms: Date.now(),
            break_until_ms: null,
        };
        setTimerState(next);
        broadcastTimer(next);
        pushStateToServer({ timer: next });
    }

    function pauseTimer() {
        if (!booking.is_tutor) return;
        const next: TimerState = {
            ...timerState,
            status: 'paused',
            accumulated_seconds: elapsedSeconds,
            started_timestamp_ms: null,
        };
        setTimerState(next);
        broadcastTimer(next);
        pushStateToServer({ timer: next });
    }

    function resetTimer() {
        if (!booking.is_tutor) return;
        const next: TimerState = {
            ...timerState,
            status: 'idle',
            accumulated_seconds: 0,
            started_timestamp_ms: null,
            extended_minutes: 0,
            break_until_ms: null,
        };
        setTimerState(next);
        broadcastTimer(next);
        pushStateToServer({ timer: next });
    }

    function extendLesson(minutes: number) {
        if (!booking.is_tutor) return;
        const next: TimerState = {
            ...timerState,
            extended_minutes: (timerState.extended_minutes || 0) + minutes,
        };
        setTimerState(next);
        broadcastTimer(next);
        pushStateToServer({ timer: next });
    }

    function startShortBreak(minutes = 5) {
        if (!booking.is_tutor) return;
        const next: TimerState = {
            ...timerState,
            status: 'paused',
            accumulated_seconds: elapsedSeconds,
            started_timestamp_ms: null,
            break_until_ms: Date.now() + minutes * 60 * 1000,
        };
        setTimerState(next);
        broadcastTimer(next);
        pushStateToServer({ timer: next });
    }

    function cancelBreak() {
        if (!booking.is_tutor) return;
        const next: TimerState = { ...timerState, break_until_ms: null };
        setTimerState(next);
        broadcastTimer(next);
        pushStateToServer({ timer: next });
    }

    // Agenda i checklista
    const [newPhaseTitle, setNewPhaseTitle] = useState('');
    const [newPhaseMinutes, setNewPhaseMinutes] = useState(10);

    function setAgendaStatus(id: string, nextStatus: AgendaItem['status']) {
        if (!booking.is_tutor) return;
        const updated = agenda.map((item) => {
            if (item.id === id) return { ...item, status: nextStatus };
            if (nextStatus === 'active' && item.status === 'active') return { ...item, status: 'done' as const };
            return item;
        });
        const activePhase = updated.find((i) => i.status === 'active')?.title ?? timerState.current_phase;
        const nextTimer = { ...timerState, current_phase: activePhase };
        setAgenda(updated);
        setTimerState(nextTimer);
        broadcastTimer(nextTimer, updated);
        pushStateToServer({ agendaItems: updated, timer: nextTimer });
    }

    function addAgendaPhase(e: FormEvent) {
        e.preventDefault();
        if (!booking.is_tutor || !newPhaseTitle.trim()) return;
        const updated: AgendaItem[] = [
            ...agenda,
            {
                id: `a-${Date.now()}`,
                title: newPhaseTitle.trim(),
                duration_minutes: Math.max(1, Number(newPhaseMinutes) || 10),
                status: 'pending',
            },
        ];
        setAgenda(updated);
        setNewPhaseTitle('');
        broadcastTimer(timerState, updated);
        pushStateToServer({ agendaItems: updated });
    }

    function removeAgendaPhase(id: string) {
        if (!booking.is_tutor) return;
        const updated = agenda.filter((i) => i.id !== id);
        setAgenda(updated);
        broadcastTimer(timerState, updated);
        pushStateToServer({ agendaItems: updated });
    }

    const [newGoalText, setNewGoalText] = useState('');
    function toggleGoal(id: string) {
        const updated = checklist.map((c) => (c.id === id ? { ...c, done: !c.done } : c));
        setChecklist(updated);
        pushStateToServer({ checklistItems: updated });
    }

    function addGoal(e: FormEvent) {
        e.preventDefault();
        if (!newGoalText.trim()) return;
        const updated = [...checklist, { id: `c-${Date.now()}`, text: newGoalText.trim(), done: false }];
        setChecklist(updated);
        setNewGoalText('');
        pushStateToServer({ checklistItems: updated });
    }

    function appendNoteTemplate(snippet: string) {
        if (!canWriteBoard) return;
        const next = sharedNotes ? `${sharedNotes}\n\n${snippet}` : snippet;
        setSharedNotes(next);
        setActiveTab('notes');
        socketRef.current?.emit('notes-sync', { token: booking.classroom_token, sharedNotes: next, homeworkNotes });
        pushStateToServer({ notes: next });
    }

    // Czat lekcji
    const chatForm = useForm({ body: '' });
    function sendChat(e: FormEvent) {
        e.preventDefault();
        if (!chatForm.data.body.trim()) return;
        chatForm.post(route('messages.store', conversationId, false), {
            preserveScroll: true,
            onSuccess: () => {
                chatForm.reset();
                socketRef.current?.emit('chat-notify', { token: booking.classroom_token });
                refreshChatAndDbFallback();
            },
        });
    }

    const isStudioLight = layoutPrefs.studioTheme === 'light';
    const effectivePlacement: VideoPlacement =
        layoutPrefs.focusBoardOnly && layoutPrefs.videoPlacement === 'sidebar'
            ? 'top-right'
            : layoutPrefs.videoPlacement;

    const floatingWidthClass =
        layoutPrefs.videoSize === 'sm'
            ? 'w-[255px]'
            : layoutPrefs.videoSize === 'lg'
              ? 'w-[390px] sm:w-[420px]'
              : 'w-[320px]';

    const cornerPositionClass =
        effectivePlacement === 'top-left'
            ? 'lg:top-6 lg:left-6'
            : effectivePlacement === 'bottom-left'
              ? 'lg:bottom-16 lg:left-6'
              : effectivePlacement === 'bottom-right'
                ? layoutPrefs.focusBoardOnly
                    ? 'lg:bottom-16 lg:right-6'
                    : 'lg:bottom-16 lg:right-[calc(33.333%+1.75rem)]'
                : layoutPrefs.focusBoardOnly
                  ? 'lg:top-6 lg:right-6'
                  : 'lg:top-6 lg:right-[calc(33.333%+1.75rem)]';

    const surfacePanelClass = isStudioLight
        ? 'bg-white border border-slate-200 text-slate-900 shadow-sm'
        : 'bg-slate-900 border border-slate-800 text-white';

    const subSurfaceClass = isStudioLight ? 'bg-slate-50 border border-slate-200' : 'bg-slate-950/70 border border-slate-800';
    const inputFieldClass = isStudioLight
        ? 'rounded-xl bg-white border border-slate-200 px-2.5 py-1.5 text-xs text-slate-900 placeholder:text-slate-400'
        : 'rounded-xl bg-slate-950 border border-slate-800 px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500';

    return (
        <div
            ref={classroomRootRef}
            className={`min-h-screen flex flex-col transition-colors ${
                isStudioLight ? 'bg-[#F1F5F9] text-slate-900' : 'bg-[#090E1A] text-white'
            }`}
        >
            <Head title={`Klasa: ${booking.subject_name} (${booking.booking_code})`} />

            {/* Górny pasek studia lekcyjnego */}
            <header
                className={`border-b backdrop-blur-md sticky top-0 z-30 ${
                    isStudioLight ? 'border-slate-200 bg-white/95' : 'border-slate-800 bg-slate-900/95'
                }`}
            >
                <div className="px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                        <Link
                            href={booking.is_tutor ? route('tutor.bookings') : route('student.lessons')}
                            className={`p-2 rounded-xl transition-colors ${
                                isStudioLight
                                    ? 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                                    : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                            }`}
                            title="Wyjdź z klasy"
                        >
                            <ArrowLeft className="h-4 w-4" />
                        </Link>
                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                                <Badge variant="primary">{booking.subject_name}</Badge>
                                <span className={`text-[11px] font-mono ${isStudioLight ? 'text-slate-500' : 'text-slate-400'}`}>
                                    {booking.booking_code}
                                </span>
                                <span
                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                        realtimeConnected
                                            ? isStudioLight
                                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                                : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                            : isStudioLight
                                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                              : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                                    }`}
                                >
                                    {realtimeConnected ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
                                    {realtimeConnected ? 'Na żywo' : 'Łączenie...'}
                                </span>
                            </div>
                            <p className="text-sm font-bold truncate mt-0.5">{booking.topic || 'Lekcja indywidualna'}</p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <div
                            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-mono font-bold ${
                                isOvertime
                                    ? 'bg-rose-500/15 border-rose-500/40 text-rose-500'
                                    : isNearEnd
                                      ? 'bg-amber-500/15 border-amber-500/40 text-amber-500 animate-pulse'
                                      : timerState.status === 'running'
                                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-500'
                                        : isStudioLight
                                          ? 'bg-blue-50 border-blue-200 text-blue-700'
                                          : 'bg-blue-600/20 border-blue-500/30 text-blue-200'
                            }`}
                        >
                            <Clock className="h-3.5 w-3.5" />
                            <span>
                                {isOvertime
                                    ? `Ponad czas ${formatClock(remainingSeconds)}`
                                    : `Pozostało ${formatClock(remainingSeconds)}`}
                            </span>
                            <span className={`font-normal hidden sm:inline ${isStudioLight ? 'text-slate-500' : 'text-slate-400'}`}>
                                ({formatClock(elapsedSeconds)} / {totalPlannedMinutes}m)
                            </span>
                        </div>

                        {booking.is_tutor && (
                            <div className="flex items-center gap-1.5">
                                {timerState.status === 'running' ? (
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        className={!isStudioLight ? 'bg-slate-800 border-slate-700 text-amber-300 hover:bg-slate-700' : ''}
                                        onClick={pauseTimer}
                                        icon={<Pause className="h-3.5 w-3.5" />}
                                    >
                                        Pauza
                                    </Button>
                                ) : (
                                    <Button size="sm" variant="success" onClick={startOrResumeTimer} icon={<Play className="h-3.5 w-3.5" />}>
                                        {elapsedSeconds > 0 ? 'Wznów' : 'Start'}
                                    </Button>
                                )}
                                <Button
                                    size="sm"
                                    variant={boardLocked ? 'danger' : 'outline'}
                                    className={!boardLocked && !isStudioLight ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700' : ''}
                                    onClick={toggleBoardLock}
                                    icon={boardLocked ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
                                >
                                    <span className="hidden md:inline">{boardLocked ? 'Uczeń zablokowany' : 'Blokuj pisanie'}</span>
                                </Button>
                                {bookingStatus === 'confirmed' && (
                                    <Button
                                        size="sm"
                                        variant="secondary"
                                        onClick={() => setCompleteModalOpen(true)}
                                        icon={<CheckCircle2 className="h-3.5 w-3.5" />}
                                    >
                                        Zakończ
                                    </Button>
                                )}
                            </div>
                        )}

                        <Button
                            size="sm"
                            variant="outline"
                            className={!isStudioLight ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700' : ''}
                            onClick={() => updateLayoutPrefs({ focusBoardOnly: !layoutPrefs.focusBoardOnly })}
                            icon={layoutPrefs.focusBoardOnly ? <PanelRightOpen className="h-3.5 w-3.5" /> : <PanelRightClose className="h-3.5 w-3.5" />}
                            title={layoutPrefs.focusBoardOnly ? 'Pokaż panel narzędzi' : 'Rozwiń samą tablicę na całą szerokość'}
                        >
                            <span className="hidden xl:inline">{layoutPrefs.focusBoardOnly ? 'Panel' : 'Tylko tablica'}</span>
                        </Button>

                        <Button
                            size="sm"
                            variant={customizeOpen ? 'secondary' : 'outline'}
                            className={!customizeOpen && !isStudioLight ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700' : ''}
                            onClick={() => setCustomizeOpen((prev) => !prev)}
                            icon={<SlidersHorizontal className="h-3.5 w-3.5" />}
                            title="Dostosuj wygląd i ułożenie kamery"
                        >
                            <span className="hidden md:inline">Dostosuj</span>
                        </Button>

                        <Button
                            size="sm"
                            variant="outline"
                            className={!isStudioLight ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700' : ''}
                            onClick={toggleBrowserFullscreen}
                            icon={isFullscreen ? <Minimize className="h-3.5 w-3.5" /> : <Maximize className="h-3.5 w-3.5" />}
                            title={isFullscreen ? 'Wyjdź z pełnego ekranu' : 'Pełny ekran'}
                        />

                        <Button
                            size="sm"
                            variant="primary"
                            loading={savingState}
                            onClick={() => pushStateToServer({ includeBoard: true })}
                            icon={<Save className="h-3.5 w-3.5" />}
                        >
                            Zapisz
                        </Button>
                    </div>
                </div>

                {/* Panel szybkiej personalizacji klasy */}
                {customizeOpen && (
                    <div
                        className={`px-4 sm:px-6 py-3 border-t flex flex-wrap items-center justify-between gap-4 text-xs ${
                            isStudioLight ? 'bg-slate-50 border-slate-200 text-slate-700' : 'bg-slate-950/90 border-slate-800 text-slate-200'
                        }`}
                    >
                        <div className="flex flex-wrap items-center gap-4">
                            <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-bold opacity-80">Kamera:</span>
                                {[
                                    { id: 'sidebar' as VideoPlacement, label: 'W panelu' },
                                    { id: 'top-right' as VideoPlacement, label: 'Prawy górny róg' },
                                    { id: 'bottom-right' as VideoPlacement, label: 'Prawy dolny róg' },
                                    { id: 'top-left' as VideoPlacement, label: 'Lewy górny róg' },
                                    { id: 'bottom-left' as VideoPlacement, label: 'Lewy dolny róg' },
                                ].map((pos) => {
                                    const active = layoutPrefs.videoPlacement === pos.id;
                                    return (
                                        <button
                                            key={pos.id}
                                            type="button"
                                            onClick={() => {
                                                setFloatingPos(null);
                                                updateLayoutPrefs({ videoPlacement: pos.id });
                                            }}
                                            className={`px-2.5 py-1 rounded-lg font-semibold transition-colors ${
                                                active
                                                    ? 'bg-[#2563EB] text-white'
                                                    : isStudioLight
                                                      ? 'bg-white border border-slate-200 hover:bg-slate-100 text-slate-700'
                                                      : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                                            }`}
                                        >
                                            {pos.label}
                                        </button>
                                    );
                                })}
                            </div>

                            {effectivePlacement !== 'sidebar' && (
                                <div className="flex items-center gap-1">
                                    <span className="font-bold opacity-80 mr-1">Rozmiar:</span>
                                    {(['sm', 'md', 'lg'] as VideoSize[]).map((sz) => (
                                        <button
                                            key={sz}
                                            type="button"
                                            onClick={() => updateLayoutPrefs({ videoSize: sz })}
                                            className={`px-2 py-1 rounded-lg font-bold uppercase ${
                                                layoutPrefs.videoSize === sz
                                                    ? 'bg-[#7C3AED] text-white'
                                                    : isStudioLight
                                                      ? 'bg-white border border-slate-200 text-slate-600'
                                                      : 'bg-slate-800 text-slate-300'
                                            }`}
                                        >
                                            {sz === 'sm' ? 'Małe' : sz === 'md' ? 'Średnie' : 'Duże'}
                                        </button>
                                    ))}
                                </div>
                            )}

                            <div className="flex items-center gap-1">
                                <span className="font-bold opacity-80 mr-1">Widok kamer:</span>
                                <button
                                    type="button"
                                    onClick={() =>
                                        updateLayoutPrefs({
                                            videoViewMode: layoutPrefs.videoViewMode === 'other-focus' ? 'both' : 'other-focus',
                                        })
                                    }
                                    className={`px-2.5 py-1 rounded-lg font-semibold ${
                                        isStudioLight ? 'bg-white border border-slate-200 text-slate-700' : 'bg-slate-800 text-slate-200'
                                    }`}
                                >
                                    {layoutPrefs.videoViewMode === 'other-focus' ? 'Skupienie na rozmówcy' : 'Obie obok siebie'}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => updateLayoutPrefs({ showSelfPreview: !layoutPrefs.showSelfPreview })}
                                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold ${
                                        isStudioLight ? 'bg-white border border-slate-200 text-slate-700' : 'bg-slate-800 text-slate-200'
                                    }`}
                                >
                                    {layoutPrefs.showSelfPreview ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                                    Mój podgląd
                                </button>
                            </div>

                            <div className="flex items-center gap-1.5">
                                <button
                                    type="button"
                                    onClick={() => updateLayoutPrefs({ boardTheme: layoutPrefs.boardTheme === 'light' ? 'dark' : 'light' })}
                                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold ${
                                        isStudioLight ? 'bg-white border border-slate-200 text-slate-700' : 'bg-slate-800 text-slate-200'
                                    }`}
                                >
                                    {layoutPrefs.boardTheme === 'dark' ? <Moon className="h-3.5 w-3.5 text-amber-300" /> : <Sun className="h-3.5 w-3.5 text-amber-500" />}
                                    Tablica: {layoutPrefs.boardTheme === 'dark' ? 'Ciemna' : 'Jasna'}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => updateLayoutPrefs({ studioTheme: layoutPrefs.studioTheme === 'dark' ? 'light' : 'dark' })}
                                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold ${
                                        isStudioLight ? 'bg-white border border-slate-200 text-slate-700' : 'bg-slate-800 text-slate-200'
                                    }`}
                                >
                                    {layoutPrefs.studioTheme === 'dark' ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
                                    Tło klasy: {layoutPrefs.studioTheme === 'dark' ? 'Ciemne' : 'Jasne'}
                                </button>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={() => setCustomizeOpen(false)}
                            className="p-1 rounded-lg opacity-70 hover:opacity-100"
                            aria-label="Zamknij panel dostosowywania"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </div>
                )}

                <div className={`px-4 sm:px-6 pb-2 flex items-center justify-between gap-4 text-[11px] ${isStudioLight ? 'text-slate-500' : 'text-slate-400'}`}>
                    <div className="flex items-center gap-2 min-w-0">
                        <span className="text-[#10B981] font-semibold shrink-0">Etap:</span>
                        <span className={`font-medium truncate ${isStudioLight ? 'text-slate-800' : 'text-slate-200'}`}>
                            {timerState.current_phase}
                        </span>
                    </div>
                    <span
                        title={syncErrorDetail ?? undefined}
                        className={`text-[11px] ${syncIndicator === 'error' ? 'text-rose-500 font-bold' : ''}`}
                    >
                        {syncIndicator === 'syncing'
                            ? 'Zapisywanie...'
                            : syncIndicator === 'locked'
                              ? 'Zablokowano edycję'
                              : syncIndicator === 'error'
                                ? `Nie udało się zapisać${syncErrorDetail ? ` (${syncErrorDetail})` : ''}`
                                : 'Zapisano'}
                    </span>
                </div>
                <div className={`h-1 w-full ${isStudioLight ? 'bg-slate-200' : 'bg-slate-800'}`}>
                    <div
                        className={`h-full transition-all duration-500 ${
                            isOvertime ? 'bg-rose-500' : isNearEnd ? 'bg-amber-400' : 'bg-[#2563EB]'
                        }`}
                        style={{ width: `${progressPercent}%` }}
                    />
                </div>
            </header>

            {boardLocked && !booking.is_tutor && (
                <div className="bg-amber-500/15 border-b border-amber-500/30 px-4 py-2 flex items-center justify-center gap-2 text-xs font-bold text-amber-500">
                    <Lock className="h-3.5 w-3.5" />
                    Korepetytor zablokował teraz pisanie na tablicy — widzisz wszystkie zmiany na żywo.
                </div>
            )}

            {breakSecondsLeft > 0 && (
                <div className="bg-amber-500/15 border-b border-amber-500/30 px-4 py-2 flex items-center justify-between text-xs text-amber-500">
                    <span className="flex items-center gap-2 font-semibold">
                        <Coffee className="h-4 w-4" />
                        Przerwa w trakcie lekcji — powrót za {formatClock(breakSecondsLeft)}
                    </span>
                    {booking.is_tutor && (
                        <button type="button" onClick={cancelBreak} className="font-bold underline">
                            Zakończ przerwę wcześniej
                        </button>
                    )}
                </div>
            )}

            {isVideoSpotlight && (
                <div
                    className="fixed inset-0 z-40 bg-slate-950/80 backdrop-blur-sm"
                    onClick={() => setIsVideoSpotlight(false)}
                    aria-hidden="true"
                />
            )}

            {/* Główna przestrzeń lekcji: Tablica + Jedno okno wideo (w panelu, rogu tablicy lub na pełnym ekranie) + Narzędzia */}
            <div ref={workspaceRef} className="relative flex-1 grid grid-cols-1 lg:grid-cols-12 lg:grid-rows-[auto_1fr] gap-4 p-3 sm:p-4 items-start">
                {/* Tablica lekcji */}
                <div
                    className={`${
                        layoutPrefs.focusBoardOnly ? 'lg:col-span-12' : 'lg:col-span-8'
                    } lg:col-start-1 lg:row-start-1 lg:row-span-2 flex flex-col`}
                >
                    <div
                        className={`rounded-2xl overflow-hidden border shadow-2xl h-[520px] sm:h-[620px] lg:h-[calc(100vh-140px)] min-h-[500px] ${
                            isStudioLight ? 'border-slate-300 bg-white' : 'border-slate-700/80 bg-white'
                        }`}
                    >
                        <Excalidraw
                            excalidrawAPI={(api) => {
                                excalidrawApiRef.current = api;
                            }}
                            langCode="pl-PL"
                            theme={layoutPrefs.boardTheme}
                            viewModeEnabled={!canWriteBoard}
                            isCollaborating={Boolean(roomPeers[booking.is_tutor ? 'student' : 'tutor'])}
                            initialData={{
                                elements: initialBoard.elements,
                                files: initialBoard.files as never,
                                appState: {
                                    viewBackgroundColor: layoutPrefs.boardTheme === 'dark' ? '#121826' : '#FFFFFF',
                                },
                            }}
                            onChange={handleExcalidrawChange}
                        />
                    </div>
                </div>

                {/* Okno wideo i mikrofonu (nigdy nie odmontowywane podczas przenoszenia!) */}
                <div
                    ref={floatingVideoRef}
                    style={
                        !isVideoSpotlight && effectivePlacement !== 'sidebar' && floatingPos
                            ? { left: `${floatingPos.x}px`, top: `${floatingPos.y}px` }
                            : undefined
                    }
                    className={
                        isVideoSpotlight
                            ? 'fixed inset-4 sm:inset-10 z-50'
                            : effectivePlacement === 'sidebar'
                              ? 'lg:col-start-9 lg:col-span-4 lg:row-start-1 w-full'
                              : `lg:absolute z-30 ${floatingWidthClass} ${floatingPos ? '' : cornerPositionClass}`
                    }
                >
                    <VideoVoiceDock
                        token={booking.classroom_token}
                        myRole={myRole}
                        myName={myName}
                        otherName={otherName}
                        realtimeConnected={realtimeConnected}
                        roomPeers={roomPeers}
                        onPeerReady={handlePeerReady}
                        onMediaStateChange={handleMediaStateChange}
                        isFloating={effectivePlacement !== 'sidebar'}
                        isSpotlight={isVideoSpotlight}
                        viewMode={layoutPrefs.videoViewMode}
                        showSelfPreview={layoutPrefs.showSelfPreview}
                        mirrorSelf={layoutPrefs.mirrorSelf}
                        studioTheme={layoutPrefs.studioTheme}
                        onToggleSpotlight={() => setIsVideoSpotlight((prev) => !prev)}
                        onToggleCornerMode={() => {
                            setFloatingPos(null);
                            updateLayoutPrefs({
                                videoPlacement: layoutPrefs.videoPlacement === 'sidebar' ? 'top-right' : 'sidebar',
                                focusBoardOnly: layoutPrefs.focusBoardOnly && layoutPrefs.videoPlacement === 'sidebar' ? true : layoutPrefs.focusBoardOnly,
                            });
                        }}
                        onDragStart={handleFloatingDragStart}
                    />
                </div>

                {/* Prawa kolumna narzędzi lekcji (ukrywana w trybie „Tylko tablica”) */}
                {!layoutPrefs.focusBoardOnly && (
                <div className="lg:col-start-9 lg:col-span-4 lg:row-start-2 flex flex-col gap-3">
                    {/* Uczestnicy + odznaki */}
                    <div className={`${surfacePanelClass} rounded-2xl p-2.5 grid grid-cols-2 gap-2`}>
                        <div className={`flex items-center gap-2 min-w-0 p-1.5 rounded-xl ${subSurfaceClass}`}>
                            <Avatar name={booking.tutor_name} src={booking.tutor_avatar} size="xs" />
                            <div className="min-w-0">
                                <p className="text-[11px] font-bold truncate">{booking.tutor_name}</p>
                                {booking.tutor_badges[0] && <UserBadgePill badge={booking.tutor_badges[0]} size="xs" />}
                            </div>
                        </div>
                        <div className={`flex items-center gap-2 min-w-0 p-1.5 rounded-xl ${subSurfaceClass}`}>
                            <Avatar name={booking.student_name} src={booking.student_avatar} size="xs" />
                            <div className="min-w-0">
                                <p className="text-[11px] font-bold truncate">{booking.student_name}</p>
                                {booking.student_badges[0] && <UserBadgePill badge={booking.student_badges[0]} size="xs" />}
                            </div>
                        </div>
                    </div>

                    {/* Zakładki narzędzi */}
                    <div className={`grid grid-cols-4 gap-1 p-1 ${surfacePanelClass} rounded-2xl`}>
                        {[
                            { id: 'tasks' as StudioTab, label: 'Zadania', icon: Sparkles },
                            { id: 'plan' as StudioTab, label: 'Czas', icon: Clock },
                            { id: 'chat' as StudioTab, label: 'Czat', icon: MessageSquare },
                            { id: 'notes' as StudioTab, label: 'Notatki', icon: FileText },
                        ].map((tab) => {
                            const Icon = tab.icon;
                            const active = activeTab === tab.id;
                            return (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => setActiveTab(tab.id)}
                                    className={`flex flex-col sm:flex-row items-center justify-center gap-1 py-2 px-1.5 rounded-xl text-[11px] font-bold transition-colors ${
                                        active
                                            ? 'bg-[#2563EB] text-white'
                                            : isStudioLight
                                              ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                                              : 'text-slate-400 hover:text-white hover:bg-slate-800/80'
                                    }`}
                                >
                                    <Icon className="h-3.5 w-3.5" />
                                    <span>{tab.label}</span>
                                </button>
                            );
                        })}
                    </div>

                    {/* ZAKŁADKA 1: NASZYKOWANE ZADANIA I GOTOWE ZBIORY */}
                    {activeTab === 'tasks' && (
                        <TaskBankPanel
                            token={booking.classroom_token}
                            isTutor={booking.is_tutor}
                            boardLocked={boardLocked}
                            preparedTasks={preparedTasks}
                            taskSets={taskSets}
                            onUpdatePreparedTasks={(next) => {
                                setPreparedTasks(next);
                                socketRef.current?.emit('tasks-sync', { token: booking.classroom_token, preparedTasks: next });
                                pushStateToServer({ tasks: next });
                            }}
                            onSendTaskToBoard={sendTaskToBoard}
                            onUploadTaskImage={uploadClassroomImage}
                            onTaskSetCreated={(newSet) => setTaskSets((prev) => [newSet, ...prev])}
                        />
                    )}

                    {/* ZAKŁADKA 2: ZARZĄDZANIE CZASEM I AGENDĄ */}
                    {activeTab === 'plan' && (
                        <div className={`${surfacePanelClass} rounded-2xl p-3.5 space-y-4 flex-1 overflow-y-auto`}>
                            {booking.is_tutor ? (
                                <div className={`p-3 rounded-xl ${subSurfaceClass} space-y-2.5`}>
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-extrabold">Sterowanie czasem</span>
                                        <Badge variant={timerState.status === 'running' ? 'success' : 'neutral'}>
                                            {timerState.status === 'running' ? 'W toku' : timerState.status === 'paused' ? 'Pauza' : 'Gotowy'}
                                        </Badge>
                                    </div>
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                                        <Button
                                            size="sm"
                                            variant={timerState.status === 'running' ? 'outline' : 'success'}
                                            className={timerState.status === 'running' && !isStudioLight ? 'bg-slate-800 border-slate-700 text-amber-300' : ''}
                                            onClick={timerState.status === 'running' ? pauseTimer : startOrResumeTimer}
                                            icon={timerState.status === 'running' ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                                        >
                                            {timerState.status === 'running' ? 'Pauza' : 'Start'}
                                        </Button>
                                        <Button size="sm" variant="outline" className={!isStudioLight ? 'bg-slate-800 border-slate-700 text-slate-200' : ''} onClick={() => extendLesson(5)}>
                                            +5 min
                                        </Button>
                                        <Button size="sm" variant="outline" className={!isStudioLight ? 'bg-slate-800 border-slate-700 text-slate-200' : ''} onClick={() => startShortBreak(5)} icon={<Coffee className="h-3.5 w-3.5" />}>
                                            Przerwa
                                        </Button>
                                        <Button size="sm" variant="ghost" className={!isStudioLight ? 'text-slate-400 hover:text-white' : ''} onClick={resetTimer} icon={<RotateCcw className="h-3.5 w-3.5" />}>
                                            Reset
                                        </Button>
                                    </div>
                                </div>
                            ) : (
                                <div className={`p-3 rounded-xl border text-xs ${isStudioLight ? 'bg-blue-50 border-blue-200 text-blue-800' : 'bg-blue-950/40 border-blue-900/50 text-blue-200'}`}>
                                    Korepetytor zarządza czasem i planem lekcji na żywo.
                                </div>
                            )}

                            <div>
                                <div className="flex items-center justify-between mb-2">
                                    <h3 className="text-xs font-extrabold">Bloki czasowe lekcji</h3>
                                    <span className={`text-[11px] ${isStudioLight ? 'text-slate-500' : 'text-slate-400'}`}>
                                        {agenda.reduce((acc, i) => acc + i.duration_minutes, 0)} min
                                    </span>
                                </div>
                                <div className="space-y-2">
                                    {agenda.map((item, idx) => (
                                        <div
                                            key={item.id}
                                            className={`p-2.5 rounded-xl border text-xs ${
                                                item.status === 'active'
                                                    ? isStudioLight
                                                        ? 'bg-blue-50 border-blue-300 text-slate-900'
                                                        : 'bg-blue-600/15 border-blue-500/50 text-white'
                                                    : item.status === 'done'
                                                      ? isStudioLight
                                                          ? 'bg-emerald-50 border-emerald-200 text-slate-600'
                                                          : 'bg-emerald-500/10 border-emerald-500/30 text-slate-300'
                                                      : subSurfaceClass
                                            }`}
                                        >
                                            <div className="flex items-start justify-between gap-2">
                                                <div className="min-w-0">
                                                    <p className={`font-semibold ${item.status === 'done' ? 'line-through opacity-70' : ''}`}>
                                                        {idx + 1}. {item.title}
                                                    </p>
                                                    <span className={`text-[10px] ${isStudioLight ? 'text-slate-500' : 'text-slate-400'}`}>
                                                        {item.duration_minutes} min
                                                    </span>
                                                </div>
                                                {booking.is_tutor && (
                                                    <div className="flex items-center gap-1 shrink-0">
                                                        {item.status !== 'active' && (
                                                            <button
                                                                type="button"
                                                                onClick={() => setAgendaStatus(item.id, 'active')}
                                                                className="px-2 py-0.5 rounded-lg bg-blue-600/30 hover:bg-blue-600 text-[10px] font-bold text-blue-200 hover:text-white"
                                                            >
                                                                Teraz
                                                            </button>
                                                        )}
                                                        {item.status !== 'done' && (
                                                            <button
                                                                type="button"
                                                                onClick={() => setAgendaStatus(item.id, 'done')}
                                                                className="px-2 py-0.5 rounded-lg bg-emerald-600/25 hover:bg-emerald-600 text-[10px] font-bold text-emerald-300 hover:text-white"
                                                            >
                                                                Gotowe
                                                            </button>
                                                        )}
                                                        <button
                                                            type="button"
                                                            onClick={() => removeAgendaPhase(item.id)}
                                                            className="p-1 text-slate-500 hover:text-rose-400"
                                                        >
                                                            <Trash2 className="h-3 w-3" />
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                {booking.is_tutor && (
                                    <form onSubmit={addAgendaPhase} className="mt-2.5 flex gap-1.5">
                                        <input
                                            type="text"
                                            value={newPhaseTitle}
                                            onChange={(e) => setNewPhaseTitle(e.target.value)}
                                            placeholder="Dodaj etap lekcji..."
                                            className={`flex-1 ${inputFieldClass}`}
                                        />
                                        <input
                                            type="number"
                                            min={1}
                                            max={90}
                                            value={newPhaseMinutes}
                                            onChange={(e) => setNewPhaseMinutes(Number(e.target.value))}
                                            className={`w-14 text-center ${inputFieldClass}`}
                                        />
                                        <Button type="submit" size="sm" variant="secondary" icon={<Plus className="h-3.5 w-3.5" />} />
                                    </form>
                                )}
                            </div>

                            <div className={`pt-3 border-t ${isStudioLight ? 'border-slate-200' : 'border-slate-800'}`}>
                                <h3 className="text-xs font-extrabold flex items-center gap-1.5 mb-2">
                                    <ListChecks className="h-3.5 w-3.5 text-[#10B981]" />
                                    Cele lekcji
                                </h3>
                                <div className="space-y-1.5">
                                    {checklist.map((item) => (
                                        <button
                                            key={item.id}
                                            type="button"
                                            onClick={() => toggleGoal(item.id)}
                                            className={`w-full text-left flex items-center gap-2 p-2 rounded-xl text-xs ${subSurfaceClass}`}
                                        >
                                            <CheckCircle2 className={`h-4 w-4 shrink-0 ${item.done ? 'text-[#10B981]' : 'text-slate-500'}`} />
                                            <span className={item.done ? 'line-through opacity-70' : ''}>{item.text}</span>
                                        </button>
                                    ))}
                                </div>
                                <form onSubmit={addGoal} className="mt-2 flex gap-1.5">
                                    <input
                                        type="text"
                                        value={newGoalText}
                                        onChange={(e) => setNewGoalText(e.target.value)}
                                        placeholder="Nowy cel..."
                                        className={`flex-1 ${inputFieldClass}`}
                                    />
                                    <Button type="submit" size="sm" variant="outline" className={!isStudioLight ? 'bg-slate-800 border-slate-700 text-slate-200' : ''}>
                                        Dodaj
                                    </Button>
                                </form>
                            </div>
                        </div>
                    )}

                    {/* ZAKŁADKA 3: CZAT LEKCJI */}
                    {activeTab === 'chat' && (
                        <div className={`flex-1 ${surfacePanelClass} rounded-2xl flex flex-col min-h-[280px]`}>
                            <div className={`px-4 py-2.5 border-b ${isStudioLight ? 'border-slate-200' : 'border-slate-800'} text-xs font-bold flex items-center justify-between`}>
                                <span>Czat lekcji</span>
                                <span className={`text-[10px] ${isStudioLight ? 'text-slate-500' : 'text-slate-400'}`}>{booking.scheduled_start_at}</span>
                            </div>
                            <div className="flex-1 p-3 space-y-2.5 overflow-y-auto max-h-[260px]">
                                {chatMessages.length === 0 ? (
                                    <p className="text-xs text-slate-500 text-center py-6">Napisz pierwszą wiadomość na czacie lekcji.</p>
                                ) : (
                                    chatMessages.map((m) => (
                                        <div key={m.id} className={`flex flex-col ${m.is_mine ? 'items-end' : 'items-start'}`}>
                                            <span className="text-[10px] text-slate-500 mb-0.5">{m.sender_name} • {m.time}</span>
                                            <div
                                                className={`px-3 py-2 rounded-xl text-xs max-w-[85%] ${
                                                    m.is_mine
                                                        ? 'bg-[#2563EB] text-white'
                                                        : isStudioLight
                                                          ? 'bg-slate-100 text-slate-900'
                                                          : 'bg-slate-800 text-slate-200'
                                                }`}
                                            >
                                                {m.body}
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                            <form onSubmit={sendChat} className={`p-2.5 border-t ${isStudioLight ? 'border-slate-200' : 'border-slate-800'} flex gap-2`}>
                                <input
                                    type="text"
                                    value={chatForm.data.body}
                                    onChange={(e) => chatForm.setData('body', e.target.value)}
                                    placeholder="Wiadomość do uczestnika..."
                                    className={`flex-1 px-3 py-2 focus:outline-none focus:border-[#2563EB] ${inputFieldClass}`}
                                />
                                <Button type="submit" size="sm" loading={chatForm.processing} icon={<Send className="h-3.5 w-3.5" />}>
                                    Wyślij
                                </Button>
                            </form>
                        </div>
                    )}

                    {/* ZAKŁADKA 4: NOTATKI I PRACA DOMOWA */}
                    {activeTab === 'notes' && (
                        <div className={`${surfacePanelClass} rounded-2xl p-3.5 space-y-3 flex-1 flex flex-col`}>
                            <div>
                                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                                    <label className="text-xs font-extrabold flex items-center gap-1.5">
                                        <BookOpen className="h-3.5 w-3.5 text-[#2563EB]" />
                                        Wspólne notatki
                                    </label>
                                    {canWriteBoard && (
                                        <div className="flex gap-1">
                                            <button
                                                type="button"
                                                onClick={() => appendNoteTemplate('📐 Wzór:\n- ')}
                                                className={`px-2 py-0.5 rounded-lg text-[10px] font-semibold ${
                                                    isStudioLight ? 'bg-slate-100 hover:bg-slate-200 text-slate-700' : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                                                }`}
                                            >
                                                + Wzór
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => appendNoteTemplate('✏️ Zadanie:\n1. Dane:\n2. Rozwiązanie:')}
                                                className={`px-2 py-0.5 rounded-lg text-[10px] font-semibold ${
                                                    isStudioLight ? 'bg-slate-100 hover:bg-slate-200 text-slate-700' : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                                                }`}
                                            >
                                                + Zadanie
                                            </button>
                                        </div>
                                    )}
                                </div>
                                <textarea
                                    value={sharedNotes}
                                    disabled={!canWriteBoard}
                                    onFocus={() => {
                                        notesFocusedRef.current = true;
                                    }}
                                    onBlur={() => {
                                        notesFocusedRef.current = false;
                                        if (canWriteBoard) {
                                            socketRef.current?.emit('notes-sync', { token: booking.classroom_token, sharedNotes, homeworkNotes });
                                            pushStateToServer({ notes: sharedNotes });
                                        }
                                    }}
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        setSharedNotes(val);
                                        socketRef.current?.emit('notes-sync', { token: booking.classroom_token, sharedNotes: val, homeworkNotes });
                                    }}
                                    placeholder="Zapisuj tutaj wzory, wyjaśnienia i kluczowe wnioski..."
                                    className={`w-full min-h-[140px] p-2.5 disabled:opacity-60 ${inputFieldClass}`}
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-extrabold mb-1.5">
                                    Praca domowa i podsumowanie
                                </label>
                                <textarea
                                    value={homeworkNotes}
                                    disabled={!canWriteBoard}
                                    onFocus={() => {
                                        homeworkFocusedRef.current = true;
                                    }}
                                    onBlur={() => {
                                        homeworkFocusedRef.current = false;
                                        if (canWriteBoard) {
                                            socketRef.current?.emit('notes-sync', { token: booking.classroom_token, sharedNotes, homeworkNotes });
                                            pushStateToServer({ homework: homeworkNotes });
                                        }
                                    }}
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        setHomeworkNotes(val);
                                        socketRef.current?.emit('notes-sync', { token: booking.classroom_token, sharedNotes, homeworkNotes: val });
                                    }}
                                    placeholder="Zadania do powtórki po lekcji..."
                                    className={`w-full min-h-[90px] p-2.5 disabled:opacity-60 ${inputFieldClass}`}
                                />
                            </div>

                            <Button
                                size="sm"
                                variant="success"
                                loading={savingState}
                                disabled={!canWriteBoard}
                                onClick={() => pushStateToServer()}
                                icon={<Save className="h-3.5 w-3.5" />}
                            >
                                Zapisz notatki
                            </Button>
                        </div>
                    )}
                </div>
                )}
            </div>

            <Modal
                open={completeModalOpen}
                onClose={() => setCompleteModalOpen(false)}
                title="Zakończyć lekcję w wirtualnej klasie?"
                description="Status rezerwacji zmieni się na Zakończoną, a uczeń otrzyma powiadomienie z możliwością wystawienia opinii."
            >
                <div className="flex justify-end gap-2 mt-4">
                    <Button variant="ghost" onClick={() => setCompleteModalOpen(false)}>Wróć do lekcji</Button>
                    <Button
                        variant="success"
                        onClick={() =>
                            router.post(
                                route('classroom.complete', booking.classroom_token),
                                {},
                                { onSuccess: () => setCompleteModalOpen(false) }
                            )
                        }
                        icon={<CheckCircle2 className="h-4 w-4" />}
                    >
                        Zakończ i zapisz lekcję
                    </Button>
                </div>
            </Modal>

            <ToastContainer />
        </div>
    );
}
