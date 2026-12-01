import {
    AlertCircle,
    GripHorizontal,
    Maximize2,
    Mic,
    MicOff,
    Minimize2,
    PanelRight,
    PhoneCall,
    PictureInPicture2,
    Radio,
    RefreshCw,
    Video,
    VideoOff,
    Volume2,
    VolumeX,
} from 'lucide-react';
import Peer, { MediaConnection } from 'peerjs';
import { PointerEvent as ReactPointerEvent, useCallback, useEffect, useRef, useState } from 'react';
import { getPeerJsConfig } from '@/lib/realtime';
import { Button } from '@/Components/ui/Button';

export interface SocketRoomPeer {
    peerId: string;
    name: string;
    role: 'tutor' | 'student';
    cam: boolean;
    mic: boolean;
}

interface VideoVoiceDockProps {
    token: string;
    myRole: 'tutor' | 'student';
    myName: string;
    otherName: string;
    realtimeConnected: boolean;
    roomPeers: Record<string, SocketRoomPeer>;
    onPeerReady: (peerId: string, cam: boolean, mic: boolean) => void;
    onMediaStateChange: (peerId: string, cam: boolean, mic: boolean) => void;
    isFloating?: boolean;
    isSpotlight?: boolean;
    viewMode?: 'both' | 'other-focus';
    showSelfPreview?: boolean;
    mirrorSelf?: boolean;
    studioTheme?: 'dark' | 'light';
    onToggleSpotlight?: () => void;
    onToggleCornerMode?: () => void;
    onDragStart?: (e: ReactPointerEvent<HTMLDivElement>) => void;
}

