import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    Award,
    Calendar,
    Check,
    CheckCircle2,
    Clock,
    ShieldCheck,
    Star,
    Video,
    Wallet,
    X,
} from 'lucide-react';
import { AppLayout } from '@/Layouts/AppLayout';
import { Avatar } from '@/Components/ui/Avatar';
import { Badge } from '@/Components/ui/Badge';
import { Button } from '@/Components/ui/Button';
import { Card, CardHeader } from '@/Components/ui/Card';
import { UserBadgePill } from '@/Components/ui/UserBadgePill';
import { PageProps } from '@/types';

interface TutorBookingItem {
    id: number;
    booking_code: string;
    student_name: string;
    student_avatar: string | null;
    subject_name: string;
    scheduled_start_at: string;
    duration_minutes: number;
    total_price: number;
    status: string;
    topic: string | null;
    classroom_token: string;
}

export default function TutorDashboard({
    tutorProfile,
    pendingBookings,
    upcomingBookings,
    stats,
}: {
    tutorProfile: {
        is_verified: boolean;
        is_visible: boolean;
        is_accepting_students: boolean;
        hourly_rate: number;
        subjects_count: number;
    };
    pendingBookings: TutorBookingItem[];
    upcomingBookings: TutorBookingItem[];
    stats: {
        pending_count: number;
        upcoming_count: number;
        completed_count: number;
        rating_avg: number;
        reviews_count: number;
        estimated_gross: number;
        estimated_net: number;
    };
}) {
    const { auth } = usePage<PageProps>().props;

    return (
        <AppLayout mode="tutor" title="Panel Korepetytora">
            <Head title="Panel Korepetytora" />

            {/* Status profilu i szybkie akcje */}
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                <div className="flex flex-wrap items-center gap-2.5">
                    {tutorProfile.is_verified ? (
                        <Badge variant="success">
                            <ShieldCheck className="h-3.5 w-3.5" /> Profil zweryfikowany
                        </Badge>
                    ) : (
                        <Badge variant="warning">Oczekuje na weryfikację admina</Badge>
                    )}
                    <Badge variant={tutorProfile.is_visible ? 'primary' : 'danger'}>
                        {tutorProfile.is_visible ? 'Widoczny w marketplace' : 'Ukryty przez moderatora'}
                    </Badge>
                    <Badge variant="neutral">Stawka bazowa: {tutorProfile.hourly_rate.toFixed(0)} zł/h</Badge>
                </div>

                <div className="flex items-center gap-2">
                    <Link href={route('tutor.calendar')}>
                        <Button variant="outline" size="sm" icon={<Calendar className="h-4 w-4" />}>
                            Ustaw grafik
                        </Button>
                    </Link>
                    <Link href={route('tutor.profile.edit')}>
                        <Button variant="secondary" size="sm">Edytuj ofertę</Button>
                    </Link>
                </div>
            </div>

            {auth.user?.badges && auth.user.badges.length > 0 && (
                <Card padding="sm" className="mb-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                            <Award className="h-4 w-4 text-amber-500" />
                            <span className="text-xs font-extrabold text-[#0F172A]">Twoje odznaki na profilu:</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                            {auth.user.badges.map((b) => (
                                <UserBadgePill key={b.id} badge={b} />
                            ))}
                        </div>
                    </div>
                </Card>
            )}

            {/* Statystyki */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-7">
                <Card padding="sm">
                    <p className="text-xs text-[#64748B] font-medium">Do potwierdzenia</p>
                    <p className="text-2xl font-extrabold text-[#0F172A] mt-1">{stats.pending_count}</p>
                </Card>
                <Card padding="sm">
                    <p className="text-xs text-[#64748B] font-medium">Nadchodzące lekcje</p>
                    <p className="text-2xl font-extrabold text-[#2563EB] mt-1">{stats.upcoming_count}</p>
                </Card>
                <Card padding="sm">
                    <p className="text-xs text-[#64748B] font-medium">Średnia ocen</p>
                    <p className="text-2xl font-extrabold text-[#0F172A] mt-1 flex items-center gap-1.5">
                        <Star className="h-5 w-5 text-amber-400 fill-amber-400" />
                        {stats.rating_avg > 0 ? stats.rating_avg.toFixed(2) : '—'}
                        <span className="text-xs font-normal text-[#64748B]">({stats.reviews_count})</span>
                    </p>
                </Card>
                <Card padding="sm">
                    <p className="text-xs text-[#64748B] font-medium flex items-center gap-1">
                        <Wallet className="h-3.5 w-3.5 text-[#10B981]" /> Szacowane zarobki (info)
                    </p>
                    <p className="text-2xl font-extrabold text-[#10B981] mt-1">{stats.estimated_net.toFixed(0)} zł</p>
                </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Oczekujące rezerwacje */}
                <Card>
                    <CardHeader
                        title="Nowe prośby o lekcje"
                        description="Potwierdź lub odrzuć terminy zaproponowane przez uczniów."
                        action={
                            <Link href={route('tutor.bookings')} className="text-xs font-semibold text-[#7C3AED] hover:underline">
                                Wszystkie →
                            </Link>
                        }
                    />
                    {pendingBookings.length === 0 ? (
                        <p className="text-sm text-[#64748B] py-4 text-center">Brak oczekujących próśb o rezerwację.</p>
                    ) : (
                        <div className="space-y-3">
                            {pendingBookings.map((b) => (
                                <div key={b.id} className="p-3.5 rounded-xl border border-amber-200 bg-amber-50/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                    <div className="flex items-start gap-3">
                                        <Avatar name={b.student_name} src={b.student_avatar} size="sm" />
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <span className="text-xs font-bold text-[#0F172A]">{b.student_name}</span>
                                                <Badge variant="primary">{b.subject_name}</Badge>
                                            </div>
                                            <p className="text-xs text-[#0F172A] font-medium mt-0.5">{b.topic || 'Korepetycje'}</p>
                                            <p className="text-[11px] text-[#64748B] mt-0.5 flex items-center gap-1">
                                                <Clock className="h-3 w-3" /> {b.scheduled_start_at} ({b.duration_minutes} min) • {b.total_price.toFixed(0)} zł
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-1.5 shrink-0">
                                        <Button
                                            size="sm"
                                            variant="success"
                                            icon={<Check className="h-3.5 w-3.5" />}
                                            onClick={() => router.post(route('bookings.confirm', b.id), {}, { preserveScroll: true })}
                                        >
                                            Akceptuj
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            icon={<X className="h-3.5 w-3.5" />}
                                            onClick={() => router.post(route('bookings.cancel', b.id), { reason: 'Termin nieodpowiedni dla korepetytora' }, { preserveScroll: true })}
                                        >
                                            Odrzuć
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </Card>

                {/* Nadchodzące potwierdzone lekcje */}
                <Card>
                    <CardHeader
                        title="Nadchodzące potwierdzone lekcje"
                        description="Kliknij „Klasa”, aby przejść do tablicy i notatek."
                    />
                    {upcomingBookings.length === 0 ? (
                        <div className="text-center py-6 text-sm text-[#64748B]">
                            <CheckCircle2 className="h-7 w-7 text-slate-300 mx-auto mb-2" />
                            Brak nadchodzących potwierdzonych lekcji.
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {upcomingBookings.map((b) => (
                                <div key={b.id} className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-3">
                                    <div className="flex items-center gap-3 min-w-0">
                                        <Avatar name={b.student_name} src={b.student_avatar} size="sm" />
                                        <div className="min-w-0">
                                            <p className="text-xs font-bold text-[#0F172A] truncate">
                                                {b.student_name} • {b.subject_name}
                                            </p>
                                            <p className="text-[11px] text-[#64748B] truncate">{b.scheduled_start_at} ({b.duration_minutes} min)</p>
                                        </div>
                                    </div>
                                    <Link href={route('classroom.show', b.classroom_token)}>
                                        <Button size="sm" variant="primary" icon={<Video className="h-3.5 w-3.5" />}>
                                            Klasa
                                        </Button>
                                    </Link>
                                </div>
                            ))}
                        </div>
                    )}
                </Card>
            </div>
        </AppLayout>
    );
}
