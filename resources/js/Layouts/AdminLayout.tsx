import { Link, usePage } from '@inertiajs/react';
import {
    Activity,
    ArrowLeft,
    BookMarked,
    CalendarCheck,
    Flag,
    LayoutDashboard,
    LogOut,
    Megaphone,
    Menu,
    MessageSquareWarning,
    Moon,
    Settings,
    ShieldCheck,
    Sun,
    Users,
    UserCheck,
    X,
} from 'lucide-react';
import { ReactNode, useState } from 'react';
import { usePreferences } from '@/hooks/usePreferences';
import { PageProps } from '@/types';
import { BrandLogo } from '@/Components/BrandLogo';
import { Avatar } from '@/Components/ui/Avatar';
import { Badge } from '@/Components/ui/Badge';
import { ToastContainer } from '@/Components/ui/ToastContainer';

export function AdminLayout({ title, children }: { title?: string; children: ReactNode }) {
    const { auth } = usePage<PageProps>().props;
    const user = auth.user!;
    const currentUrl = usePage().url;
    const [open, setOpen] = useState(false);
    const { preferences, isDark, updatePreferences } = usePreferences();

    const hasPerm = (perm: string) => user.permissions.includes(perm);

    const links = [
        { label: 'Dashboard', href: route('admin.dashboard'), icon: LayoutDashboard, match: '/admin', exact: true, show: true },
        { label: 'Użytkownicy', href: route('admin.users.index'), icon: Users, match: '/admin/users', show: hasPerm('users.view') },
        { label: 'Korepetytorzy', href: route('admin.tutors.index'), icon: UserCheck, match: '/admin/tutors', show: hasPerm('tutors.manage') },
        { label: 'Rezerwacje', href: route('admin.bookings.index'), icon: CalendarCheck, match: '/admin/bookings', show: hasPerm('bookings.manage') },
        { label: 'Społeczność', href: route('admin.community.index'), icon: MessageSquareWarning, match: '/admin/community', show: hasPerm('community.moderate') },
        { label: 'Kategorie i przedmioty', href: route('admin.subjects.index'), icon: BookMarked, match: '/admin/subjects', show: hasPerm('subjects.manage') },
        { label: 'Zgłoszenia', href: route('admin.reports.index'), icon: Flag, match: '/admin/reports', show: hasPerm('reports.manage') },
        { label: 'Dziennik aktywności', href: route('admin.logs.index'), icon: Activity, match: '/admin/logs', show: hasPerm('logs.view') },
        { label: 'Reklamy i banery', href: route('admin.ads.index'), icon: Megaphone, match: '/admin/ads', show: hasPerm('settings.manage') },
        { label: 'Ustawienia platformy', href: route('admin.settings.index'), icon: Settings, match: '/admin/settings', show: hasPerm('settings.manage') },
    ].filter((item) => item.show);

    const roleLabel = user.roles.includes('super_admin')
        ? 'Super Admin'
        : user.roles.includes('admin')
          ? 'Administrator'
          : 'Moderator';

    const sidebar = (
        <div className="flex flex-col h-full bg-[#0F172A] text-slate-200">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800">
                <Link href={route('admin.dashboard')}>
                    <BrandLogo dark />
                </Link>
                <button type="button" onClick={() => setOpen(false)} className="lg:hidden p-1.5 text-slate-400 hover:text-white">
                    <X className="h-5 w-5" />
                </button>
            </div>

            <div className="px-4 pt-4">
                <div className="px-3 py-2 rounded-xl bg-slate-800/80 border border-slate-700/80 flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                        <ShieldCheck className="h-3.5 w-3.5 text-[#10B981]" />
                        {roleLabel}
                    </span>
                    <Badge variant="secondary">Admin</Badge>
                </div>
            </div>

            <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
                {links.map((item) => {
                    const isActive = item.exact
                        ? currentUrl === '/admin'
                        : currentUrl.startsWith(item.match);
                    const Icon = item.icon;
                    return (
                        <Link
                            key={item.label}
                            href={item.href}
                            onClick={() => setOpen(false)}
                            className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                                isActive
                                    ? 'bg-[#2563EB] text-white shadow-xs'
                                    : 'text-slate-400 hover:text-white hover:bg-slate-800/70'
                            }`}
                        >
                            <Icon className="h-4 w-4 shrink-0" />
                            {item.label}
                        </Link>
                    );
                })}
            </nav>

            <div className="p-4 border-t border-slate-800 space-y-2.5">
                <Link
                    href={route('student.dashboard')}
                    className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
                >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Powrót do aplikacji
                </Link>

                <div className="flex items-center gap-2.5 px-1 pt-1">
                    <Avatar name={user.name} src={user.avatar_url} size="sm" />
                    <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-white truncate">{user.name}</p>
                        <p className="text-[11px] text-slate-400 truncate">{user.email}</p>
                    </div>
                    <Link
                        href={route('logout')}
                        method="post"
                        as="button"
                        title="Wyloguj się"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800"
                    >
                        <LogOut className="h-4 w-4" />
                    </Link>
                </div>
            </div>
        </div>
    );

    return (
        <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex">
            <aside className="hidden lg:block w-68 shrink-0 sticky top-0 h-screen">
                {sidebar}
            </aside>

            {open && (
                <div className="fixed inset-0 z-50 lg:hidden flex">
                    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs" onClick={() => setOpen(false)} />
                    <aside className="relative w-72 max-w-[85vw] h-full z-10">{sidebar}</aside>
                </div>
            )}

            <div className="flex-1 flex flex-col min-w-0">
                <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={() => setOpen(true)}
                            className="lg:hidden p-2 rounded-xl border border-slate-200 text-[#0F172A]"
                        >
                            <Menu className="h-5 w-5" />
                        </button>
                        <h1 className="text-lg font-extrabold text-[#0F172A]">{title || 'Centrum Zarządzania'}</h1>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => updatePreferences({ locale: preferences.locale === 'pl' ? 'en' : 'pl' })}
                            className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-[#64748B] hover:text-[#0F172A] uppercase"
                        >
                            {preferences.locale.toUpperCase()}
                        </button>
                        <button
                            type="button"
                            onClick={() => updatePreferences({ theme: isDark ? 'light' : 'dark' })}
                            className="p-2 rounded-xl border border-slate-200 bg-white text-[#64748B] hover:text-[#0F172A]"
                            aria-label="Motyw"
                        >
                            {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
                        </button>
                        <span className="text-xs font-medium text-[#64748B] hidden sm:inline">
                            KorkiOdUcznia.pl • Panel Administracyjny
                        </span>
                    </div>
                </header>

                <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
                    {children}
                </main>
            </div>

            <ToastContainer />
        </div>
    );
}