export function VideoVoiceDock({
    token,
    myRole,
    myName,
    otherName,
    realtimeConnected,
    roomPeers,
    onPeerReady,
    onMediaStateChange,
    isFloating = false,
    isSpotlight = false,
    viewMode = 'other-focus',
    showSelfPreview = true,
    mirrorSelf = true,
    studioTheme = 'dark',
    onToggleSpotlight,
    onToggleCornerMode,
    onDragStart,
}: VideoVoiceDockProps) {
    const myPeerIdRef = useRef<string>(`korki-${token.slice(0, 12)}-${myRole}-${Math.random().toString(36).slice(2, 6)}`);
    const peerRef = useRef<Peer | null>(null);
    const outgoingCallRef = useRef<MediaConnection | null>(null);
    const incomingCallRef = useRef<MediaConnection | null>(null);

    const localStreamRef = useRef<MediaStream | null>(null);
    const remoteStreamRef = useRef<MediaStream | null>(null);

    const localVideoRef = useRef<HTMLVideoElement | null>(null);
    const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
    const remoteAudioRef = useRef<HTMLAudioElement | null>(null);

    const [peerOpen, setPeerOpen] = useState(false);
    const [cameraActive, setCameraActive] = useState(false);
    const [micActive, setMicActive] = useState(false);
    const [remoteHasStream, setRemoteHasStream] = useState(false);
    const [remoteMutedLocal, setRemoteMutedLocal] = useState(false);
    const [autoplayBlocked, setAutoplayBlocked] = useState(false);
    const [mediaError, setMediaError] = useState<string | null>(null);
    const [peerError, setPeerError] = useState<string | null>(null);
    const [localAudioLevel, setLocalAudioLevel] = useState(0);

    const cameraActiveRef = useRef(false);
    const micActiveRef = useRef(false);
    const remoteMutedLocalRef = useRef(false);

    const otherRole = myRole === 'tutor' ? 'student' : 'tutor';
    const otherPeer = roomPeers[otherRole];

    const bindRemoteStream = useCallback((stream: MediaStream | null) => {
        remoteStreamRef.current = stream;

        if (remoteVideoRef.current) {
            remoteVideoRef.current.srcObject = stream;
            if (stream) {
                remoteVideoRef.current.play().catch(() => {});
            }
        }
        if (remoteAudioRef.current) {
            remoteAudioRef.current.srcObject = stream;
            remoteAudioRef.current.muted = remoteMutedLocalRef.current;
            if (stream && stream.getAudioTracks().length > 0) {
                remoteAudioRef.current
                    .play()
                    .then(() => setAutoplayBlocked(false))
                    .catch(() => setAutoplayBlocked(true));
            }
        }

        setRemoteHasStream(Boolean(stream && stream.getTracks().length > 0));
    }, []);

    const callRemotePeer = useCallback((targetPeerId: string) => {
        const peer = peerRef.current;
        const stream = localStreamRef.current;
        if (!peer || peer.disconnected || peer.destroyed) return;
        if (!stream || stream.getTracks().length === 0) return;

        if (outgoingCallRef.current) {
            outgoingCallRef.current.close();
            outgoingCallRef.current = null;
        }

        try {
            const call = peer.call(targetPeerId, stream);
            outgoingCallRef.current = call;

            call.on('stream', (remoteStream) => {
                bindRemoteStream(remoteStream);
            });
            call.on('close', () => {
                if (outgoingCallRef.current === call) {
                    outgoingCallRef.current = null;
                }
            });
            call.on('error', () => {
                if (outgoingCallRef.current === call) {
                    outgoingCallRef.current = null;
                }
            });
        } catch {
            // PeerJS zajmie się ponowieniem po odświeżeniu
        }
    }, [bindRemoteStream]);

    // Inicjalizacja oficjalnego klienta PeerJS połączonego z serwerem realtime (/peerjs)
    useEffect(() => {
        const peerCfg = getPeerJsConfig();
        const peer = new Peer(myPeerIdRef.current, {
            host: peerCfg.host,
            port: peerCfg.port,
            path: peerCfg.path,
            secure: peerCfg.secure,
            debug: 0,
            config: {
                iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
            },
        });

        peerRef.current = peer;

        peer.on('open', (id) => {
            setPeerOpen(true);
            setPeerError(null);
            onPeerReady(id, cameraActiveRef.current, micActiveRef.current);
        });

        peer.on('call', (incoming) => {
            if (incomingCallRef.current && incomingCallRef.current !== incoming) {
                incomingCallRef.current.close();
            }
            incomingCallRef.current = incoming;

            // Odpowiadamy naszym strumieniem (jeśli włączony) lub pustym answer — odbiór działa w obie strony
            if (localStreamRef.current && localStreamRef.current.getTracks().length > 0) {
                incoming.answer(localStreamRef.current);
            } else {
                incoming.answer();
            }

            incoming.on('stream', (remoteStream) => {
                bindRemoteStream(remoteStream);
            });

            incoming.on('close', () => {
                if (incomingCallRef.current === incoming) {
                    incomingCallRef.current = null;
                    bindRemoteStream(null);
                }
            });
        });

        peer.on('error', (err) => {
            if (err.type === 'network' || err.type === 'server-error' || err.type === 'socket-error') {
                setPeerError('Połączenie wideo i głosowe jest chwilowo niedostępne.');
                setPeerOpen(false);
            }
        });

        peer.on('disconnected', () => {
            setPeerOpen(false);
        });

        return () => {
            outgoingCallRef.current?.close();
            incomingCallRef.current?.close();
            localStreamRef.current?.getTracks().forEach((t) => t.stop());
            peer.destroy();
            peerRef.current = null;
        };
    }, [bindRemoteStream, onPeerReady]);

    // Gdy drugi uczestnik dołączy / jest w pokoju, a my mamy włączoną kamerę lub głos — automatycznie zestaw połączenie
    useEffect(() => {
        if (!peerOpen || !otherPeer?.peerId) {
            if (!otherPeer?.peerId) {
                bindRemoteStream(null);
            }
            return;
        }

        if (localStreamRef.current && localStreamRef.current.getTracks().length > 0) {
            callRemotePeer(otherPeer.peerId);
        }
    }, [peerOpen, otherPeer?.peerId, callRemotePeer, bindRemoteStream]);

    // Przypięcie lokalnego strumienia do <video>
    useEffect(() => {
        if (localVideoRef.current) {
            localVideoRef.current.srcObject = cameraActive ? localStreamRef.current : null;
            if (cameraActive && localStreamRef.current) {
                localVideoRef.current.play().catch(() => {});
            }
        }
    }, [cameraActive]);

    // Wskaźnik poziomu głosu mikrofonu lokalnego
    useEffect(() => {
        if (!micActive || !localStreamRef.current) {
            setLocalAudioLevel(0);
            return;
        }
        const audioTracks = localStreamRef.current.getAudioTracks();
        if (audioTracks.length === 0) return;

        let raf = 0;
        let ctx: AudioContext | null = null;
        try {
            ctx = new AudioContext();
            const src = ctx.createMediaStreamSource(new MediaStream([audioTracks[0]]));
            const analyser = ctx.createAnalyser();
            analyser.fftSize = 64;
            src.connect(analyser);
            const data = new Uint8Array(analyser.frequencyBinCount);

            const tick = () => {
                analyser.getByteFrequencyData(data);
                const avg = data.reduce((a, b) => a + b, 0) / data.length;
                setLocalAudioLevel(Math.min(100, Math.round((avg / 90) * 100)));
                raf = requestAnimationFrame(tick);
            };
            tick();
        } catch {
            // AudioContext niedostępny
        }

        return () => {
            if (raf) cancelAnimationFrame(raf);
            ctx?.close().catch(() => {});
        };
    }, [micActive]);

    async function toggleMedia(wantVideo: boolean, wantAudio: boolean) {
        setMediaError(null);

        try {
            const currentStream = localStreamRef.current ?? new MediaStream();

            if (!wantVideo) {
                currentStream.getVideoTracks().forEach((t) => {
                    t.stop();
                    currentStream.removeTrack(t);
                });
            }

            if (!wantAudio) {
                currentStream.getAudioTracks().forEach((t) => {
                    t.stop();
                    currentStream.removeTrack(t);
                });
            }

            const needNewVideo = wantVideo && currentStream.getVideoTracks().length === 0;
            const needNewAudio = wantAudio && currentStream.getAudioTracks().length === 0;

            if (needNewVideo || needNewAudio) {
                if (!navigator.mediaDevices?.getUserMedia) {
                    setMediaError('Przeglądarka wymaga HTTPS lub localhost (127.0.0.1) do użycia kamery i mikrofonu.');
                    return;
                }

                const newStream = await navigator.mediaDevices.getUserMedia({
                    video: needNewVideo ? { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' } : false,
                    audio: needNewAudio ? { echoCancellation: true, noiseSuppression: true } : false,
                });

                newStream.getVideoTracks().forEach((t) => currentStream.addTrack(t));
                newStream.getAudioTracks().forEach((t) => currentStream.addTrack(t));
            }

            localStreamRef.current = currentStream;
            const hasV = currentStream.getVideoTracks().length > 0;
            const hasA = currentStream.getAudioTracks().length > 0;

            cameraActiveRef.current = hasV;
            micActiveRef.current = hasA;
            setCameraActive(hasV);
            setMicActive(hasA);

            if (localVideoRef.current) {
                localVideoRef.current.srcObject = hasV ? currentStream : null;
                if (hasV) localVideoRef.current.play().catch(() => {});
            }

            onMediaStateChange(myPeerIdRef.current, hasV, hasA);

            if (otherPeer?.peerId) {
                if (hasV || hasA) {
                    callRemotePeer(otherPeer.peerId);
                } else if (outgoingCallRef.current) {
                    outgoingCallRef.current.close();
                    outgoingCallRef.current = null;
                }
            }
        } catch {
            setMediaError('Brak dostępu lub brak kamery/mikrofonu. Jeśli nie masz kamerki, spróbuj samego mikrofonu.');
        }
    }

    function toggleRemoteMute() {
        const next = !remoteMutedLocal;
        remoteMutedLocalRef.current = next;
        setRemoteMutedLocal(next);
        if (remoteAudioRef.current) {
            remoteAudioRef.current.muted = next;
        }
    }

    function unlockAudio() {
        remoteAudioRef.current?.play().then(() => setAutoplayBlocked(false)).catch(() => {});
    }

    const remoteCameraOn = Boolean(otherPeer?.cam) || Boolean(remoteStreamRef.current?.getVideoTracks().some((t) => t.readyState === 'live'));
    const remoteMicOn = Boolean(otherPeer?.mic) || Boolean(remoteStreamRef.current?.getAudioTracks().some((t) => t.readyState === 'live'));
    const isLight = studioTheme === 'light';
    const focusOther = viewMode === 'other-focus' || isFloating || isSpotlight;

    return (
        <div
            className={`rounded-2xl p-3 space-y-2.5 transition-shadow ${
                isLight
                    ? 'bg-white/95 border border-slate-200 text-slate-900 shadow-lg'
                    : 'bg-slate-900/95 border border-slate-800 text-white shadow-2xl'
            } ${isFloating || isSpotlight ? 'backdrop-blur-md' : ''} ${isSpotlight ? 'h-full flex flex-col justify-between p-4 sm:p-5' : ''}`}
        >
            <div
                onPointerDown={isFloating && !isSpotlight ? onDragStart : undefined}
                className={`flex items-center justify-between gap-2 ${isFloating && !isSpotlight ? 'cursor-grab active:cursor-grabbing select-none' : ''}`}
            >
                <div className="flex items-center gap-2 min-w-0">
                    {isFloating && !isSpotlight && (
                        <GripHorizontal className={`h-3.5 w-3.5 shrink-0 ${isLight ? 'text-slate-400' : 'text-slate-500'}`} />
                    )}
                    <span
                        className={`h-2.5 w-2.5 rounded-full shrink-0 ${
                            remoteHasStream
                                ? 'bg-[#10B981] animate-pulse'
                                : peerOpen && realtimeConnected && otherPeer
                                  ? 'bg-blue-400'
                                  : peerError
                                    ? 'bg-rose-500'
                                    : 'bg-slate-500'
                        }`}
                    />
                    <span className="text-xs font-extrabold truncate">
                        {remoteHasStream
                            ? 'Rozmowa na żywo'
                            : peerError
                              ? 'Brak połączenia wideo'
                              : peerOpen && otherPeer
                                ? 'Gotowi do rozmowy'
                                : peerOpen
                                  ? 'Oczekiwanie na drugą osobę'
                                  : 'Łączenie...'}
                    </span>
                </div>

                <div className="flex items-center gap-1 shrink-0" onPointerDown={(e) => e.stopPropagation()}>
                    {otherPeer && (
                        <button
                            type="button"
                            onClick={() => {
                                if (otherPeer.peerId) callRemotePeer(otherPeer.peerId);
                            }}
                            className={`p-1.5 rounded-lg transition-colors ${
                                isLight ? 'bg-slate-100 hover:bg-slate-200 text-slate-600' : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                            }`}
                            title="Odśwież połączenie"
                        >
                            <RefreshCw className="h-3.5 w-3.5" />
                        </button>
                    )}
                    {onToggleCornerMode && !isSpotlight && (
                        <button
                            type="button"
                            onClick={onToggleCornerMode}
                            className={`p-1.5 rounded-lg transition-colors ${
                                isLight ? 'bg-slate-100 hover:bg-slate-200 text-slate-600' : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                            }`}
                            title={isFloating ? 'Przypnij z powrotem do panelu' : 'Przenieś w róg tablicy'}
                        >
                            {isFloating ? <PanelRight className="h-3.5 w-3.5" /> : <PictureInPicture2 className="h-3.5 w-3.5" />}
                        </button>
                    )}
                    {onToggleSpotlight && (
                        <button
                            type="button"
                            onClick={onToggleSpotlight}
                            className={`p-1.5 rounded-lg transition-colors ${
                                isLight ? 'bg-slate-100 hover:bg-slate-200 text-slate-600' : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                            }`}
                            title={isSpotlight ? 'Zmniejsz okno wideo' : 'Powiększ rozmowę na cały ekran'}
                        >
                            {isSpotlight ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
                        </button>
                    )}
                </div>
            </div>

            {peerError && (
                <div className="p-2 rounded-xl bg-amber-500/15 border border-amber-500/40 text-[11px] text-amber-200 flex items-start gap-2">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-400" />
                    <span>{peerError}</span>
                </div>
            )}

            <div className={focusOther ? `relative ${isSpotlight ? 'flex-1 min-h-[280px]' : ''}` : 'grid grid-cols-2 gap-2'}>
                {/* Zdalny uczestnik */}
                <div
                    className={`relative rounded-xl overflow-hidden border ${
                        isLight ? 'bg-slate-900 border-slate-200' : 'bg-slate-950 border-slate-800'
                    } ${focusOther && isSpotlight ? 'h-full w-full' : 'aspect-video w-full'}`}
                >
                    <video
                        ref={remoteVideoRef}
                        autoPlay
                        playsInline
                        muted
                        className={`w-full h-full object-cover transition-opacity ${
                            remoteCameraOn ? 'opacity-100' : 'opacity-0 pointer-events-none'
                        }`}
                    />
                    <audio ref={remoteAudioRef} autoPlay playsInline />

                    {!remoteCameraOn && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center p-2 text-center">
                            <div className={`${isSpotlight ? 'h-16 w-16 text-lg' : 'h-10 w-10 text-xs'} rounded-full bg-slate-800 flex items-center justify-center font-bold text-slate-200 mb-1.5 ring-2 ring-slate-700`}>
                                {otherName.slice(0, 2).toUpperCase()}
                            </div>
                            <p className={`${isSpotlight ? 'text-sm' : 'text-[11px]'} font-semibold text-slate-200 truncate max-w-full`}>
                                {otherName}
                            </p>
                            <p className="text-[10px] text-slate-400">
                                {otherPeer ? (remoteMicOn ? 'Tylko głos aktywny' : 'Kamera wyłączona') : 'Poza klasą'}
                            </p>
                        </div>
                    )}

                    <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between gap-1">
                        <span className="px-2 py-0.5 rounded-md bg-slate-950/80 backdrop-blur-xs text-[10px] font-bold text-slate-100 truncate">
                            {otherName.split(' ')[0]}
                        </span>
                        <div className="flex items-center gap-1">
                            {remoteMicOn && (
                                <span className="p-1 rounded-md bg-emerald-500/90 text-white" title="Mikrofon aktywny">
                                    <Radio className="h-2.5 w-2.5" />
                                </span>
                            )}
                            <button
                                type="button"
                                onClick={toggleRemoteMute}
                                className="p-1 rounded-md bg-slate-950/80 text-slate-200 hover:text-white"
                                title={remoteMutedLocal ? 'Odcisz rozmówcę' : 'Wycisz rozmówcę'}
                            >
                                {remoteMutedLocal ? <VolumeX className="h-3 w-3 text-rose-400" /> : <Volume2 className="h-3 w-3" />}
                            </button>
                        </div>
                    </div>
                </div>

                {/* Twój lokalny podgląd (ukrywany wg ustawień lub w mini rogu w trybie skupienia) */}
                {showSelfPreview && (
                    <div
                        className={
                            focusOther
                                ? `absolute top-2 right-2 ${
                                      isSpotlight ? 'w-36 sm:w-44' : 'w-20 sm:w-24'
                                  } aspect-video rounded-lg bg-slate-950 border border-slate-700/90 overflow-hidden shadow-lg z-10`
                                : 'relative aspect-video rounded-xl bg-slate-950 border border-slate-800 overflow-hidden'
                        }
                    >
                        <video
                            ref={localVideoRef}
                            autoPlay
                            muted
                            playsInline
                            className={`w-full h-full object-cover ${mirrorSelf ? 'scale-x-[-1]' : ''} transition-opacity ${
                                cameraActive ? 'opacity-100' : 'opacity-0 pointer-events-none'
                            }`}
                        />
                        {!cameraActive && (
                            <div className="absolute inset-0 flex flex-col items-center justify-center p-1 text-center">
                                <VideoOff className="h-4 w-4 text-slate-500 mb-0.5" />
                                {!focusOther && <p className="text-[10px] font-semibold text-slate-300">Ty ({myName.split(' ')[0]})</p>}
                            </div>
                        )}

                        <div className="absolute bottom-1 left-1 right-1 flex items-center justify-between gap-1">
                            <span className="px-1 py-0.5 rounded bg-slate-950/80 text-[8px] font-bold text-slate-200">
                                Ty
                            </span>
                            {micActive && (
                                <div className="flex items-center gap-0.5 px-1 py-0.5 rounded bg-emerald-600/85">
                                    <Mic className="h-2 w-2 text-white" />
                                    <div className="w-4 h-1 bg-emerald-950 rounded-full overflow-hidden">
                                        <div
                                            className="h-full bg-white transition-all duration-75"
                                            style={{ width: `${Math.max(15, localAudioLevel)}%` }}
                                        />
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>

            {autoplayBlocked && (
                <button
                    type="button"
                    onClick={unlockAudio}
                    className="w-full py-1.5 px-3 rounded-xl bg-amber-500/20 border border-amber-500/40 text-[11px] font-bold text-amber-200 hover:bg-amber-500/30 flex items-center justify-center gap-1.5"
                >
                    <PhoneCall className="h-3.5 w-3.5" />
                    Kliknij, aby włączyć dźwięk rozmówcy
                </button>
            )}

            {mediaError && (
                <div className="p-2 rounded-xl bg-rose-500/15 border border-rose-500/40 text-[11px] text-rose-300 flex items-start gap-2">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                    <span>{mediaError}</span>
                </div>
            )}

            <div className="grid grid-cols-2 gap-2">
                <Button
                    size="sm"
                    variant={cameraActive ? 'danger' : 'outline'}
                    className={!cameraActive && !isLight ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700' : ''}
                    onClick={() => toggleMedia(!cameraActive, micActive)}
                    icon={cameraActive ? <VideoOff className="h-3.5 w-3.5" /> : <Video className="h-3.5 w-3.5" />}
                >
                    {cameraActive ? 'Wyłącz kamerę' : 'Kamera'}
                </Button>
                <Button
                    size="sm"
                    variant={micActive ? 'success' : 'outline'}
                    className={!micActive && !isLight ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700' : ''}
                    onClick={() => toggleMedia(cameraActive, !micActive)}
                    icon={micActive ? <Mic className="h-3.5 w-3.5" /> : <MicOff className="h-3.5 w-3.5" />}
                >
                    {micActive ? 'Mikrofon wł.' : 'Mikrofon'}
                </Button>
            </div>
        </div>
    );
}
