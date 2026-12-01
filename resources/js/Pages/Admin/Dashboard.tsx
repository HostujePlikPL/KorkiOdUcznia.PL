import { Head, Link } from '@inertiajs/react';
import {
    Activity,
    BookOpen,
    CalendarCheck,
    Flag,
    HelpCircle,
    MessageSquare,
    ShieldAlert,
    UserCheck,
    UserPlus,
    Users,
    Wallet,
    XCircle,
} from 'lucide-react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { Badge } from '@/Components/ui/Badge';
import { Card, CardHeader } from '@/Components/ui/Card';

interface ActivityPoint {
    label: string;
    bookings: number;
    questions: number;
    users: number;
}

export default function AdminDashboard({
    stats,
    activitySeries,
    subjectDistribution,
    recentLogs,
    financeSummary,
}: {
    stats: {
        total_users: number;
        students_count: number;
        tutors_count: number;
        new_users_7d: number;
        total_bookings: number;
        completed_bookings: number;
        cancelled_bookings: number;
        questions_count: number;
        answers_count: number;
        pending_reports: number;
    };
    activitySeries: ActivityPoint[];
    subjectDistribution: { name: string; color: string; count: number }[];
    recentLogs: { id: number; actor_name: string; action: string; description: string; created_at: string }[];
    financeSummary: {
        completed_volume_pln: number;
        commission_percent: number;
        estimated_commission_pln: number;
    } | null;
}) {
    const kpis = [
        { label: 'Łącznie użytkowników', value: stats.total_users, icon: Users, color: 'text-[#2563EB] bg-blue-50' },
        { label: 'Uczniowie', value: stats.students_count, icon: BookOpen, color: 'text-indigo-600 bg-indigo-50' },
        { label: 'Korepetytorzy', value: stats.tutors_count, icon: UserCheck, color: 'text-[#7C3AED] bg-violet-50' },
        { label: 'Nowi (7 dni)', value: stats.new_users_7d, icon: UserPlus, color: 'text-[#10B981] bg-emerald-50' },
        { label: 'Wszystkie rezerwacje', value: stats.total_bookings, icon: CalendarCheck, color: 'text-[#2563EB] bg-blue-50' },
        { label: 'Zakończone lekcje', value: stats.completed_bookings, icon: Activity, color: 'text-[#10B981] bg-emerald-50' },
        { label: 'Anulowane lekcje', value: stats.cancelled_bookings, icon: XCircle, color: 'text-rose-600 bg-rose-50' },
        { label: 'Pytania społeczności', value: stats.questions_count, icon: HelpCircle, color: 'text-amber-600 bg-amber-50' },
        { label: 'Odpowiedzi Q&A', value: stats.answers_count, icon: MessageSquare, color: 'text-sky-600 bg-sky-50' },
        { label: 'Zgłoszenia oczekujące', value: stats.pending_reports, icon: Flag, color: 'text-rose-600 bg-rose-50' },
    ];

    const maxSeriesVal = Math.max(
        1,
        ...activitySeries.map((p) => p.bookings + p.questions + p.users)
    );
    const maxSubjectVal = Math.max(1, ...subjectDistribution.map((s) => s.count));

    return (
        <AdminLayout title="Dashboard Administratora">
            <Head title="Panel Administratora" />

            {/* KPI Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mb-6">
                {kpis.map((k) => {
                    const Icon = k.icon;
                    return (
                        <Card key={k.label} padding="sm">
                            <div className="flex items-start justify-between gap-2">
                                <div>
                                    <p className="text-[11px] font-medium text-[#64748B]">{k.label}</p>
                                    <p className="text-2xl font-extrabold text-[#0F172A] mt-1">{k.value}</p>
                                </div>
                                <div className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${k.color}`}>
                                    <Icon className="h-4 w-4" />
                                </div>
                            </div>
                        </Card>
                    );
                })}
            </div>

            {/* Dane finansowe — widoczne WYŁĄCZNIE dla Administratora / Super Admina (zablokowane dla Moderatora) */}
            {financeSummary ? (
                <Card className="mb-6 bg-slate-900 text-white border-slate-800">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <div className="h-11 w-11 rounded-xl bg-emerald-500/20 text-[#10B981] flex items-center justify-center">
                                <Wallet className="h-5 w-5" />
                            </div>
                            <div>
                                <p className="text-xs font-semibold text-slate-400">
                                    Podsumowanie finansowe (informacyjne — tylko Administrator / Super Admin)
                                </p>
                                <p className="text-sm text-slate-300 mt-0.5">
                                    Wartość zakończonych lekcji: <strong className="text-white">{financeSummary.completed_volume_pln.toFixed(2)} zł</strong> •
                                    Konfiguracyjna prowizja ({financeSummary.commission_percent}%):{' '}
                                    <strong className="text-[#10B981]">{financeSummary.estimated_commission_pln.toFixed(2)} zł</strong>
                                </p>
                            </div>
                        </div>
                        <Link href={route('admin.settings.index')}>
                            <Badge variant="success">Zarządzaj stawkami</Badge>
                        </Link>
                    </div>
                </Card>
            ) : (
                <Card className="mb-6 bg-slate-50 border-slate-200" padding="sm">
                    <div className="flex items-center gap-2.5 text-xs text-[#64748B]">
                        <ShieldAlert className="h-4 w-4 text-[#7C3AED]" />
                        <span>Widok Moderatora: dane finansowe i ustawienia prowizji są ukryte zgodnie z polityką uprawnień.</span>
                    </div>
                </Card>
            )}

            {/* Wykresy */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                <Card>
                    <CardHeader
                        title="Aktywność platformy (ostatnie 7 dni)"
                        description="Ostatnie rezerwacje, nowe pytania oraz rejestracje użytkowników."
                    />
                    <div className="flex items-end justify-between gap-3 h-48 pt-4">
                        {activitySeries.map((pt) => {
                            const total = pt.bookings + pt.questions + pt.users;
                            const heightPct = Math.max(8, Math.round((total / maxSeriesVal) * 100));
                            return (
                                <div key={pt.label} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                                    <div className="w-full max-w-[44px] flex flex-col justify-end h-36 bg-slate-100 rounded-xl overflow-hidden p-1">
                                        <div
                                            className="w-full rounded-lg bg-[#2563EB] transition-all"
                                            style={{ height: `${heightPct}%` }}
                                            title={`Rezerwacje: ${pt.bookings}, Pytania: ${pt.questions}, Nowi: ${pt.users}`}
                                        />
                                    </div>
                                    <div className="text-center">
                                        <p className="text-[11px] font-bold text-[#0F172A]">{total}</p>
                                        <p className="text-[10px] text-[#64748B]">{pt.label}</p>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                    <div className="mt-4 pt-3 border-t border-slate-100 flex justify-between text-[11px] text-[#64748B]">
                        <span>Suma zdarzeń z 7 dni</span>
                        <span>Źródło: tabele `bookings`, `questions`, `users`</span>
                    </div>
                </Card>

                <Card>
                    <CardHeader
                        title="Popularność przedmiotów w rezerwacjach"
                        description="Rozkład rezerwacji według przedmiotów."
                    />
                    <div className="space-y-3.5 mt-2">
                        {subjectDistribution.map((s) => {
                            const widthPct = Math.max(6, Math.round((s.count / maxSubjectVal) * 100));
                            return (
                                <div key={s.name}>
                                    <div className="flex items-center justify-between text-xs mb-1">
                                        <span className="font-semibold text-[#0F172A]">{s.name}</span>
                                        <span className="font-bold text-[#64748B]">{s.count} rezerwacji</span>
                                    </div>
                                    <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                                        <div
                                            className="h-full rounded-full transition-all"
                                            style={{ width: `${widthPct}%`, backgroundColor: s.color }}
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </Card>
            </div>

            {/* Ostatnie logi administracyjne */}
            <Card>
                <CardHeader
                    title="Ostatnie działania administracyjne"
                    action={
                        <Link href={route('admin.logs.index')} className="text-xs font-semibold text-[#2563EB] hover:underline">
                            Pełny dziennik →
                        </Link>
                    }
                />
                {recentLogs.length === 0 ? (
                    <p className="text-xs text-[#64748B]">Brak wpisów w dzienniku.</p>
                ) : (
                    <div className="divide-y divide-slate-100">
                        {recentLogs.map((l) => (
                            <div key={l.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                                <div className="flex items-center gap-2.5">
                                    <Badge variant="neutral">{l.action}</Badge>
                                    <span className="font-semibold text-[#0F172A]">{l.actor_name}:</span>
                                    <span className="text-[#64748B]">{l.description}</span>
                                </div>
                                <span className="text-[11px] text-slate-400">{l.created_at}</span>
                            </div>
                        ))}
                    </div>
                )}
            </Card>
        </AdminLayout>
    );
}
