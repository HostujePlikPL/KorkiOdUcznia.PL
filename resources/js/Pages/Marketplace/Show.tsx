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
import { Card } from '@/Components/ui/Card';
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
    { day: 1, label: 'Poniedziałek' },
    { day: 2, label: 'Wtorek' },
    { day: 3, label: 'Środa' },
    { day: 4, label: 'Czwartek' },
    { day: 5, label: 'Piątek' },
    { day: 6, label: 'Sobota' },
    { day: 7, label: 'Niedziela' },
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

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-9">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                    <Link
                        href={route('tutors.index')}
                        className="inline-flex items-center gap-2 text-sm font-semibold text-[#64748B] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white transition-colors"
                    >
                        <ArrowLeft className="h-4 w-4" /> Wróć do wyszukiwarki
                    </Link>

                    <div className="hidden sm:flex items-center gap-4 text-xs font-semibold text-[#64748B] dark:text-slate-400">
                        <a href="#o-mnie" className="hover:text-[#2563EB]">O mnie</a>
                        <a href="#przedmioty" className="hover:text-[#2563EB]">Przedmioty ({tutor.subjects.length})</a>
                        <a href="#grafik" className="hover:text-[#2563EB]">Grafik</a>
                        <a href="#opinie" className="hover:text-[#2563EB]">Opinie ({tutor.reviews.length})</a>
                    </div>
                </div>

                {/* Wyrazisty Hero nagłówek profilu */}
                <div className="rounded-3xl overflow-hidden border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111827] shadow-sm mb-8">
                    <div
                        className="h-40 sm:h-52 w-full relative overflow-hidden p-5 sm:p-7 flex flex-col justify-between"
                        style={{
                            background: tutor.cover_url
                                ? `linear-gradient(to bottom, rgba(15, 23, 42, 0.35), rgba(15, 23, 42, 0.7)), url(${tutor.cover_url}) center/cover`
                                : `radial-gradient(circle at 85% 20%, rgba(255,255,255,0.18), transparent 45%), linear-gradient(135deg, ${accent} 0%, #0F172A 100%)`,
                        }}
                    >
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex flex-wrap gap-2">
                                {tutor.is_promoted && (
                                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-400 text-slate-950 shadow-sm">
                                        <Crown className="h-3.5 w-3.5" /> Profil promowany
                                    </span>
                                )}
                                {tutor.achievements_highlight && (
                                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-white/95 text-slate-900 shadow-sm">
                                        <Sparkles className="h-3.5 w-3.5" style={{ color: accent }} />
                                        {tutor.achievements_highlight}
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="px-5 sm:px-8 pb-7">
                        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 -mt-12 sm:-mt-14 pb-6 border-b border-slate-100 dark:border-slate-800">
                            <div className="flex flex-col sm:flex-row sm:items-end gap-5">
                                <Avatar
                                    name={tutor.name}
                                    src={tutor.avatar_url}
                                    size="xl"
                                    verified={tutor.is_verified}
                                    className="ring-4 ring-white dark:ring-[#111827] rounded-full shadow-lg shrink-0"
                                />
                                <div className="pt-1 sm:pt-14">
                                    <div className="flex flex-wrap items-center gap-2.5">
                                        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] dark:text-white tracking-tight">
                                            {tutor.name}
                                        </h1>
                                        {tutor.is_verified && (
                                            <Badge variant="success">
                                                <ShieldCheck className="h-3.5 w-3.5" /> Zweryfikowany
                                            </Badge>
                                        )}
                                    </div>
                                    <p className="text-base font-semibold text-[#2563EB] dark:text-blue-400 mt-1">
                                        {tutor.tagline || tutor.headline}
                                    </p>
                                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-[#64748B] dark:text-slate-400 mt-2">
                                        {tutor.city && (
                                            <span className="inline-flex items-center gap-1.5">
                                                <MapPin className="h-3.5 w-3.5" /> {tutor.city}
                                            </span>
                                        )}
                                        {tutor.grade_level && (
                                            <span className="inline-flex items-center gap-1.5">
                                                <GraduationCap className="h-3.5 w-3.5" /> {tutor.school_type ? `${tutor.school_type} • ` : ''}{tutor.grade_level}
                                            </span>
                                        )}
                                        {tutor.member_since && <span>Na platformie od {tutor.member_since}</span>}
                                    </div>
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                                {auth.user && auth.user.id !== tutor.id && (
                                    <>
                                        {tutor.allow_direct_messages && (
                                            <Button
                                                variant="primary"
                                                size="md"
                                                onClick={() => setMessageOpen(true)}
                                                icon={<MessageSquare className="h-4 w-4" />}
                                            >
                                                Napisz wiadomość
                                            </Button>
                                        )}
                                        <Button
                                            variant="outline"
                                            size="md"
                                            onClick={() => router.post(route('student.favorites.toggle', tutor.id), {}, { preserveScroll: true })}
                                            icon={<Heart className={`h-4 w-4 ${tutor.is_favorite ? 'fill-rose-500 text-rose-500' : ''}`} />}
                                        >
                                            {tutor.is_favorite ? 'W ulubionych' : 'Zapisz'}
                                        </Button>
                                        <Button
                                            variant="ghost"
                                            size="md"
                                            onClick={() => setReportOpen(true)}
                                            icon={<Flag className="h-4 w-4" />}
                                            title="Zgłoś profil"
                                        />
                                    </>
                                )}
                            </div>
                        </div>

                        {/* Przejrzysty pasek kluczowych liczb (bez ciężkich kafelków) */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 py-5 border-b border-slate-100 dark:border-slate-800">
                            <div>
                                <div className="flex items-center gap-1.5 text-2xl font-extrabold text-[#0F172A] dark:text-white">
                                    <Star className="h-5 w-5 text-amber-400 fill-amber-400" />
                                    {tutor.rating_avg > 0 ? tutor.rating_avg.toFixed(2) : 'Nowy'}
                                </div>
                                <p className="text-xs font-medium text-[#64748B] dark:text-slate-400 mt-1">
                                    {tutor.reviews_count} opinii uczniów
                                </p>
                            </div>
                            <div className="sm:border-l sm:border-slate-100 sm:dark:border-slate-800 sm:pl-6">
                                <div className="flex items-center gap-1.5 text-2xl font-extrabold text-[#0F172A] dark:text-white">
                                    <BookOpen className="h-5 w-5 text-[#2563EB] dark:text-blue-400" />
                                    {tutor.lessons_completed_count}
                                </div>
                                <p className="text-xs font-medium text-[#64748B] dark:text-slate-400 mt-1">
                                    przeprowadzonych lekcji
                                </p>
                            </div>
                            <div className="sm:border-l sm:border-slate-100 sm:dark:border-slate-800 sm:pl-6">
                                <div className="flex items-center gap-1.5 text-2xl font-extrabold text-[#0F172A] dark:text-white">
                                    <Zap className="h-5 w-5 text-[#10B981]" />
                                    ~{tutor.response_time_minutes ?? 15} min
                                </div>
                                <p className="text-xs font-medium text-[#64748B] dark:text-slate-400 mt-1">
                                    średni czas odpowiedzi
                                </p>
                            </div>
                            <div className="sm:border-l sm:border-slate-100 sm:dark:border-slate-800 sm:pl-6">
                                <div className="flex items-center gap-1.5 text-2xl font-extrabold text-[#0F172A] dark:text-white">
                                    <Clock className="h-5 w-5 text-[#7C3AED] dark:text-violet-400" />
                                    {tutor.min_lesson_duration}–{tutor.max_lesson_duration} min
                                </div>
                                <p className="text-xs font-medium text-[#64748B] dark:text-slate-400 mt-1 inline-flex items-center gap-1">
                                    <Coffee className="h-3 w-3" /> bufor {tutor.break_between_lessons_minutes ?? 10} min
                                </p>
                            </div>
                        </div>

                        {/* Odznaki, zainteresowania i linki społecznościowe w czystym układzie */}
                        <div className="pt-5 flex flex-wrap items-center justify-between gap-4">
                            <div className="flex flex-wrap items-center gap-2">
                                {tutor.badges?.slice(0, 4).map((b) => (
                                    <UserBadgePill key={b.id} badge={b} />
                                ))}
                                {tutor.interests?.slice(0, 4).map((tag) => (
                                    <span
                                        key={tag}
                                        className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-medium text-[#64748B] dark:text-slate-300"
                                    >
                                        #{tag}
                                    </span>
                                ))}
                            </div>

                            {(tutor.instagram_url || tutor.tiktok_url || tutor.youtube_url || tutor.discord_handle || tutor.website_url) && (
                                <div className="flex flex-wrap items-center gap-2 text-xs">
                                    {tutor.instagram_url && (
                                        <a href={tutor.instagram_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-pink-400 text-pink-600 dark:text-pink-400 font-semibold transition-colors">
                                            <ExternalLink className="h-3.5 w-3.5" /> Instagram
                                        </a>
                                    )}
                                    {tutor.tiktok_url && (
                                        <a href={tutor.tiktok_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-slate-400 text-[#0F172A] dark:text-slate-200 font-semibold transition-colors">
                                            <ExternalLink className="h-3.5 w-3.5" /> TikTok
                                        </a>
                                    )}
                                    {tutor.youtube_url && (
                                        <a href={tutor.youtube_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-red-400 text-red-600 dark:text-red-400 font-semibold transition-colors">
                                            <PlayCircle className="h-3.5 w-3.5" /> YouTube
                                        </a>
                                    )}
                                    {tutor.website_url && (
                                        <a href={tutor.website_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-blue-400 text-[#2563EB] dark:text-blue-400 font-semibold transition-colors">
                                            <Globe className="h-3.5 w-3.5" /> Strona WWW
                                        </a>
                                    )}
                                    {tutor.discord_handle && (
                                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 font-semibold">
                                            Discord: {tutor.discord_handle}
                                        </span>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    {/* Lewa kolumna: Czytelne sekcje z wyraźnym zróżnicowaniem wizualnym */}
                    <div className="lg:col-span-8 space-y-10">
                        {/* Sekcja 1: O korepetytorze i stylu prowadzenia zajęć */}
                        <section id="o-mnie" className="space-y-5">
                            <div>
                                <h2 className="text-xl font-extrabold text-[#0F172A] dark:text-white tracking-tight">
                                    O korepetytorze
                                </h2>
                                <p className="text-sm font-semibold text-[#2563EB] dark:text-blue-400 mt-1">{tutor.headline}</p>
                            </div>

                            <p className="text-[15px] text-[#0F172A] dark:text-slate-200 leading-7 whitespace-pre-line">
                                {tutor.bio}
                            </p>

                            {tutor.teaching_style && (
                                <div
                                    className="pl-5 py-3 border-l-4 rounded-r-2xl bg-blue-50/50 dark:bg-blue-500/10"
                                    style={{ borderLeftColor: accent }}
                                >
                                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#2563EB] dark:text-blue-400 mb-1.5">
                                        Jak prowadzę lekcje
                                    </h3>
                                    <p className="text-sm text-[#0F172A] dark:text-slate-200 leading-relaxed">{tutor.teaching_style}</p>
                                </div>
                            )}

                            {tutor.lesson_formats && tutor.lesson_formats.length > 0 && (
                                <div>
                                    <h3 className="text-sm font-extrabold text-[#0F172A] dark:text-slate-100 mb-3">
                                        Co otrzymujesz w trakcie zajęć
                                    </h3>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                        {tutor.lesson_formats.map((fmt) => (
                                            <div
                                                key={fmt}
                                                className="flex items-center gap-2.5 text-sm font-medium text-[#0F172A] dark:text-slate-200 py-1.5"
                                            >
                                                <CheckCircle2 className="h-4 w-4 text-[#10B981] shrink-0" />
                                                <span>{fmt}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </section>

                        <hr className="border-slate-200/80 dark:border-slate-800" />

                        {/* Sekcja 2: Przedmioty i stawki (klikalna lista wyboru do rezerwacji) */}
                        <section id="przedmioty" className="space-y-4">
                            <div>
                                <h2 className="text-xl font-extrabold text-[#0F172A] dark:text-white tracking-tight">
                                    Nauczane przedmioty i cennik
                                </h2>
                                <p className="text-xs text-[#64748B] dark:text-slate-400 mt-1">
                                    Kliknij przedmiot, aby wybrać go od razu w formularzu rezerwacji obok.
                                </p>
                            </div>

                            <div className="divide-y divide-slate-200/80 dark:divide-slate-800 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
                                {tutor.subjects.map((subj) => {
                                    const active = String(bookingForm.data.subject_id) === String(subj.id);
                                    return (
                                        <button
                                            key={subj.id}
                                            type="button"
                                            onClick={() => bookingForm.setData('subject_id', String(subj.id))}
                                            className={`w-full text-left px-5 py-4 flex items-center justify-between gap-4 transition-colors ${
                                                active
                                                    ? 'bg-blue-50/70 dark:bg-blue-500/15'
                                                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                                            }`}
                                        >
                                            <div className="flex items-center gap-3.5 min-w-0">
                                                <span
                                                    className="h-8 w-1.5 rounded-full shrink-0"
                                                    style={{ backgroundColor: subj.color || '#2563EB' }}
                                                />
                                                <div className="min-w-0">
                                                    <p className="text-base font-bold text-[#0F172A] dark:text-white truncate">{subj.name}</p>
                                                    <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                                                        {levelNames[subj.level] ?? subj.level}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="text-right shrink-0">
                                                <span className="text-base font-extrabold text-[#2563EB] dark:text-blue-400">
                                                    {(subj.price_per_hour ?? tutor.hourly_rate).toFixed(0)} zł
                                                </span>
                                                <span className="text-xs text-[#64748B] dark:text-slate-400"> / 60 min</span>
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        </section>

                        <hr className="border-slate-200/80 dark:border-slate-800" />

                        {/* Sekcja 3: Tygodniowa mapa dostępności */}
                        <section id="grafik" className="space-y-4">
                            <div>
                                <h2 className="text-xl font-extrabold text-[#0F172A] dark:text-white tracking-tight">
                                    Stałe godziny w tygodniu
                                </h2>
                                <p className="text-xs text-[#64748B] dark:text-slate-400 mt-1">
                                    Dokładne wolne sloty na najbliższe 14 dni wybierzesz w kalendarzu rezerwacji.
                                </p>
                            </div>

                            {tutor.availabilities.length === 0 ? (
                                <p className="text-sm text-[#64748B] dark:text-slate-400">Korepetytor nie dodał jeszcze stałych godzin dostępności.</p>
                            ) : (
                                <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111827] divide-y divide-slate-100 dark:divide-slate-800">
                                    {shortDayNames.map(({ day, label }) => {
                                        const daySlots = tutor.availabilities.filter((av) => av.is_recurring && av.day_of_week === day);
                                        return (
                                            <div key={day} className="px-5 py-3 flex flex-wrap items-center justify-between gap-3">
                                                <span className={`text-sm font-bold w-32 ${daySlots.length > 0 ? 'text-[#0F172A] dark:text-slate-100' : 'text-slate-400 dark:text-slate-500'}`}>
                                                    {label}
                                                </span>
                                                <div className="flex flex-wrap items-center gap-2 flex-1 justify-end">
                                                    {daySlots.length > 0 ? (
                                                        daySlots.map((av) => (
                                                            <span
                                                                key={av.id}
                                                                className="px-3 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-xs font-bold text-[#059669] dark:text-emerald-300"
                                                            >
                                                                {av.start_time} – {av.end_time}
                                                            </span>
                                                        ))
                                                    ) : (
                                                        <span className="text-xs text-slate-400 dark:text-slate-500">Brak stałych okien</span>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </section>

                        {/* Sekcja 4: Gablota odznak */}
                        {tutor.badges && tutor.badges.length > 0 && (
                            <>
                                <hr className="border-slate-200/80 dark:border-slate-800" />
                                <section className="space-y-4">
                                    <div className="flex items-center justify-between gap-3">
                                        <div>
                                            <h2 className="text-xl font-extrabold text-[#0F172A] dark:text-white tracking-tight">
                                                Wyróżnienia i odznaki ({tutor.badges.length})
                                            </h2>
                                            <p className="text-xs text-[#64748B] dark:text-slate-400 mt-1">
                                                Osiągnięcia za staż, aktywność i ocenę prowadzonych zajęć.
                                            </p>
                                        </div>
                                        <Award className="h-6 w-6 text-amber-500 shrink-0" />
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                        {tutor.badges.map((badge) => (
                                            <UserBadgeShowcaseCard key={badge.id} badge={badge} />
                                        ))}
                                    </div>
                                </section>
                            </>
                        )}

                        <hr className="border-slate-200/80 dark:border-slate-800" />

                        {/* Sekcja 5: Opinie uczniów */}
                        <section id="opinie" className="space-y-5">
                            <h2 className="text-xl font-extrabold text-[#0F172A] dark:text-white tracking-tight">
                                Opinie uczniów ({tutor.reviews.length})
                            </h2>

                            {tutor.reviews.length > 0 && tutor.rating_breakdown && (
                                <div className="p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200/90 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
                                    <div className="sm:col-span-4 text-center sm:border-r sm:border-slate-200 sm:dark:border-slate-800 sm:pr-5">
                                        <p className="text-4xl font-extrabold text-[#0F172A] dark:text-white">
                                            {tutor.rating_avg > 0 ? tutor.rating_avg.toFixed(1) : '5.0'}
                                        </p>
                                        <div className="flex items-center justify-center gap-0.5 my-1.5">
                                            {[1, 2, 3, 4, 5].map((star) => (
                                                <Star key={star} className="h-4 w-4 text-amber-400 fill-amber-400" />
                                            ))}
                                        </div>
                                        <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">Na podstawie {tutor.reviews.length} opinii</p>
                                    </div>
                                    <div className="sm:col-span-8 space-y-2">
                                        {[5, 4, 3, 2, 1].map((stars) => {
                                            const cnt = tutor.rating_breakdown?.[stars] ?? 0;
                                            const pct = Math.round((cnt / totalReviews) * 100);
                                            return (
                                                <div key={stars} className="flex items-center gap-2.5 text-xs">
                                                    <span className="w-7 font-bold text-[#0F172A] dark:text-slate-200">{stars}★</span>
                                                    <div className="flex-1 h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                                                        <div className="h-full rounded-full bg-amber-400" style={{ width: `${pct}%` }} />
                                                    </div>
                                                    <span className="w-8 text-right font-semibold text-[#64748B] dark:text-slate-400">{cnt}</span>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            {tutor.reviews.length === 0 ? (
                                <p className="text-sm text-[#64748B] dark:text-slate-400">Ten korepetytor nie ma jeszcze opinii. Zarezerwuj pierwszą lekcję!</p>
                            ) : (
                                <div className="space-y-4">
                                    {tutor.reviews.map((rev) => (
                                        <div key={rev.id} className="p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111827]">
                                            <div className="flex items-center justify-between gap-2">
                                                <div className="flex items-center gap-3">
                                                    <Avatar name={rev.student_name} src={rev.student_avatar} size="sm" />
                                                    <div>
                                                        <p className="text-sm font-bold text-[#0F172A] dark:text-white">{rev.student_name}</p>
                                                        <p className="text-[11px] text-[#64748B] dark:text-slate-400">{rev.created_at}</p>
                                                    </div>
                                                    {rev.subject_name && <Badge variant="primary">{rev.subject_name}</Badge>}
                                                </div>
                                                <div className="flex items-center gap-0.5">
                                                    {Array.from({ length: rev.rating }).map((_, idx) => (
                                                        <Star key={idx} className="h-4 w-4 text-amber-400 fill-amber-400" />
                                                    ))}
                                                </div>
                                            </div>
                                            <p className="text-sm text-[#0F172A] dark:text-slate-200 mt-3 leading-relaxed">{rev.comment}</p>
                                            {rev.tutor_reply && (
                                                <div className="mt-3 pl-4 py-2 border-l-2 border-slate-300 dark:border-slate-700 text-xs text-[#64748B] dark:text-slate-300">
                                                    <span className="font-bold text-[#0F172A] dark:text-white">Odpowiedź korepetytora:</span> {rev.tutor_reply}
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </section>
                    </div>

                    {/* Prawa kolumna: Wyraźny panel rezerwacji */}
                    <div id="rezerwacja" className="lg:col-span-4 space-y-4">
                        <Card className="sticky top-24 border-t-4 shadow-md" style={{ borderTopColor: accent }}>
                            <div className="flex items-baseline justify-between pb-4 mb-4 border-b border-slate-100 dark:border-slate-800">
                                <div>
                                    <span className="text-3xl font-extrabold text-[#0F172A] dark:text-white">{hourlyRate.toFixed(0)} zł</span>
                                    <span className="text-xs font-medium text-[#64748B] dark:text-slate-400"> / 60 min</span>
                                </div>
                                <Badge variant={tutor.is_accepting_students ? 'success' : 'neutral'}>
                                    {tutor.is_accepting_students ? 'Przyjmuje uczniów' : 'Brak miejsc'}
                                </Badge>
                            </div>

                            {auth.user?.id === tutor.id ? (
                                <div className="text-sm text-[#64748B] dark:text-slate-300 space-y-3">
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

                                    <div>
                                        <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-2">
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
                                                                          ? 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 hover:border-[#2563EB]/60 text-[#0F172A] dark:text-slate-100'
                                                                          : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-400'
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
                                                        <p className="text-[11px] font-semibold text-[#64748B] dark:text-slate-400 mb-1.5">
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
                                                                                ? 'bg-slate-100 dark:bg-slate-900 text-slate-400 border-slate-200 dark:border-slate-800 line-through cursor-not-allowed'
                                                                                : active
                                                                                  ? 'bg-blue-50 dark:bg-blue-500/20 border-[#2563EB] text-[#2563EB] dark:text-blue-300 ring-2 ring-[#2563EB]/20 scale-[1.02]'
                                                                                  : 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 hover:border-[#2563EB]/50 text-[#0F172A] dark:text-slate-100'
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
                                            <p className="text-xs text-[#64748B] dark:text-slate-400">Wybierz własną datę poniżej:</p>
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

                                    <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 flex items-center justify-between text-xs">
                                        <span className="text-[#64748B] dark:text-slate-300 flex items-center gap-1.5 font-medium">
                                            <Clock className="h-3.5 w-3.5" /> Szacowana wartość lekcji
                                        </span>
                                        <span className="text-base font-extrabold text-[#0F172A] dark:text-white">{estimatedPrice} zł</span>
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
                            className="text-xs font-semibold text-[#2563EB] dark:text-blue-400 hover:underline"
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
