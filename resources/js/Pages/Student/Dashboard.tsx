import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    Award,
    Bell,
    BookOpen,
    Calendar,
    CheckCircle2,
    Clock,
    HelpCircle,
    MessageSquare,
    Search,
    Video,
} from 'lucide-react';
import { AppLayout } from '@/Layouts/AppLayout';
import { PageProps, TutorCardItem } from '@/types';
import { Avatar } from '@/Components/ui/Avatar';
import { Badge } from '@/Components/ui/Badge';
import { Button } from '@/Components/ui/Button';
import { Card, CardHeader } from '@/Components/ui/Card';
import { TutorCard } from '@/Components/ui/TutorCard';
import { UserBadgePill } from '@/Components/ui/UserBadgePill';
import { AdSlot } from '@/Components/AdSlot';

interface BookingSummary {
    id: number;
    booking_code: string;
    tutor_name: string;
    tutor_avatar: string | null;
    subject_name: string;
    scheduled_start_at: string;
    duration_minutes: number;
    status: string;
    topic: string | null;
    classroom_token: string;
    can_enter_classroom: boolean;
}

export default function StudentDashboard({
    nextLesson,
    recentActivity,
    recommendedTutors,
    recentConversations,
    notifications,
    stats,
}: {
    nextLesson: BookingSummary | null;
    recentActivity: { id: number; description: string; created_at: string }[];
    recommendedTutors: TutorCardItem[];
    recentConversations: { id: number; other_name: string; other_avatar: string | null; last_body: string; last_at: string | null }[];
    notifications: { id: number; title: string; body: string; action_url: string | null; is_read: boolean; created_at: string }[];
    stats: { upcoming_lessons: number; completed_lessons: number; questions_asked: number; points: number };
}) {
    const { auth } = usePage<PageProps>().props;
    const firstName = auth.user?.name.split(' ')[0] ?? 'Uczniu';

    return (
        <AppLayout mode="student" title="Panel Ucznia">
            <Head title="Panel Ucznia" />

            {/* Powitanie + Statystyki */}
            <div className="mb-7">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h2 className="text-2xl font-extrabold text-[#0F172A]">Cześć, {firstName}!</h2>
                        <p className="text-sm text-[#64748B] mt-0.5">
                            Oto podsumowanie Twojej nauki, najbliższych lekcji oraz aktywności.
                        </p>
                    </div>
                    <div className="flex items-center gap-2.5">
                        <Link href={route('community.create')}>
                            <Button variant="outline" size="sm" icon={<HelpCircle className="h-4 w-4" />}>
                                Zadaj pytanie
                            </Button>
                        </Link>
                        <Link href={route('tutors.index')}>
                            <Button variant="primary" size="sm" icon={<Search className="h-4 w-4" />}>
                                Znajdź korepetytora
                            </Button>
                        </Link>
                    </div>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-5">
                    {[
                        { label: 'Nadchodzące lekcje', value: stats.upcoming_lessons, icon: Calendar, color: 'text-[#2563EB] bg-blue-50' },
                        { label: 'Ukończone lekcje', value: stats.completed_lessons, icon: CheckCircle2, color: 'text-[#10B981] bg-emerald-50' },
                        { label: 'Zadane pytania', value: stats.questions_asked, icon: HelpCircle, color: 'text-[#7C3AED] bg-violet-50' },
                        { label: 'Punkty społeczności', value: stats.points, icon: Award, color: 'text-amber-600 bg-amber-50' },
                    ].map((s) => {
                        const Icon = s.icon;
                        return (
                            <Card key={s.label} padding="sm">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-xs text-[#64748B] font-medium">{s.label}</p>
                                        <p className="text-2xl font-extrabold text-[#0F172A] mt-1">{s.value}</p>
                                    </div>
                                    <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${s.color}`}>
                                        <Icon className="h-5 w-5" />
                                    </div>
                                </div>
                            </Card>
                        );
                    })}
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-6">
                    {/* Najbliższa lekcja */}
                    <Card>
                        <CardHeader
                            title="Najbliższa lekcja"
                            action={
                                <Link href={route('student.lessons')} className="text-xs font-semibold text-[#2563EB] hover:underline">
                                    Wszystkie lekcje →
                                </Link>
                            }
                        />
                        {nextLesson ? (
                            <div className="p-4 rounded-xl bg-blue-50/60 border border-blue-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                <div className="flex items-start gap-3.5">
                                    <Avatar name={nextLesson.tutor_name} src={nextLesson.tutor_avatar} size="md" />
                                    <div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <Badge variant="primary">{nextLesson.subject_name}</Badge>
                                            <Badge variant={nextLesson.status === 'confirmed' ? 'success' : 'warning'}>
                                                {nextLesson.status === 'confirmed' ? 'Potwierdzona' : 'Oczekuje na akceptację'}
                                            </Badge>
                                        </div>
                                        <p className="text-sm font-bold text-[#0F172A] mt-1.5">
                                            {nextLesson.topic || 'Korepetycje indywidualne'}
                                        </p>
                                        <p className="text-xs text-[#64748B] mt-0.5 flex items-center gap-2">
                                            <span>Korepetytor: {nextLesson.tutor_name}</span>
                                            <span>•</span>
                                            <span className="inline-flex items-center gap-1">
                                                <Clock className="h-3 w-3" /> {nextLesson.scheduled_start_at} ({nextLesson.duration_minutes} min)
                                            </span>
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                    {nextLesson.can_enter_classroom && (
                                        <Link href={route('classroom.show', nextLesson.classroom_token)}>
                                            <Button variant="primary" size="sm" icon={<Video className="h-4 w-4" />}>
                                                Wirtualna klasa
                                            </Button>
                                        </Link>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <div className="text-center py-6">
                                <BookOpen className="h-8 w-8 text-slate-300 mx-auto mb-2" />
                                <p className="text-sm font-semibold text-[#0F172A]">Brak zaplanowanych lekcji</p>
                                <p className="text-xs text-[#64748B] mt-1">Znajdź korepetytora i zarezerwuj dogodny termin w kalendarzu.</p>
                                <Link href={route('tutors.index')} className="inline-block mt-3">
                                    <Button size="sm">Przeglądaj korepetytorów</Button>
                                </Link>
                            </div>
                        )}
                    </Card>

                    {/* Polecani korepetytorzy */}
                    <div>
                        <div className="flex items-center justify-between mb-3">
                            <h3 className="text-base font-bold text-[#0F172A]">Polecani korepetytorzy dla Ciebie</h3>
                            <Link href={route('tutors.index')} className="text-xs font-semibold text-[#2563EB] hover:underline inline-flex items-center gap-1">
                                Zobacz więcej <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {recommendedTutors.slice(0, 2).map((tutor) => (
                                <TutorCard key={tutor.id} tutor={tutor} />
                            ))}
                        </div>
                    </div>
                </div>

                {/* Prawa kolumna: Odznaki, Wiadomości, Powiadomienia, Ostatnia aktywność */}
                <div className="space-y-6">
                    <Card>
                        <CardHeader
                            title="Twoje odznaki i osiągnięcia"
                            action={<Award className="h-4 w-4 text-amber-500" />}
                        />
                        {auth.user?.badges && auth.user.badges.length > 0 ? (
                            <div className="flex flex-wrap gap-1.5">
                                {auth.user.badges.map((b) => (
                                    <UserBadgePill key={b.id} badge={b} />
                                ))}
                            </div>
                        ) : (
                            <p className="text-xs text-[#64748B]">
                                Ukończ pierwszą lekcję lub pomóż na forum, aby odblokować swoje pierwsze odznaki!
                            </p>
                        )}
                    </Card>

                    <Card>
                        <CardHeader
                            title="Wiadomości"
                            action={
                                <Link href={route('messages.index')} className="text-xs font-semibold text-[#2563EB] hover:underline">
                                    Skrzynka →
                                </Link>
                            }
                        />
                        {recentConversations.length === 0 ? (
                            <p className="text-xs text-[#64748B]">Nie masz jeszcze żadnych rozmów.</p>
                        ) : (
                            <div className="space-y-3">
                                {recentConversations.map((c) => (
                                    <Link
                                        key={c.id}
                                        href={`${route('messages.index')}?conversation=${c.id}`}
                                        className="flex items-center gap-3 p-2 -mx-2 rounded-xl hover:bg-slate-50 transition-colors"
                                    >
                                        <Avatar name={c.other_name} src={c.other_avatar} size="sm" />
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center justify-between gap-2">
                                                <p className="text-xs font-bold text-[#0F172A] truncate">{c.other_name}</p>
                                                <span className="text-[10px] text-[#64748B] shrink-0">{c.last_at}</span>
                                            </div>
                                            <p className="text-xs text-[#64748B] truncate mt-0.5">{c.last_body}</p>
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        )}
                    </Card>

                    <Card>
                        <CardHeader
                            title="Powiadomienia"
                            action={<Bell className="h-4 w-4 text-[#64748B]" />}
                        />
                        {notifications.length === 0 ? (
                            <p className="text-xs text-[#64748B]">Brak nowych powiadomień.</p>
                        ) : (
                            <div className="space-y-3">
                                {notifications.map((n) => (
                                    <div key={n.id} className="text-xs pb-2.5 border-b border-slate-100 last:border-0 last:pb-0">
                                        <p className="font-bold text-[#0F172A]">{n.title}</p>
                                        <p className="text-[#64748B] mt-0.5">{n.body}</p>
                                        <span className="text-[10px] text-slate-400">{n.created_at}</span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </Card>

                    <Card>
                        <CardHeader title="Ostatnia aktywność" action={<MessageSquare className="h-4 w-4 text-[#64748B]" />} />
                        {recentActivity.length === 0 ? (
                            <p className="text-xs text-[#64748B]">Brak zapisanej aktywności.</p>
                        ) : (
                            <div className="space-y-2.5">
                                {recentActivity.map((act) => (
                                    <div key={act.id} className="text-xs">
                                        <p className="text-[#0F172A] font-medium">{act.description}</p>
                                        <span className="text-[10px] text-[#64748B]">{act.created_at}</span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </Card>

                    <AdSlot slotKey="student_dashboard" compact />
                </div>
            </div>
        </AppLayout>
    );
}
