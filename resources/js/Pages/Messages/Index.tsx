import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    AlertTriangle,
    Ban,
    Check,
    CheckCheck,
    ExternalLink,
    Flag,
    Inbox,
    MailQuestion,
    MessageSquare,
    Paperclip,
    Search,
    Send,
    ShieldAlert,
    ShieldCheck,
} from 'lucide-react';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { csrfFetch } from '@/lib/csrf';
import { AppLayout } from '@/Layouts/AppLayout';
import { Avatar } from '@/Components/ui/Avatar';
import { Button } from '@/Components/ui/Button';
import { EmptyState } from '@/Components/ui/EmptyState';
import { Select, Textarea } from '@/Components/ui/Input';
import { Modal } from '@/Components/ui/Modal';

interface ConversationItem {
    id: number;
    other_id: number | null;
    other_name: string;
    other_avatar: string | null;
    other_is_tutor: boolean;
    folder: 'inbox' | 'requests' | 'spam';
    is_accepted: boolean;
    spam_reason: string | null;
    last_message: string;
    last_at: string;
    unread_count: number;
    is_blocked: boolean;
    blocked_by_me: boolean;
}

interface MessageItem {
    id: number;
    sender_id: number;
    sender_name: string;
    body: string | null;
    attachment_name: string | null;
    attachment_url: string | null;
    read_at: string | null;
    created_at: string;
    is_mine: boolean;
}

