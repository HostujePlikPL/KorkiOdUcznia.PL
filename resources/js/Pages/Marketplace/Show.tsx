import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import {
    ArrowLeft,
    Award,
    BookOpen,
    Calendar,
    CheckCircle2,
    Clock,
    Coffee,
    Crown,
    ExternalLink,
    Flag,
    Globe,
    GraduationCap,
    Heart,
    MapPin,
    MessageSquare,
    PlayCircle,
    Send,
    ShieldCheck,
    Sparkles,
    Star,
    Zap,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import { PublicLayout } from '@/Layouts/PublicLayout';
import { PageProps, TutorCardItem, UserBadgeItem } from '@/types';
import { Avatar } from '@/Components/ui/Avatar';
import { Badge } from '@/Components/ui/Badge';
import { Button } from '@/Components/ui/Button';
import { Card, CardHeader } from '@/Components/ui/Card';
import { Input, Select, Textarea } from '@/Components/ui/Input';
import { Modal } from '@/Components/ui/Modal';
import { UserBadgePill, UserBadgeShowcaseCard } from '@/Components/ui/UserBadgePill';

interface TutorDetail extends TutorCardItem {
    badges: UserBadgeItem[];
    points?: number;
    member_since?: string;
    teaching_style: string | null;
    lesson_formats?: string[];
    achievements_highlight?: string | null;
    response_time_minutes?: number;
    break_between_lessons_minutes?: number;
    min_lesson_duration: number;
    max_lesson_duration: number;
    allow_direct_messages: boolean;
    tagline?: string | null;
    cover_url?: string | null;
    accent_color?: string;
    instagram_url?: string | null;
    tiktok_url?: string | null;
    youtube_url?: string | null;
    discord_handle?: string | null;
    website_url?: string | null;
    interests?: string[];
    rating_breakdown?: Record<number, number>;
    availabilities: {
        id: number;
        day_of_week: number | null;
        specific_date: string | null;
        start_time: string;
        end_time: string;
        is_recurring: boolean;
    }[];
    reviews: {
        id: number;
        rating: number;
        comment: string;
        tutor_reply: string | null;
        student_name: string;
        student_avatar: string | null;
        subject_name: string | null;
        created_at: string;
    }[];
}

interface SlotOption {
    date: string;
    day_num: string;
    day_short: string;
    month_label: string;
    date_label: string;
    start_time: string;
    start_iso: string;
    is_taken: boolean;
}

const levelNames: Record<string, string> = {
    szkola_podstawowa: 'Szkoła podstawowa',
    szkola_srednia: 'Szkoła średnia',
    matura_podstawowa: 'Matura podstawowa',
    matura_rozszerzona: 'Matura rozszerzona',
    studia: 'Studia',
};

const shortDayNames: { day: number; label: string }[] = [
    { day: 1, label: 'Pn' },
    { day: 2, label: 'Wt' },
    { day: 3, label: 'Śr' },
    { day: 4, label: 'Cz' },
    { day: 5, label: 'Pt' },
    { day: 6, label: 'Sb' },
    { day: 7, label: 'Nd' },
];

export default function TutorShow({
    tutor,
    upcomingSlots,
}: {
    tutor: TutorDetail;
    upcomingSlots: SlotOption[];
}) {
    const { auth } = usePage<PageProps>().props;
    const [reportOpen, setReportOpen] = useState(false);
    const [messageOpen, setMessageOpen] = useState(false);

    const accent = tutor.accent_color || '#2563EB';

    // Grupowanie slotów po dacie do interaktywnego kalendarza
    const calendarDays = useMemo(() => {
        const grouped = new Map<string, { date: string; day_num: string; day_short: string; date_label: string; slots: SlotOption[] }>();
        for (const s of upcomingSlots) {
            if (!grouped.has(s.date)) {
                grouped.set(s.date, {
                    date: s.date,
                    day_num: s.day_num,
                    day_short: s.day_short,
                    date_label: s.date_label,
                    slots: [],
                });
            }
            grouped.get(s.date)!.slots.push(s);
        }
        return Array.from(grouped.values());
    }, [upcomingSlots]);

    const firstAvailableSlot = upcomingSlots.find((s) => !s.is_taken);
    const [selectedDate, setSelectedDate] = useState<string>(firstAvailableSlot?.date ?? calendarDays[0]?.date ?? '');

    const bookingForm = useForm({
        tutor_id: tutor.id,
        subject_id: tutor.subjects[0]?.id ? String(tutor.subjects[0].id) : '',
        scheduled_start_at: firstAvailableSlot?.start_iso ?? '',
        duration_minutes: 60,
        topic: '',
        student_notes: '',
    });

    const quickMsgForm = useForm({
        recipient_id: tutor.id,
        body: '',
    });

    const reportForm = useForm({
        reportable_type: 'user',
        reportable_id: tutor.id,
        reason: 'Nieodpowiednie treści w profilu',
        details: '',
    });

    const activeDaySlots = useMemo(
        () => calendarDays.find((d) => d.date === selectedDate)?.slots ?? [],
        [calendarDays, selectedDate]
    );

    const selectedSubject = tutor.subjects.find((s) => String(s.id) === String(bookingForm.data.subject_id));
    const hourlyRate = selectedSubject?.price_per_hour ?? tutor.hourly_rate;
    const estimatedPrice = ((hourlyRate * bookingForm.data.duration_minutes) / 60).toFixed(2);
    const totalReviews = Math.max(1, tutor.reviews.length);

    function submitBooking(e: FormEvent) {
        e.preventDefault();
        if (!auth.user) {
            router.visit(route('login'));
            return;
        }
        bookingForm.post(route('bookings.store'));
    }

    function submitQuickMessage(e: FormEvent) {
        e.preventDefault();
        if (!auth.user) {
            router.visit(route('login'));
            return;
        }
        quickMsgForm.post(route('messages.quick-send'), {
            onSuccess: () => {
                setMessageOpen(false);
                quickMsgForm.reset('body');
            },
        });
    }

    function submitReport(e: FormEvent) {
        e.preventDefault();
        reportForm.post(route('reports.store'), {
            onSuccess: () => {
                setReportOpen(false);
                reportForm.reset('details');
            },
        });
    }

    return (
        <PublicLayout>
            <Head title={`${tutor.name} — Profil korepetytora`} />

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <Link href={route('tutors.index')} className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64748B] hover:text-[#0F172A] mb-6">
                    <ArrowLeft className="h-4 w-4" /> Wróć do wyszukiwarki korepetytorów
                </Link>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-7">
                    {/* Lewa kolumna: Wizualny Profil, KPI, Odznaki, Format lekcji, Przedmioty, Grafik, Opinie */}
                    <div className="lg:col-span-2 space-y-6">
                        <Card padding="none" className="overflow-hidden">
                            {/* Spersonalizowany baner w tle */}
                            <div
                                className="h-36 sm:h-44 w-full relative overflow-hidden"
                                style={{
                                    background: tutor.cover_url
                                        ? `url(${tutor.cover_url}) center/cover`
                                        : `radial-gradient(circle at top right, ${accent}38, transparent 55%), linear-gradient(135deg, ${accent}24 0%, #EFF6FF 55%, #F5F3FF 100%)`,
                                }}
                            >
                                <div className="absolute top-3 left-4 flex flex-wrap gap-2">
                                    {tutor.is_promoted && (
                                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-amber-50/95 text-amber-800 border border-amber-200 shadow-xs">
                                            <Crown className="h-3.5 w-3.5 text-amber-500" /> Profil promowany
                                        </span>
                                    )}
                                    {tutor.achievements_highlight && (
                                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-white/95 text-[#0F172A] border border-slate-200/80 shadow-xs">
                                            <Sparkles className="h-3.5 w-3.5" style={{ color: accent }} />
                                            {tutor.achievements_highlight}
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div className="p-5 sm:p-6">
                                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-5">
                                    <div className="flex items-start gap-4 -mt-14 sm:-mt-16">
                                        <Avatar
                                            name={tutor.name}
                                            src={tutor.avatar_url}
                                            size="xl"
                                            verified={tutor.is_verified}
                                            className="ring-4 ring-white rounded-full shadow-md"
                                        />
                                        <div className="pt-10 sm:pt-12">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h1 className="text-2xl font-extrabold text-[#0F172A]">{tutor.name}</h1>
                                                {tutor.is_verified && (
                                                    <Badge variant="success">
                                                        <ShieldCheck className="h-3.5 w-3.5" /> Zweryfikowany
                                                    </Badge>
                                                )}
                                            </div>
                                            <p className="text-sm font-bold mt-1" style={{ color: accent }}>
                                                {tutor.tagline || tutor.headline}
                                            </p>
                                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#64748B] mt-2">
                                                {tutor.city && (
                                                    <span className="inline-flex items-center gap-1">
                                                        <MapPin className="h-3.5 w-3.5" /> {tutor.city}
                                                    </span>
                                                )}
                                                {tutor.grade_level && (
                                                    <span className="inline-flex items-center gap-1">
                                                        <GraduationCap className="h-3.5 w-3.5" /> {tutor.school_type} • {tutor.grade_level}
                                                    </span>
                                                )}
                                                {tutor.member_since && <span>Na platformie od: {tutor.member_since}</span>}
                                            </div>

                                            {/* Odznaki w nagłówku */}
                                            {tutor.badges && tutor.badges.length > 0 && (
                                                <div className="flex flex-wrap gap-1.5 mt-3">
                                                    {tutor.badges.map((b) => (
                                                        <UserBadgePill key={b.id} badge={b} />
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                                        {auth.user && auth.user.id !== tutor.id && (
                                            <>
                                                {tutor.allow_direct_messages && (
                                                    <Button
                                                        variant="primary"
                                                        size="sm"
                                                        onClick={() => setMessageOpen(true)}
                                                        icon={<MessageSquare className="h-4 w-4" />}
                                                    >
                                                        Napisz
                                                    </Button>
                                                )}
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => router.post(route('student.favorites.toggle', tutor.id), {}, { preserveScroll: true })}
                                                    icon={<Heart className={`h-4 w-4 ${tutor.is_favorite ? 'fill-rose-500 text-rose-500' : ''}`} />}
                                                >
                                                    {tutor.is_favorite ? 'Ulubiony' : 'Zapisz'}
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => setReportOpen(true)}
                                                    icon={<Flag className="h-4 w-4" />}
                                                    title="Zgłoś profil"
                                                />
                                            </>
                                        )}
                                    </div>
                                </div>

                                {/* 4 Wizualne Karty KPI */}
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-5 border-t border-slate-100">
                                    <div className="p-3 rounded-2xl bg-amber-50/70 border border-amber-100">
                                        <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-800">
                                            <Star className="h-4 w-4 text-amber-500 fill-amber-400" />
                                            Ocena uczniów
                                        </div>
                                        <p className="text-xl font-extrabold text-[#0F172A] mt-1">
                                            {tutor.rating_avg > 0 ? tutor.rating_avg.toFixed(2) : 'Nowy'}
                                        </p>
                                        <p className="text-[11px] text-[#64748B]">{tutor.reviews_count} zweryfikowanych opinii</p>
                                    </div>
                                    <div className="p-3 rounded-2xl bg-blue-50/70 border border-blue-100">
                                        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#2563EB]">
                                            <BookOpen className="h-4 w-4" />
                                            Doświadczenie
                                        </div>
                                        <p className="text-xl font-extrabold text-[#0F172A] mt-1">{tutor.lessons_completed_count}</p>
                                        <p className="text-[11px] text-[#64748B]">przeprowadzonych lekcji</p>
                                    </div>
                                    <div className="p-3 rounded-2xl bg-emerald-50/70 border border-emerald-100">
                                        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#10B981]">
                                            <Zap className="h-4 w-4" />
                                            Czas reakcji
                                        </div>
                                        <p className="text-xl font-extrabold text-[#0F172A] mt-1">~{tutor.response_time_minutes ?? 15} min</p>
                                        <p className="text-[11px] text-[#64748B]">średni czas odpowiedzi</p>
                                    </div>
                                    <div className="p-3 rounded-2xl bg-violet-50/70 border border-violet-100">
                                        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#7C3AED]">
                                            <Clock className="h-4 w-4" />
                                            Czas lekcji
                                        </div>
                                        <p className="text-xl font-extrabold text-[#0F172A] mt-1">
                                            {tutor.min_lesson_duration}–{tutor.max_lesson_duration}m
                                        </p>
                                        <p className="text-[11px] text-[#64748B] flex items-center gap-1">
                                            <Coffee className="h-3 w-3" /> bufor {tutor.break_between_lessons_minutes ?? 10} min
                                        </p>
                                    </div>
                                </div>

                                {/* Zainteresowania i linki społecznościowe */}
                                {((tutor.interests && tutor.interests.length > 0) ||
                                    tutor.instagram_url ||
                                    tutor.tiktok_url ||
                                    tutor.youtube_url ||
                                    tutor.discord_handle ||
                                    tutor.website_url) && (
                                    <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                                        {tutor.interests && tutor.interests.length > 0 && (
                                            <div className="flex flex-wrap gap-1.5">
                                                {tutor.interests.map((tag) => (
                                                    <Badge key={tag} variant="neutral">#{tag}</Badge>
                                                ))}
                                            </div>
                                        )}
                                        <div className="flex flex-wrap items-center gap-2 text-xs">
                                            {tutor.instagram_url && (
                                                <a href={tutor.instagram_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 hover:border-pink-300 text-pink-600 font-semibold">
                                                    <ExternalLink className="h-3.5 w-3.5" /> Instagram
                                                </a>
                                            )}
                                            {tutor.tiktok_url && (
                                                <a href={tutor.tiktok_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 hover:border-slate-400 text-[#0F172A] font-semibold">
                                                    <ExternalLink className="h-3.5 w-3.5" /> TikTok
                                                </a>
                                            )}
                                            {tutor.youtube_url && (
                                                <a href={tutor.youtube_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 hover:border-red-300 text-red-600 font-semibold">
                                                    <PlayCircle className="h-3.5 w-3.5" /> YouTube
                                                </a>
                                            )}
                                            {tutor.website_url && (
                                                <a href={tutor.website_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 hover:border-blue-300 text-[#2563EB] font-semibold">
                                                    <Globe className="h-3.5 w-3.5" /> Strona WWW
                                                </a>
                                            )}
                                            {tutor.discord_handle && (
                                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 font-semibold">
                                                    Discord: {tutor.discord_handle}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </Card>

                        {/* Gablota odznak i osiągnięć */}
                        {tutor.badges && tutor.badges.length > 0 && (
                            <Card>
                                <CardHeader
                                    title={`Odznaki i osiągnięcia (${tutor.badges.length})`}
                                    description="Wyróżnienia za staż, rolę na platformie, wyniki uczniów i pomoc społeczności."
                                    action={<Award className="h-5 w-5 text-amber-500" />}
                                />
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    {tutor.badges.map((badge) => (
                                        <UserBadgeShowcaseCard key={badge.id} badge={badge} />
                                    ))}
                                </div>
                            </Card>
                        )}

                        {/* Jak wyglądają lekcje — wizualne kafelki zamiast samej ściany tekstu */}
                        <Card>
                            <CardHeader
                                title="Jak wyglądają lekcje i co otrzymujesz"
                                description="Przejrzysty format zajęć w wirtualnej klasie KorkiOdUcznia.pl."
                            />
                            {tutor.lesson_formats && tutor.lesson_formats.length > 0 && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-5">
                                    {tutor.lesson_formats.map((fmt) => (
                                        <div
                                            key={fmt}
                                            className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/70 flex items-center gap-2.5 text-xs font-bold text-[#0F172A]"
                                        >
                                            <CheckCircle2 className="h-4 w-4 text-[#10B981] shrink-0" />
                                            <span>{fmt}</span>
                                        </div>
                                    ))}
                                </div>
                            )}

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-slate-100">
                                <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-100">
                                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#64748B] mb-2">
                                        O korepetytorze
                                    </h3>
                                    <p className="text-sm text-[#0F172A] leading-relaxed whitespace-pre-line">{tutor.bio}</p>
                                </div>
                                {tutor.teaching_style && (
                                    <div className="p-4 rounded-2xl bg-blue-50/40 border border-blue-100/80">
                                        <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#2563EB] mb-2">
                                            Metodyka prowadzenia zajęć
                                        </h3>
                                        <p className="text-sm text-[#0F172A] leading-relaxed">{tutor.teaching_style}</p>
                                    </div>
                                )}
                            </div>
                        </Card>

                        {/* Przedmioty jako kolorowe karty umiejętności */}
                        <Card>
                            <CardHeader title="Nauczane przedmioty i poziomy" />
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                {tutor.subjects.map((subj, idx) => (
                                    <div
                                        key={idx}
                                        className="p-4 rounded-2xl border border-slate-200 bg-white flex items-center justify-between gap-3 relative overflow-hidden"
                                    >
                                        <div
                                            className="absolute left-0 top-0 bottom-0 w-1.5"
                                            style={{ backgroundColor: subj.color || '#2563EB' }}
                                        />
                                        <div className="pl-2 min-w-0">
                                            <p className="text-sm font-extrabold text-[#0F172A] truncate">{subj.name}</p>
                                            <span className="inline-block mt-1 px-2 py-0.5 rounded-md bg-slate-100 text-[11px] font-semibold text-[#64748B]">
                                                {levelNames[subj.level] ?? subj.level}
                                            </span>
                                        </div>
                                        <div className="text-right shrink-0">
                                            <span className="inline-flex items-baseline px-3 py-1.5 rounded-xl bg-blue-50 text-[#2563EB] text-sm font-extrabold">
                                                {(subj.price_per_hour ?? tutor.hourly_rate).toFixed(0)} zł/h
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </Card>

                        {/* Wizualna tygodniowa siatka dostępności */}
                        <Card>
                            <CardHeader
                                title="Tygodniowa mapa dostępności"
                                description="Stałe okna czasowe w tygodniu — kliknij termin w kalendarzu po prawej, aby zarezerwować."
                            />
                            {tutor.availabilities.length === 0 ? (
                                <p className="text-sm text-[#64748B]">Korepetytor nie dodał jeszcze stałych godzin dostępności.</p>
                            ) : (
                                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                                    {shortDayNames.map(({ day, label }) => {
                                        const daySlots = tutor.availabilities.filter((av) => av.is_recurring && av.day_of_week === day);
                                        return (
                                            <div
                                                key={day}
                                                className={`p-2.5 rounded-xl border text-center ${
                                                    daySlots.length > 0
                                                        ? 'bg-emerald-50/40 border-emerald-200'
                                                        : 'bg-slate-50/60 border-slate-200/70 opacity-60'
                                                }`}
                                            >
                                                <p className="text-xs font-extrabold text-[#0F172A] mb-1.5">{label}</p>
                                                {daySlots.length > 0 ? (
                                                    <div className="space-y-1">
                                                        {daySlots.map((av) => (
                                                            <div
                                                                key={av.id}
                                                                className="px-1.5 py-1 rounded-lg bg-white border border-emerald-200 text-[10px] font-bold text-[#10B981]"
                                                            >
                                                                {av.start_time}–{av.end_time}
                                                            </div>
                                                        ))}
                                                    </div>
                                                ) : (
                                                    <span className="text-[10px] text-slate-400">Wolne</span>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </Card>

                        {/* Opinie z wizualnym rozkładem ocen */}
                        <Card>
                            <CardHeader title={`Opinie uczniów (${tutor.reviews.length})`} />
                            {tutor.reviews.length > 0 && tutor.rating_breakdown && (
                                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 mb-5 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                                    <div className="sm:col-span-4 text-center sm:border-r sm:border-slate-200 sm:pr-4">
                                        <p className="text-4xl font-extrabold text-[#0F172A]">
                                            {tutor.rating_avg > 0 ? tutor.rating_avg.toFixed(1) : '5.0'}
                                        </p>
                                        <div className="flex items-center justify-center gap-0.5 my-1">
                                            {[1, 2, 3, 4, 5].map((star) => (
                                                <Star key={star} className="h-4 w-4 text-amber-400 fill-amber-400" />
                                            ))}
                                        </div>
                                        <p className="text-xs text-[#64748B]">Na podstawie {tutor.reviews.length} opinii</p>
                                    </div>
                                    <div className="sm:col-span-8 space-y-1.5">
                                        {[5, 4, 3, 2, 1].map((stars) => {
                                            const cnt = tutor.rating_breakdown?.[stars] ?? 0;
                                            const pct = Math.round((cnt / totalReviews) * 100);
                                            return (
                                                <div key={stars} className="flex items-center gap-2 text-xs">
                                                    <span className="w-6 font-bold text-[#0F172A]">{stars}★</span>
                                                    <div className="flex-1 h-2 rounded-full bg-slate-200 overflow-hidden">
                                                        <div className="h-full rounded-full bg-amber-400" style={{ width: `${pct}%` }} />
                                                    </div>
                                                    <span className="w-8 text-right text-[#64748B]">{cnt}</span>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            {tutor.reviews.length === 0 ? (
                                <p className="text-sm text-[#64748B]">Ten korepetytor nie ma jeszcze opinii. Zarezerwuj pierwszą lekcję!</p>
                            ) : (
                                <div className="space-y-4">
                                    {tutor.reviews.map((rev) => (
                                        <div key={rev.id} className="p-4 rounded-2xl border border-slate-100 bg-slate-50/40">
                                            <div className="flex items-center justify-between gap-2">
                                                <div className="flex items-center gap-2.5">
                                                    <Avatar name={rev.student_name} src={rev.student_avatar} size="xs" />
                                                    <span className="text-xs font-bold text-[#0F172A]">{rev.student_name}</span>
                                                    {rev.subject_name && <Badge variant="primary">{rev.subject_name}</Badge>}
                                                </div>
                                                <div className="flex items-center gap-0.5">
                                                    {Array.from({ length: rev.rating }).map((_, idx) => (
                                                        <Star key={idx} className="h-3.5 w-3.5 text-amber-400 fill-amber-400" />
                                                    ))}
                                                </div>
                                            </div>
                                            <p className="text-sm text-[#0F172A] mt-2 leading-relaxed">{rev.comment}</p>
                                            {rev.tutor_reply && (
                                                <div className="mt-2.5 ml-3 p-3 rounded-xl bg-white border border-slate-200 text-xs text-[#64748B]">
                                                    <span className="font-bold text-[#0F172A]">Odpowiedź korepetytora:</span> {rev.tutor_reply}
                                                </div>
                                            )}
                                            <p className="text-[11px] text-[#64748B] mt-2">{rev.created_at}</p>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </Card>
                    </div>

                    {/* Prawa kolumna: Interaktywny kalendarz rezerwacji lekcji */}
                    <div id="rezerwacja" className="space-y-4">
                        <Card className="sticky top-24">
                            <div className="flex items-baseline justify-between pb-4 mb-4 border-b border-slate-100">
                                <div>
                                    <span className="text-2xl font-extrabold text-[#0F172A]">{hourlyRate.toFixed(0)} zł</span>
                                    <span className="text-xs text-[#64748B]"> / 60 min</span>
                                </div>
                                <Badge variant={tutor.is_accepting_students ? 'success' : 'neutral'}>
                                    {tutor.is_accepting_students ? 'Przyjmuje uczniów' : 'Brak miejsc'}
                                </Badge>
                            </div>

                            {auth.user?.id === tutor.id ? (
                                <div className="text-sm text-[#64748B] space-y-3">
                                    <p>Przeglądasz swój własny profil korepetytora.</p>
                                    <Link href={route('tutor.profile.edit')}>
                                        <Button className="w-full" variant="outline">Edytuj swój profil</Button>
                                    </Link>
                                </div>
                            ) : (
                                <form onSubmit={submitBooking} className="space-y-4">
                                    <Select
                                        label="Przedmiot"
                                        value={bookingForm.data.subject_id}
                                        onChange={(e) => bookingForm.setData('subject_id', e.target.value)}
                                        error={bookingForm.errors.subject_id}
                                        required
                                    >
                                        {tutor.subjects.map((s) => (
                                            <option key={s.id} value={s.id}>
                                                {s.name} ({levelNames[s.level] ?? s.level})
                                            </option>
                                        ))}
                                    </Select>

                                    {/* Interaktywny wybór daty z kalendarza */}
                                    <div>
                                        <label className="block text-xs font-semibold text-[#0F172A] mb-2">
                                            Wybierz dzień w kalendarzu (14 dni)
                                        </label>

                                        {calendarDays.length > 0 ? (
                                            <div className="space-y-3">
                                                <div className="grid grid-cols-4 gap-1.5">
                                                    {calendarDays.map((day) => {
                                                        const freeCount = day.slots.filter((s) => !s.is_taken).length;
                                                        const isSelected = selectedDate === day.date;
                                                        return (
                                                            <button
                                                                key={day.date}
                                                                type="button"
                                                                onClick={() => {
                                                                    setSelectedDate(day.date);
                                                                    const firstFree = day.slots.find((s) => !s.is_taken);
                                                                    if (firstFree) {
                                                                        bookingForm.setData('scheduled_start_at', firstFree.start_iso);
                                                                    }
                                                                }}
                                                                className={`p-2 rounded-xl border text-center transition-all duration-150 ${
                                                                    isSelected
                                                                        ? 'bg-[#2563EB] text-white border-[#2563EB] shadow-sm scale-[1.03]'
                                                                        : freeCount > 0
                                                                          ? 'bg-white border-slate-200 hover:border-[#2563EB]/60 text-[#0F172A]'
                                                                          : 'bg-slate-50 border-slate-200 text-slate-400'
                                                                }`}
                                                            >
                                                                <div className="text-[10px] uppercase opacity-80">{day.day_short}</div>
                                                                <div className="text-sm font-extrabold">{day.day_num}</div>
                                                                <div className={`text-[9px] font-semibold mt-0.5 ${isSelected ? 'text-blue-100' : freeCount > 0 ? 'text-[#10B981]' : 'text-slate-400'}`}>
                                                                    {freeCount > 0 ? `${freeCount} wol.` : 'Zajęte'}
                                                                </div>
                                                            </button>
                                                        );
                                                    })}
                                                </div>

                                                {activeDaySlots.length > 0 && (
                                                    <div className="animate-fade-in">
                                                        <p className="text-[11px] font-semibold text-[#64748B] mb-1.5">
                                                            Godziny dla wybranego dnia:
                                                        </p>
                                                        <div className="grid grid-cols-3 gap-1.5">
                                                            {activeDaySlots.map((slot) => {
                                                                const active = bookingForm.data.scheduled_start_at === slot.start_iso;
                                                                return (
                                                                    <button
                                                                        key={slot.start_iso}
                                                                        type="button"
                                                                        disabled={slot.is_taken}
                                                                        onClick={() => bookingForm.setData('scheduled_start_at', slot.start_iso)}
                                                                        className={`py-2 px-2 rounded-xl border text-xs font-bold transition-all duration-150 ${
                                                                            slot.is_taken
                                                                                ? 'bg-slate-100 text-slate-400 border-slate-200 line-through cursor-not-allowed'
                                                                                : active
                                                                                  ? 'bg-blue-50 border-[#2563EB] text-[#2563EB] ring-2 ring-[#2563EB]/20 scale-[1.02]'
                                                                                  : 'bg-white border-slate-200 hover:border-[#2563EB]/50 text-[#0F172A]'
                                                                        }`}
                                                                    >
                                                                        {slot.start_time}
                                                                    </button>
                                                                );
                                                            })}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        ) : (
                                            <p className="text-xs text-[#64748B]">Wybierz własną datę poniżej:</p>
                                        )}
                                    </div>

                                    <Input
                                        label="Wybrana data i godzina"
                                        type="datetime-local"
                                        value={bookingForm.data.scheduled_start_at.replace(' ', 'T').slice(0, 16)}
                                        onChange={(e) => bookingForm.setData('scheduled_start_at', e.target.value)}
                                        error={bookingForm.errors.scheduled_start_at}
                                        required
                                    />

                                    <Select
                                        label="Długość lekcji"
                                        value={bookingForm.data.duration_minutes}
                                        onChange={(e) => bookingForm.setData('duration_minutes', Number(e.target.value))}
                                        error={bookingForm.errors.duration_minutes}
                                    >
                                        {[30, 45, 60, 90, 120]
                                            .filter((d) => d >= tutor.min_lesson_duration && d <= tutor.max_lesson_duration)
                                            .map((dur) => (
                                                <option key={dur} value={dur}>
                                                    {dur} minut
                                                </option>
                                            ))}
                                    </Select>

                                    <Input
                                        label="Temat lekcji"
                                        value={bookingForm.data.topic}
                                        onChange={(e) => bookingForm.setData('topic', e.target.value)}
                                        placeholder="np. Powtórka przed kartkówką z logarytmów"
                                        error={bookingForm.errors.topic}
                                        required
                                    />

                                    <Textarea
                                        label="Dodatkowe notatki (opcjonalnie)"
                                        value={bookingForm.data.student_notes}
                                        onChange={(e) => bookingForm.setData('student_notes', e.target.value)}
                                        placeholder="Napisz, które zadania sprawiają trudność..."
                                        className="min-h-[72px]"
                                    />

                                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs">
                                        <span className="text-[#64748B] flex items-center gap-1.5">
                                            <Clock className="h-3.5 w-3.5" /> Szacowana wartość lekcji
                                        </span>
                                        <span className="text-sm font-extrabold text-[#0F172A]">{estimatedPrice} zł</span>
                                    </div>

                                    <Button
                                        type="submit"
                                        loading={bookingForm.processing}
                                        disabled={!tutor.is_accepting_students}
                                        className="w-full"
                                        size="lg"
                                        icon={<Calendar className="h-4 w-4" />}
                                    >
                                        Zarezerwuj lekcję
                                    </Button>

                                    {tutor.allow_direct_messages && (
                                        <Button
                                            type="button"
                                            variant="outline"
                                            className="w-full"
                                            onClick={() => (auth.user ? setMessageOpen(true) : router.visit(route('login')))}
                                            icon={<MessageSquare className="h-4 w-4" />}
                                        >
                                            Wyślij prywatną wiadomość
                                        </Button>
                                    )}
                                </form>
                            )}
                        </Card>
                    </div>
                </div>
            </div>

            {/* Modal szybkiej wiadomości prywatnej do korepetytora */}
            <Modal
                open={messageOpen}
                onClose={() => setMessageOpen(false)}
                title={`Wiadomość do: ${tutor.name}`}
                description="Jeśli nie mieliście wcześniej lekcji ani rozmowy, wiadomość trafi do folderu Próśb o kontakt korepetytora."
            >
                <form onSubmit={submitQuickMessage} className="space-y-4">
                    <Textarea
                        label="Treść wiadomości"
                        value={quickMsgForm.data.body}
                        onChange={(e) => quickMsgForm.setData('body', e.target.value)}
                        placeholder="Cześć! Chciałbym zapytać o przygotowanie do matury..."
                        error={quickMsgForm.errors.body}
                        required
                    />
                    <div className="flex items-center justify-between gap-2">
                        <button
                            type="button"
                            onClick={() => router.post(route('messages.start'), { recipient_id: tutor.id })}
                            className="text-xs font-semibold text-[#2563EB] hover:underline"
                        >
                            Otwórz pełną skrzynkę rozmów →
                        </button>
                        <div className="flex gap-2">
                            <Button type="button" variant="ghost" onClick={() => setMessageOpen(false)}>Anuluj</Button>
                            <Button type="submit" loading={quickMsgForm.processing} icon={<Send className="h-4 w-4" />}>
                                Wyślij
                            </Button>
                        </div>
                    </div>
                </form>
            </Modal>

            <Modal open={reportOpen} onClose={() => setReportOpen(false)} title="Zgłoś profil użytkownika">
                <form onSubmit={submitReport} className="space-y-4">
                    <Select
                        label="Powód zgłoszenia"
                        value={reportForm.data.reason}
                        onChange={(e) => reportForm.setData('reason', e.target.value)}
                    >
                        <option value="Nieodpowiednie treści w profilu">Nieodpowiednie treści w profilu</option>
                        <option value="Podejrzenie fałszywych danych">Podejrzenie fałszywych danych</option>
                        <option value="Spam lub reklama">Spam lub reklama</option>
                        <option value="Naruszenie zasad bezpieczeństwa">Naruszenie zasad bezpieczeństwa</option>
                    </Select>
                    <Textarea
                        label="Szczegóły zgłoszenia"
                        value={reportForm.data.details}
                        onChange={(e) => reportForm.setData('details', e.target.value)}
                        placeholder="Opisz krótko co wzbudziło Twoje zastrzeżenia..."
                        required
                    />
                    <div className="flex justify-end gap-2">
                        <Button type="button" variant="ghost" onClick={() => setReportOpen(false)}>Anuluj</Button>
                        <Button type="submit" variant="danger" loading={reportForm.processing}>Wyślij zgłoszenie</Button>
                    </div>
                </form>
            </Modal>
        </PublicLayout>
    );
}
