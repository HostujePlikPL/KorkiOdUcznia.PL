import { Link, router, usePage } from '@inertiajs/react';
import {
    Bell,
    BookOpen,
    Calendar,
    Compass,
    GraduationCap,
    Heart,
    HelpCircle,
    History,
    LayoutDashboard,
    LogOut,
    Menu,
    MessageSquare,
    MessagesSquare,
    Moon,
    Newspaper,
    Search,
    Settings,
    Shield,
    Sparkles,
    Star,
    Sun,
    UserCheck,
    Users,
    Wallet,
    X,
} from 'lucide-react';
import { ReactNode, useEffect, useRef, useState } from 'react';
import { usePreferences } from '@/hooks/usePreferences';
import { PageProps, RecentNotificationItem } from '@/types';
import { BrandLogo } from '@/Components/BrandLogo';
import { Avatar } from '@/Components/ui/Avatar';
import { Badge } from '@/Components/ui/Badge';
import { ToastContainer } from '@/Components/ui/ToastContainer';

interface AppLayoutProps {
    mode?: 'student' | 'tutor';
    title?: string;
    children: ReactNode;
}

export function AppLayout({ mode, title, children }: AppLayoutProps) {
    const { auth } = usePage<PageProps>().props;
    const user = auth.user!;
    const currentUrl = usePage().url;
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [bellOpen, setBellOpen] = useState(false);
    const { preferences, isDark, updatePreferences, t } = usePreferences();

    // Natychmiastowa synchronizacja powiadomień, wiadomości i zleceń bez przeładowania strony
    const [liveStats, setLiveStats] = useState({
        unread_notifications_count: user.unread_notifications_count,
        recent_notifications: user.recent_notifications,
        unread_messages_count: user.unread_messages_count,
        pending_tutor_bookings_count: user.pending_tutor_bookings_count,
        message_requests_count: user.message_requests_count,
    });
    const [liveToast, setLiveToast] = useState<RecentNotificationItem | null>(null);
    const seenNotificationIds = useRef<Set<number>>(new Set(user.recent_notifications.map((n) => n.id)));

    useEffect(() => {
        setLiveStats({
            unread_notifications_count: user.unread_notifications_count,
            recent_notifications: user.recent_notifications,
            unread_messages_count: user.unread_messages_count,
            pending_tutor_bookings_count: user.pending_tutor_bookings_count,
            message_requests_count: user.message_requests_count,
        });
        user.recent_notifications.forEach((n) => seenNotificationIds.current.add(n.id));
    }, [
        user.unread_notifications_count,
        user.unread_messages_count,
        user.pending_tutor_bookings_count,
        user.message_requests_count,
        user.recent_notifications,
    ]);

    useEffect(() => {
        let inFlight = false;
        let isNavigating = false;
        const offStart = router.on('start', () => {
            isNavigating = true;
        });
        const offFinish = router.on('finish', () => {
            isNavigating = false;
        });

        const interval = setInterval(async () => {
            if (document.hidden || inFlight || isNavigating) return;
            inFlight = true;
            try {
                const res = await fetch(route('notifications.live'), {
                    headers: { Accept: 'application/json' },
                    credentials: 'same-origin',
                });
                if (!res.ok) return;
                const payload = await res.json();

                const incomingList: RecentNotificationItem[] = payload.recent_notifications ?? [];
                const newestUnread = incomingList.find((n) => !n.is_read && !seenNotificationIds.current.has(n.id));
                if (newestUnread) {
                    incomingList.forEach((n) => seenNotificationIds.current.add(n.id));
                    setLiveToast(newestUnread);
                    setTimeout(() => {
                        setLiveToast((prev) => (prev?.id === newestUnread.id ? null : prev));
                    }, 6000);
                }

                setLiveStats(payload);
            } catch {
                // Cichy retry przy chwilowym rozłączeniu lokalnym
            } finally {
                inFlight = false;
            }
        }, 15000);

        return () => {
            clearInterval(interval);
            offStart();
            offFinish();
        };
    }, []);

    const activeMode: 'student' | 'tutor' =
        mode ?? (currentUrl.startsWith('/tutor') ? 'tutor' : 'student');

    const studentNav = [
        { label: t('app.studentOverview'), href: route('student.dashboard'), icon: LayoutDashboard, match: '/student/dashboard' },
        { label: t('app.findTutor'), href: route('tutors.index'), icon: Search, match: '/tutors' },
        { label: t('app.myLessons'), href: route('student.lessons'), icon: BookOpen, match: '/student/lessons' },
        {
            label: t('app.messages'),
            href: route('messages.index'),
            icon: MessageSquare,
            match: '/messages',
            badge: liveStats.unread_messages_count + liveStats.message_requests_count,
        },
        { label: t('nav.community'), href: route('community.index'), icon: Compass, match: '/community' },
        { label: t('nav.forum'), href: route('forum.index'), icon: MessagesSquare, match: '/forum' },
        { label: t('nav.blog'), href: route('blog.index'), icon: Newspaper, match: '/blog' },
        { label: t('app.myQuestions'), href: route('student.questions'), icon: HelpCircle, match: '/student/questions' },
        { label: t('app.favorites'), href: route('student.favorites'), icon: Heart, match: '/student/favorites' },
        { label: t('app.history'), href: route('student.history'), icon: History, match: '/student/history' },
        { label: t('app.settings'), href: route('account.settings'), icon: Settings, match: '/settings' },
    ];

    const tutorNav = [
        { label: t('app.studentOverview'), href: route('tutor.dashboard'), icon: LayoutDashboard, match: '/tutor/dashboard' },
        { label: t('app.myProfile'), href: route('tutor.profile.edit'), icon: UserCheck, match: '/tutor/profile' },
        { label: t('app.calendar'), href: route('tutor.calendar'), icon: Calendar, match: '/tutor/calendar' },
        {
            label: t('app.bookings'),
            href: route('tutor.bookings'),
            icon: BookOpen,
            match: '/tutor/bookings',
            badge: liveStats.pending_tutor_bookings_count,
        },
        { label: t('app.students'), href: route('tutor.students'), icon: Users, match: '/tutor/students' },
        {
            label: t('app.messages'),
            href: route('messages.index'),
            icon: MessageSquare,
            match: '/messages',
            badge: liveStats.unread_messages_count + liveStats.message_requests_count,
        },
        { label: t('app.earnings'), href: route('tutor.earnings'), icon: Wallet, match: '/tutor/earnings' },
        { label: t('app.reviews'), href: route('tutor.reviews'), icon: Star, match: '/tutor/reviews' },
        { label: t('nav.forum'), href: route('forum.index'), icon: MessagesSquare, match: '/forum' },
        { label: t('nav.blog'), href: route('blog.index'), icon: Newspaper, match: '/blog' },
        { label: t('app.settings'), href: route('account.settings'), icon: Settings, match: '/settings' },
    ];

    const mobileBottomNav = activeMode === 'tutor'
        ? [
            { label: t('app.studentOverview'), href: route('tutor.dashboard'), icon: LayoutDashboard, match: '/tutor/dashboard' },
            { label: t('app.calendar'), href: route('tutor.calendar'), icon: Calendar, match: '/tutor/calendar' },
            { label: t('app.bookings'), href: route('tutor.bookings'), icon: BookOpen, match: '/tutor/bookings', badge: liveStats.pending_tutor_bookings_count },
            { label: t('app.messages'), href: route('messages.index'), icon: MessageSquare, match: '/messages', badge: liveStats.unread_messages_count + liveStats.message_requests_count },
            { label: t('app.settings'), href: route('account.settings'), icon: Settings, match: '/settings' },
        ]
        : [
            { label: t('app.studentOverview'), href: route('student.dashboard'), icon: LayoutDashboard, match: '/student/dashboard' },
            { label: t('nav.search'), href: route('tutors.index'), icon: Search, match: '/tutors' },
            { label: t('app.myLessons'), href: route('student.lessons'), icon: BookOpen, match: '/student/lessons' },
            { label: t('app.messages'), href: route('messages.index'), icon: MessageSquare, match: '/messages', badge: liveStats.unread_messages_count + liveStats.message_requests_count },
            { label: t('app.settings'), href: route('account.settings'), icon: Settings, match: '/settings' },
        ];

    const navItems = activeMode === 'tutor' ? tutorNav : studentNav;

    const sidebarContent = (
        <div className="flex flex-col h-full">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-100">
                <Link href={route('home')}>
                    <BrandLogo dark={isDark} />
                </Link>
                <button
                    type="button"
                    onClick={() => setSidebarOpen(false)}
                    className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
                >
                    <X className="h-5 w-5" />
                </button>
            </div>

            {(user.can_learn || user.can_teach) && (
                <div className="px-4 pt-4">
                    <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl">
                        {user.can_learn && (
                            <Link
                                href={route('student.dashboard')}
                                className={`flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-semibold rounded-lg transition-all ${
                                    activeMode === 'student'
                                        ? 'bg-white text-[#2563EB] shadow-xs'
                                        : 'text-[#64748B] hover:text-[#0F172A]'
                                }`}
                            >
                                <GraduationCap className="h-3.5 w-3.5" />
                                Uczeń
                            </Link>
                        )}
                        {user.can_teach ? (
                            <Link
                                href={route('tutor.dashboard')}
                                className={`flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-semibold rounded-lg transition-all ${
                                    activeMode === 'tutor'
                                        ? 'bg-white text-[#7C3AED] shadow-xs'
                                        : 'text-[#64748B] hover:text-[#0F172A]'
                                }`}
                            >
                                <UserCheck className="h-3.5 w-3.5" />
                                Korepetytor
                            </Link>
                        ) : (
                            <Link
                                href={route('account.settings')}
                                className="flex items-center justify-center gap-1 py-2 px-2 text-xs font-medium text-[#64748B] hover:text-[#0F172A] rounded-lg"
                                title="Włącz tryb korepetytora w ustawieniach"
                            >
                                + Ucz innych
                            </Link>
                        )}
                    </div>
                </div>
            )}

            <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
                {navItems.map((item) => {
                    const isActive = currentUrl === item.match || currentUrl.startsWith(item.match + '/') || currentUrl.startsWith(item.match + '?');
                    const Icon = item.icon;
                    return (
                        <Link
                            key={item.label}
                            href={item.href}
                            onClick={() => setSidebarOpen(false)}
                            className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                                isActive
                                    ? activeMode === 'tutor'
                                        ? 'bg-violet-50 text-[#7C3AED] font-semibold'
                                        : 'bg-blue-50 text-[#2563EB] font-semibold'
                                    : 'text-[#64748B] hover:text-[#0F172A] hover:bg-slate-50'
                            }`}
                        >
                            <span className="flex items-center gap-3">
                                <Icon className="h-4 w-4 shrink-0" />
                                {item.label}
                            </span>
                            {item.badge !== undefined && item.badge > 0 && (
                                <span className="px-2 py-0.5 text-[11px] font-bold rounded-full bg-[#2563EB] text-white animate-fade-in">
                                    {item.badge}
                                </span>
                            )}
                        </Link>
                    );
                })}

                {user.is_admin_panel && (
                    <div className="pt-4 mt-4 border-t border-slate-100">
                        <Link
                            href={route('admin.dashboard')}
                            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-[#7C3AED] bg-violet-50/70 hover:bg-violet-100/70 transition-colors"
                        >
                            <Shield className="h-4 w-4" />
                            Panel Administratora
                        </Link>
                    </div>
                )}
            </nav>

            <div className="p-4 border-t border-slate-100">
                <div className="flex items-center gap-3 mb-3">
                    <Avatar name={user.name} src={user.avatar_url} size="sm" />
                    <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-[#0F172A] truncate">{user.name}</p>
                        <p className="text-xs text-[#64748B] truncate">{user.points} pkt społeczności</p>
                    </div>
                </div>
                <Link
                    href={route('logout')}
                    method="post"
                    as="button"
                    className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-[#64748B] hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50 transition-colors"
                >
                    <LogOut className="h-3.5 w-3.5" />
                    Wyloguj się
                </Link>
            </div>
        </div>
    );

    return (
        <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex">
            <aside className="hidden lg:block w-68 shrink-0 bg-white border-r border-slate-200/80 sticky top-0 h-screen">
                {sidebarContent}
            </aside>

            {sidebarOpen && (
                <div className="fixed inset-0 z-50 lg:hidden flex">
                    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs" onClick={() => setSidebarOpen(false)} />
                    <aside className="relative w-72 max-w-[85vw] bg-white h-full shadow-2xl z-10">
                        {sidebarContent}
                    </aside>
                </div>
            )}

            <div className="flex-1 flex flex-col min-w-0">
                <header className="sticky top-0 z-30 h-16 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                        <button
                            type="button"
                            onClick={() => setSidebarOpen(true)}
                            className="lg:hidden p-2 rounded-xl border border-slate-200 bg-white text-[#0F172A]"
                            aria-label="Otwórz menu"
                        >
                            <Menu className="h-5 w-5" />
                        </button>
                        {title && <h1 className="text-lg font-extrabold text-[#0F172A] truncate">{title}</h1>}
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => updatePreferences({ locale: preferences.locale === 'pl' ? 'en' : 'pl' })}
                            className="px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-[#64748B] hover:text-[#0F172A] transition-colors uppercase"
                            title={preferences.locale === 'pl' ? 'Switch to English' : 'Przełącz na Polski'}
                        >
                            {preferences.locale.toUpperCase()}
                        </button>
                        <button
                            type="button"
                            onClick={() => updatePreferences({ theme: isDark ? 'light' : 'dark' })}
                            className="p-2.5 rounded-xl border border-slate-200 bg-white text-[#64748B] hover:text-[#0F172A] transition-colors"
                            title={isDark ? t('settings.themeLight') : t('settings.themeDark')}
                            aria-label="Motyw"
                        >
                            {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
                        </button>

                        {user.can_teach && liveStats.pending_tutor_bookings_count > 0 && (
                            <Link
                                href={route('tutor.bookings')}
                                className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-xs font-bold text-amber-800 hover:bg-amber-100 transition-colors animate-fade-in"
                            >
                                <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                                Nowe zlecenie ({liveStats.pending_tutor_bookings_count})
                            </Link>
                        )}

                        {user.is_minor && user.guardian_consent_status === 'pending' && (
                            <Link href={route('account.settings')} className="hidden sm:inline-flex">
                                <Badge variant="warning">Wymagana zgoda opiekuna</Badge>
                            </Link>
                        )}

                        {/* Dzwonek powiadomień z aktualizacją live */}
                        <div className="relative">
                            <button
                                type="button"
                                onClick={() => setBellOpen(!bellOpen)}
                                className="relative p-2.5 rounded-xl border border-slate-200 bg-white text-[#64748B] hover:text-[#0F172A] hover:bg-slate-50 transition-colors"
                                title="Powiadomienia"
                            >
                                <Bell className={`h-4 w-4 ${liveStats.unread_notifications_count > 0 ? 'text-[#2563EB] animate-bell-ring' : ''}`} />
                                {liveStats.unread_notifications_count > 0 && (
                                    <span className="absolute -top-1 -right-1 h-4 min-w-4 px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center animate-read-pop">
                                        {liveStats.unread_notifications_count}
                                    </span>
                                )}
                            </button>

                            {bellOpen && (
                                <>
                                    <div className="fixed inset-0 z-30" onClick={() => setBellOpen(false)} />
                                    <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl border border-slate-200 shadow-xl z-40 overflow-hidden animate-fade-in">
                                        <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                                            <span className="text-xs font-bold text-[#0F172A]">Powiadomienia</span>
                                            {liveStats.unread_notifications_count > 0 && (
                                                <button
                                                    type="button"
                                                    onClick={() => router.post(route('notifications.read-all'), {}, { preserveScroll: true })}
                                                    className="text-[11px] font-semibold text-[#2563EB] hover:underline"
                                                >
                                                    Oznacz jako przeczytane
                                                </button>
                                            )}
                                        </div>
                                        <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                                            {liveStats.recent_notifications.length === 0 ? (
                                                <p className="p-4 text-xs text-[#64748B] text-center">Brak powiadomień.</p>
                                            ) : (
                                                liveStats.recent_notifications.map((n) => (
                                                    <Link
                                                        key={n.id}
                                                        href={n.action_url || route('notifications.index')}
                                                        onClick={() => {
                                                            setBellOpen(false);
                                                            if (!n.is_read) {
                                                                router.post(route('notifications.read', n.id), {}, { preserveScroll: true });
                                                            }
                                                        }}
                                                        className={`block px-4 py-3 hover:bg-slate-50 transition-colors ${!n.is_read ? 'bg-blue-50/40' : ''}`}
                                                    >
                                                        <div className="flex items-center justify-between gap-2">
                                                            <p className="text-xs font-bold text-[#0F172A]">{n.title}</p>
                                                            {!n.is_read && <span className="h-2 w-2 rounded-full bg-[#2563EB] shrink-0" />}
                                                        </div>
                                                        <p className="text-[11px] text-[#64748B] mt-0.5 line-clamp-2">{n.body}</p>
                                                        <span className="text-[10px] text-slate-400 mt-1 block">{n.created_at}</span>
                                                    </Link>
                                                ))
                                            )}
                                        </div>
                                        <Link
                                            href={route('notifications.index')}
                                            onClick={() => setBellOpen(false)}
                                            className="block px-4 py-2.5 text-center text-xs font-semibold text-[#2563EB] bg-slate-50 border-t border-slate-100 hover:bg-slate-100"
                                        >
                                            Zobacz wszystkie powiadomienia
                                        </Link>
                                    </div>
                                </>
                            )}
                        </div>

                        <Link
                            href={route('account.settings')}
                            className="hidden sm:inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition-colors"
                        >
                            <Avatar name={user.name} src={user.avatar_url} size="xs" />
                            <span className="text-xs font-semibold text-[#0F172A]">{user.name.split(' ')[0]}</span>
                        </Link>
                    </div>
                </header>

                <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-24 md:pb-8 max-w-7xl w-full mx-auto">
                    {children}
                </main>
            </div>

            {/* Dolna nawigacja mobilna dla szybkiego dostępu na telefonach */}
            <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-1 pt-1.5 pb-[calc(0.45rem+env(safe-area-inset-bottom))] grid grid-cols-5">
                {mobileBottomNav.map((item) => {
                    const isActive = currentUrl === item.match || currentUrl.startsWith(item.match + '/') || currentUrl.startsWith(item.match + '?');
                    const Icon = item.icon;
                    return (
                        <Link
                            key={item.label}
                            href={item.href}
                            className={`relative flex flex-col items-center justify-center gap-0.5 py-1 rounded-xl text-[10px] font-semibold transition-colors ${
                                isActive
                                    ? activeMode === 'tutor'
                                        ? 'text-[#7C3AED]'
                                        : 'text-[#2563EB]'
                                    : 'text-[#64748B]'
                            }`}
                        >
                            <Icon className="h-4.5 w-4.5" />
                            <span className="truncate max-w-[64px]">{item.label}</span>
                            {item.badge !== undefined && item.badge > 0 && (
                                <span className="absolute top-0.5 right-3 h-4 min-w-4 px-1 rounded-full bg-rose-600 text-white text-[9px] font-bold flex items-center justify-center">
                                    {item.badge}
                                </span>
                            )}
                        </Link>
                    );
                })}
            </nav>

            {/* Natychmiastowy animowany popup powiadomienia bez odświeżania strony */}
            {liveToast && (
                <div className="fixed top-20 right-4 z-50 max-w-sm w-full bg-white rounded-2xl border border-blue-200 shadow-2xl p-4 animate-toast-slide">
                    <div className="flex items-start gap-3">
                        <div className="h-9 w-9 rounded-xl bg-blue-50 text-[#2563EB] flex items-center justify-center shrink-0">
                            <Bell className="h-4 w-4 animate-bell-ring" />
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-xs font-bold text-[#0F172A]">{liveToast.title}</p>
                            <p className="text-xs text-[#64748B] mt-0.5 line-clamp-2">{liveToast.body}</p>
                            {liveToast.action_url && (
                                <Link
                                    href={liveToast.action_url}
                                    onClick={() => setLiveToast(null)}
                                    className="inline-block text-[11px] font-bold text-[#2563EB] hover:underline mt-1.5"
                                >
                                    Otwórz teraz →
                                </Link>
                            )}
                        </div>
                        <button type="button" onClick={() => setLiveToast(null)} className="text-slate-400 hover:text-slate-700">
                            <X className="h-4 w-4" />
                        </button>
                    </div>
                </div>
            )}

            <ToastContainer />
        </div>
    );
}