export default function MessagesIndex({
    conversations,
    activeFolder,
    folderCounts,
    search,
    activeConversation,
    messages,
}: {
    conversations: ConversationItem[];
    activeFolder: 'inbox' | 'requests' | 'spam';
    folderCounts: { inbox: number; requests: number; spam: number };
    search: string;
    activeConversation: {
        id: number;
        other_id: number | null;
        other_name: string;
        other_avatar: string | null;
        other_is_tutor: boolean;
        folder: 'inbox' | 'requests' | 'spam';
        is_accepted: boolean;
        initiated_by_me: boolean;
        spam_reason: string | null;
        is_blocked: boolean;
        blocked_by_me: boolean;
    } | null;
    messages: MessageItem[];
}) {
    const [liveMessages, setLiveMessages] = useState<MessageItem[]>(messages);
    const [otherTyping, setOtherTyping] = useState(false);
    const [newlyReadIds, setNewlyReadIds] = useState<Set<number>>(new Set());
    const [sendingInstant, setSendingInstant] = useState(false);

    const [reportMessageId, setReportMessageId] = useState<number | null>(null);
    const [searchTerm, setSearchTerm] = useState(search ?? '');
    const lastTypingSentAt = useRef<number>(0);
    const prevReadMap = useRef<Map<number, string | null>>(new Map());
    const threadEndRef = useRef<HTMLDivElement | null>(null);

    const form = useForm<{ body: string; attachment: File | null }>({
        body: '',
        attachment: null,
    });

    const reportForm = useForm({
        reportable_type: 'message',
        reportable_id: 0,
        reason: 'Nieodpowiednia wiadomość',
        details: '',
    });

    useEffect(() => {
        setLiveMessages(messages);
        const map = new Map<number, string | null>();
        messages.forEach((m) => map.set(m.id, m.read_at));
        prevReadMap.current = map;
        setOtherTyping(false);
    }, [messages, activeConversation?.id]);

    // Live polling co 4s bez przeładowania strony (wiadomości, status przeczytania + wskaźnik pisania)
    useEffect(() => {
        if (!activeConversation) return;

        let inFlight = false;
        const interval = setInterval(async () => {
            if (document.hidden || inFlight) return;
            inFlight = true;
            try {
                const res = await fetch(route('messages.live', activeConversation.id), {
                    headers: { Accept: 'application/json' },
                    credentials: 'same-origin',
                });
                if (!res.ok) return;
                const data = await res.json();
                const incoming: MessageItem[] = data.messages ?? [];

                const justRead = new Set<number>();
                incoming.forEach((m) => {
                    const prevRead = prevReadMap.current.get(m.id);
                    if (m.is_mine && prevRead === null && m.read_at !== null) {
                        justRead.add(m.id);
                    }
                    prevReadMap.current.set(m.id, m.read_at);
                });

                if (justRead.size > 0) {
                    setNewlyReadIds((prev) => new Set([...prev, ...justRead]));
                }

                setLiveMessages(incoming);
                setOtherTyping(Boolean(data.other_typing));
            } catch {
                // ignore transient network blip
            } finally {
                inFlight = false;
            }
        }, 4000);

        return () => clearInterval(interval);
    }, [activeConversation?.id]);

    useEffect(() => {
        threadEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }, [liveMessages.length, otherTyping]);

    function notifyTyping(value: string) {
        form.setData('body', value);
        if (!activeConversation || activeConversation.is_blocked || !value.trim()) return;

        const now = Date.now();
        if (now - lastTypingSentAt.current < 2000) return;
        lastTypingSentAt.current = now;

        csrfFetch(route('messages.typing', activeConversation.id), {
            method: 'POST',
            headers: {
                Accept: 'application/json',
            },
        }).catch(() => {});
    }

    function switchFolder(folder: 'inbox' | 'requests' | 'spam') {
        router.get(route('messages.index'), { folder, search: searchTerm || undefined });
    }

    function submitSearch(e: FormEvent) {
        e.preventDefault();
        router.get(route('messages.index'), { folder: activeFolder, search: searchTerm || undefined }, { preserveState: true });
    }

    async function sendMessage(e: FormEvent) {
        e.preventDefault();
        if (!activeConversation) return;

        // Jeśli wysyłamy załącznik — użyj Inertia FormData; dla tekstu wyślij natychmiastowo przez JSON bez odświeżania strony
        if (form.data.attachment) {
            form.post(route('messages.store', activeConversation.id), {
                forceFormData: true,
                preserveScroll: true,
                onSuccess: () => form.reset(),
            });
            return;
        }

        if (!form.data.body.trim()) return;
        setSendingInstant(true);

        try {
            const res = await csrfFetch(route('messages.store', activeConversation.id), {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                },
                body: JSON.stringify({ body: form.data.body }),
            });
            if (res.ok) {
                const payload = await res.json();
                if (payload.message) {
                    setLiveMessages((prev) => [...prev, payload.message]);
                    prevReadMap.current.set(payload.message.id, null);
                }
                form.reset('body');
            }
        } finally {
            setSendingInstant(false);
        }
    }

    function submitReport(e: FormEvent) {
        e.preventDefault();
        reportForm.post(route('reports.store'), {
            onSuccess: () => {
                setReportMessageId(null);
                reportForm.reset('details');
            },
        });
    }

    const tabs = [
        { id: 'inbox' as const, label: 'Odebrane', count: folderCounts.inbox, icon: Inbox },
        { id: 'requests' as const, label: 'Prośby', count: folderCounts.requests, icon: MailQuestion },
        { id: 'spam' as const, label: 'Spam', count: folderCounts.spam, icon: ShieldAlert },
    ];

    return (
        <AppLayout title="Wiadomości prywatne">
            <Head title="Wiadomości" />

            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden grid grid-cols-1 md:grid-cols-3 md:min-h-[620px]">
                {/* Lewy panel: Foldery + wyszukiwarka + lista rozmów */}
                <div className={`border-b md:border-b-0 md:border-r border-slate-200 flex flex-col ${activeConversation ? 'max-h-[280px] md:max-h-none' : ''}`}>
                    <div className="p-2.5 border-b border-slate-100 grid grid-cols-3 gap-1 bg-slate-50/70">
                        {tabs.map((tab) => {
                            const Icon = tab.icon;
                            const active = activeFolder === tab.id;
                            return (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => switchFolder(tab.id)}
                                    className={`flex items-center justify-center gap-1 py-2 px-1.5 rounded-xl text-[11px] font-bold transition-all ${
                                        active
                                            ? 'bg-white text-[#2563EB] shadow-xs border border-slate-200/80'
                                            : 'text-[#64748B] hover:text-[#0F172A]'
                                    }`}
                                >
                                    <Icon className="h-3.5 w-3.5 shrink-0" />
                                    <span>{tab.label}</span>
                                    {tab.count > 0 && (
                                        <span
                                            className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                                                tab.id === 'spam'
                                                    ? 'bg-rose-100 text-rose-700'
                                                    : tab.id === 'requests'
                                                      ? 'bg-amber-100 text-amber-800'
                                                      : 'bg-blue-100 text-[#2563EB]'
                                            }`}
                                        >
                                            {tab.count}
                                        </span>
                                    )}
                                </button>
                            );
                        })}
                    </div>

                    <form onSubmit={submitSearch} className="p-3 border-b border-slate-100 flex gap-1.5">
                        <div className="relative flex-1">
                            <Search className="h-3.5 w-3.5 text-[#64748B] absolute left-3 top-2.5" />
                            <input
                                type="text"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder="Szukaj osoby lub treści..."
                                className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-[#2563EB]"
                            />
                        </div>
                        <Button type="submit" size="sm" variant="outline">OK</Button>
                    </form>

                    <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
                        {conversations.length === 0 ? (
                            <div className="p-6 text-center text-xs text-[#64748B]">
                                {activeFolder === 'requests'
                                    ? 'Brak próśb o kontakt. Wiadomości od nowych osób bez wcześniejszych lekcji pojawią się tutaj.'
                                    : activeFolder === 'spam'
                                      ? 'Folder Spam jest pusty.'
                                      : 'Brak rozmów w folderze Odebrane.'}
                            </div>
                        ) : (
                            conversations.map((c) => {
                                const isActive = activeConversation?.id === c.id;
                                return (
                                    <Link
                                        key={c.id}
                                        href={route('messages.index', { folder: activeFolder, conversation: c.id })}
                                        className={`flex items-center gap-3 p-3.5 transition-colors ${
                                            isActive ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                                        }`}
                                    >
                                        <Avatar name={c.other_name} src={c.other_avatar} size="sm" />
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center justify-between gap-2">
                                                <p className="text-xs font-bold text-[#0F172A] truncate">{c.other_name}</p>
                                                <span className="text-[10px] text-[#64748B] shrink-0">{c.last_at}</span>
                                            </div>
                                            <div className="flex items-center justify-between gap-2 mt-0.5">
                                                <p className="text-xs text-[#64748B] truncate">{c.last_message}</p>
                                                {c.unread_count > 0 && (
                                                    <span className="px-1.5 py-0.5 rounded-full bg-[#2563EB] text-white text-[10px] font-bold">
                                                        {c.unread_count}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </Link>
                                );
                            })
                        )}
                    </div>
                </div>

                {/* Wątek wiadomości */}
                <div className="md:col-span-2 flex flex-col bg-[#F8FAFC]/50">
                    {!activeConversation ? (
                        <div className="flex-1 flex items-center justify-center p-8">
                            <EmptyState
                                icon={<MessageSquare className="h-6 w-6" />}
                                title="Wybierz rozmowę"
                                description="Kliknij wybraną rozmowę po lewej stronie lub napisz do korepetytora z jego profilu."
                            />
                        </div>
                    ) : (
                        <>
                            <div className="p-4 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                                <div className="flex items-center gap-3">
                                    <Avatar name={activeConversation.other_name} src={activeConversation.other_avatar} size="sm" />
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <p className="text-sm font-bold text-[#0F172A]">{activeConversation.other_name}</p>
                                            {activeConversation.other_is_tutor && activeConversation.other_id && (
                                                <Link
                                                    href={route('tutors.show', activeConversation.other_id)}
                                                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2563EB] hover:underline"
                                                >
                                                    Profil korepetytora <ExternalLink className="h-3 w-3" />
                                                </Link>
                                            )}
                                        </div>
                                        <p className="text-[11px] text-[#64748B] inline-flex items-center gap-1">
                                            <ShieldCheck className="h-3 w-3 text-[#10B981]" />
                                            {otherTyping ? (
                                                <span className="text-[#2563EB] font-semibold animate-pulse">Pisze wiadomość...</span>
                                            ) : activeConversation.is_blocked ? (
                                                'Rozmowa zablokowana'
                                            ) : activeConversation.folder === 'requests' ? (
                                                'Prośba o kontakt (brak wcześniejszych lekcji)'
                                            ) : activeConversation.folder === 'spam' ? (
                                                'Oznaczono jako potencjalny spam'
                                            ) : (
                                                'Live czat aktywny'
                                            )}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-1.5">
                                    {activeConversation.folder !== 'spam' && (
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            className="text-amber-700 hover:bg-amber-50"
                                            icon={<ShieldAlert className="h-3.5 w-3.5" />}
                                            onClick={() => router.post(route('messages.mark-spam', activeConversation.id), {}, { preserveScroll: true })}
                                        >
                                            Spam
                                        </Button>
                                    )}
                                    <Button
                                        size="sm"
                                        variant={activeConversation.is_blocked ? 'outline' : 'ghost'}
                                        className="text-rose-600"
                                        icon={<Ban className="h-3.5 w-3.5" />}
                                        onClick={() => router.post(route('messages.block', activeConversation.id), {}, { preserveScroll: true })}
                                    >
                                        {activeConversation.is_blocked
                                            ? activeConversation.blocked_by_me
                                                ? 'Odblokuj'
                                                : 'Zablokowano'
                                            : 'Zablokuj'}
                                    </Button>
                                </div>
                            </div>

                            {activeConversation.folder === 'requests' && !activeConversation.initiated_by_me && (
                                <div className="p-3.5 bg-amber-50 border-b border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fade-in">
                                    <div className="flex items-start gap-2.5 text-xs text-amber-900">
                                        <MailQuestion className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                                        <div>
                                            <p className="font-bold">Prośba o wiadomość</p>
                                            <p>Nie rozmawialiście wcześniej ani nie mieliście wspólnych korepetycji. Czy chcesz przenieść ten wątek do Odebranych?</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2 shrink-0">
                                        <Button
                                            size="sm"
                                            variant="success"
                                            onClick={() => router.post(route('messages.accept', activeConversation.id))}
                                        >
                                            Akceptuj
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() => router.post(route('messages.mark-spam', activeConversation.id))}
                                        >
                                            To spam
                                        </Button>
                                    </div>
                                </div>
                            )}

                            {activeConversation.folder === 'spam' && (
                                <div className="p-3.5 bg-rose-50 border-b border-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fade-in">
                                    <div className="flex items-start gap-2.5 text-xs text-rose-900">
                                        <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                                        <div>
                                            <p className="font-bold">Filtr anty-spam</p>
                                            <p>{activeConversation.spam_reason || 'Wątek został odfiltrowany jako potencjalny spam.'}</p>
                                        </div>
                                    </div>
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        className="shrink-0"
                                        onClick={() => router.post(route('messages.not-spam', activeConversation.id))}
                                    >
                                        To nie spam — przenieś do Odebranych
                                    </Button>
                                </div>
                            )}

                            <div className="flex-1 p-4 space-y-3 overflow-y-auto max-h-[420px]">
                                {liveMessages.map((m) => (
                                    <div key={m.id} className={`flex ${m.is_mine ? 'justify-end' : 'justify-start'} animate-message-in`}>
                                        <div
                                            className={`group max-w-[78%] rounded-2xl px-4 py-2.5 text-sm shadow-xs ${
                                                m.is_mine
                                                    ? 'bg-[#2563EB] text-white rounded-br-xs'
                                                    : 'bg-white border border-slate-200 text-[#0F172A] rounded-bl-xs'
                                            }`}
                                        >
                                            {m.body && <p className="whitespace-pre-line leading-relaxed">{m.body}</p>}
                                            {m.attachment_url && (
                                                <a
                                                    href={m.attachment_url}
                                                    className={`mt-1.5 inline-flex items-center gap-1.5 text-xs underline ${
                                                        m.is_mine ? 'text-blue-100' : 'text-[#2563EB]'
                                                    }`}
                                                >
                                                    <Paperclip className="h-3.5 w-3.5" />
                                                    {m.attachment_name}
                                                </a>
                                            )}
                                            <div className={`flex items-center justify-end gap-1.5 mt-1 text-[10px] ${m.is_mine ? 'text-blue-100' : 'text-[#64748B]'}`}>
                                                <span>{m.created_at}</span>
                                                {m.is_mine && (
                                                    m.read_at ? (
                                                        <span
                                                            className={`inline-flex items-center gap-0.5 text-sky-200 font-semibold ${
                                                                newlyReadIds.has(m.id) ? 'animate-read-pop' : ''
                                                            }`}
                                                            title={`Odczytano o ${m.read_at}`}
                                                        >
                                                            <CheckCheck className="h-3.5 w-3.5" />
                                                            <span>Odczytano {m.read_at}</span>
                                                        </span>
                                                    ) : (
                                                        <Check className="h-3 w-3 opacity-80" />
                                                    )
                                                )}
                                                {!m.is_mine && (
                                                    <button
                                                        type="button"
                                                        title="Zgłoś wiadomość"
                                                        onClick={() => {
                                                            setReportMessageId(m.id);
                                                            reportForm.setData('reportable_id', m.id);
                                                        }}
                                                        className="opacity-60 hover:opacity-100 hover:text-rose-600 ml-1"
                                                    >
                                                        <Flag className="h-3 w-3" />
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ))}

                                {/* Animowana bańka pisania ("typing...") */}
                                {otherTyping && (
                                    <div className="flex justify-start animate-message-in">
                                        <div className="bg-white border border-slate-200 rounded-2xl rounded-bl-xs px-4 py-3 shadow-xs flex items-center gap-1.5">
                                            <span className="h-2 w-2 rounded-full bg-slate-400 animate-typing-dot" style={{ animationDelay: '0ms' }} />
                                            <span className="h-2 w-2 rounded-full bg-slate-400 animate-typing-dot" style={{ animationDelay: '180ms' }} />
                                            <span className="h-2 w-2 rounded-full bg-slate-400 animate-typing-dot" style={{ animationDelay: '360ms' }} />
                                        </div>
                                    </div>
                                )}

                                <div ref={threadEndRef} />
                            </div>

                            {activeConversation.is_blocked ? (
                                <div className="p-4 bg-rose-50 border-t border-rose-200 text-center text-xs text-rose-800">
                                    Wysyłanie wiadomości w tej rozmowie zostało zablokowane.
                                </div>
                            ) : (
                                <form onSubmit={sendMessage} className="p-3 bg-white border-t border-slate-200 flex items-end gap-2">
                                    <label className="p-2.5 rounded-xl border border-slate-200 text-[#64748B] hover:text-[#0F172A] hover:bg-slate-50 cursor-pointer shrink-0" title="Dodaj załącznik (max 5 MB)">
                                        <Paperclip className="h-4 w-4" />
                                        <input
                                            type="file"
                                            className="hidden"
                                            onChange={(e) => form.setData('attachment', e.target.files?.[0] ?? null)}
                                        />
                                    </label>
                                    <div className="flex-1">
                                        {form.data.attachment && (
                                            <p className="text-[11px] text-[#2563EB] mb-1 font-medium">
                                                Załącznik: {form.data.attachment.name}
                                            </p>
                                        )}
                                        <input
                                            type="text"
                                            value={form.data.body}
                                            onChange={(e) => notifyTyping(e.target.value)}
                                            placeholder="Napisz wiadomość..."
                                            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#2563EB]"
                                        />
                                        {form.errors.body && <p className="text-xs text-rose-600 mt-1">{form.errors.body}</p>}
                                        {form.errors.attachment && <p className="text-xs text-rose-600 mt-1">{form.errors.attachment}</p>}
                                    </div>
                                    <Button type="submit" loading={form.processing || sendingInstant} icon={<Send className="h-4 w-4" />}>
                                        Wyślij
                                    </Button>
                                </form>
                            )}
                        </>
                    )}
                </div>
            </div>

            <Modal open={reportMessageId !== null} onClose={() => setReportMessageId(null)} title="Zgłoś wiadomość do moderacji">
                <form onSubmit={submitReport} className="space-y-4">
                    <Select
                        label="Powód"
                        value={reportForm.data.reason}
                        onChange={(e) => reportForm.setData('reason', e.target.value)}
                    >
                        <option value="Nieodpowiednia wiadomość">Nieodpowiednia wiadomość / wulgaryzmy</option>
                        <option value="Spam lub niechciana reklama">Spam lub niechciana reklama</option>
                        <option value="Próba wyłudzenia lub zagrożenie bezpieczeństwa">Zagrożenie bezpieczeństwa</option>
                    </Select>
                    <Textarea
                        label="Dodatkowy opis"
                        value={reportForm.data.details}
                        onChange={(e) => reportForm.setData('details', e.target.value)}
                        required
                    />
                    <div className="flex justify-end gap-2">
                        <Button type="button" variant="ghost" onClick={() => setReportMessageId(null)}>Anuluj</Button>
                        <Button type="submit" variant="danger" loading={reportForm.processing}>Wyślij zgłoszenie</Button>
                    </div>
                </form>
            </Modal>
        </AppLayout>
    );
}
