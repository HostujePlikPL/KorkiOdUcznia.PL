import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { BookPlus, Crown, ExternalLink, Save, Sparkles, Trash2 } from 'lucide-react';
import { FormEvent } from 'react';
import { AppLayout } from '@/Layouts/AppLayout';
import { PayoutAccountCard, PayoutAccountProps } from '@/Components/tutor/PayoutAccountCard';
import { Badge } from '@/Components/ui/Badge';
import { Button } from '@/Components/ui/Button';
import { Card, CardHeader } from '@/Components/ui/Card';
import { Input, Select, Textarea } from '@/Components/ui/Input';
import { PageProps } from '@/types';

interface TutorSubjectRow {
    id: number;
    subject_id: number;
    subject_name: string;
    level: string;
    price_per_hour: number;
    description: string;
}

const allLevels = [
    { slug: 'szkola_podstawowa', label: 'Szkoła podstawowa' },
    { slug: 'szkola_srednia', label: 'Szkoła średnia' },
    { slug: 'matura_podstawowa', label: 'Matura podstawowa' },
    { slug: 'matura_rozszerzona', label: 'Matura rozszerzona' },
    { slug: 'studia', label: 'Studia' },
];

const allFormats = [
    'Interaktywna tablica HD',
    'Plan czasowy i agenda',
    'Zadania maturalne CKE',
    'Notatki PDF po lekcji',
    'Live coding / praktyka',
    'Quizy i fiszki',
    'Tłumaczenie krok po kroku',
    'Zadania domowe i powtórki',
];

export default function TutorProfileEdit({
    tutorProfile,
    availableSubjects,
    priceLimits,
    payoutAccount,
}: {
    tutorProfile: {
        headline: string;
        achievements_highlight?: string;
        bio: string;
        teaching_style: string;
        lesson_formats?: string[];
        hourly_rate: number;
        min_lesson_duration: number;
        max_lesson_duration: number;
        response_time_minutes?: number;
        break_between_lessons_minutes?: number;
        education_levels: string[];
        is_accepting_students: boolean;
        is_verified: boolean;
        is_promoted: boolean;
        promotion_plan: string | null;
        promoted_until: string | null;
        subjects: TutorSubjectRow[];
    };
    availableSubjects: { id: number; name: string; slug: string }[];
    priceLimits: { min: number; max: number };
    payoutAccount: PayoutAccountProps;
}) {
    const { auth } = usePage<PageProps>().props;
    const form = useForm({
        headline: tutorProfile.headline,
        achievements_highlight: tutorProfile.achievements_highlight ?? '',
        bio: tutorProfile.bio,
        teaching_style: tutorProfile.teaching_style,
        lesson_formats: tutorProfile.lesson_formats ?? ['Interaktywna tablica HD', 'Plan czasowy i agenda'],
        hourly_rate: tutorProfile.hourly_rate,
        min_lesson_duration: tutorProfile.min_lesson_duration,
        max_lesson_duration: tutorProfile.max_lesson_duration,
        response_time_minutes: tutorProfile.response_time_minutes ?? 15,
        break_between_lessons_minutes: tutorProfile.break_between_lessons_minutes ?? 10,
        education_levels: tutorProfile.education_levels.length ? tutorProfile.education_levels : ['szkola_srednia'],
        is_accepting_students: tutorProfile.is_accepting_students,
    });

    function toggleFormat(fmt: string) {
        const exists = form.data.lesson_formats.includes(fmt);
        form.setData(
            'lesson_formats',
            exists ? form.data.lesson_formats.filter((item) => item !== fmt) : [...form.data.lesson_formats, fmt]
        );
    }

    const subjectForm = useForm({
        subject_id: availableSubjects[0]?.id ? String(availableSubjects[0].id) : '',
        level: 'szkola_srednia',
        price_per_hour: tutorProfile.hourly_rate,
        description: '',
    });

    const promoteForm = useForm({
        plan: 'boost_14d',
        payment_method: 'local_blik_sim',
    });

    function toggleLevel(slug: string) {
        const exists = form.data.education_levels.includes(slug);
        const next = exists
            ? form.data.education_levels.filter((l) => l !== slug)
            : [...form.data.education_levels, slug];
        form.setData('education_levels', next);
    }

    function submitProfile(e: FormEvent) {
        e.preventDefault();
        form.put(route('tutor.profile.update'), { preserveScroll: true });
    }

    function submitSubject(e: FormEvent) {
        e.preventDefault();
        subjectForm.post(route('tutor.subjects.add'), {
            preserveScroll: true,
            onSuccess: () => subjectForm.reset('description'),
        });
    }

    function submitPromote(e: FormEvent) {
        e.preventDefault();
        promoteForm.post(route('payments.promote'), { preserveScroll: true });
    }

    return (
        <AppLayout mode="tutor" title="Mój profil korepetytora">
            <Head title="Profil korepetytora" />

            {/* Pasek podglądu publicznego profilu */}
            <div className="mb-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 shadow-xs">
                <div>
                    <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="text-base font-extrabold text-[#0F172A] dark:text-white">
                            Wizytówka korepetytora
                        </h2>
                        <Badge variant={tutorProfile.is_accepting_students ? 'success' : 'neutral'}>
                            {tutorProfile.is_accepting_students ? 'Przyjmuje uczniów' : 'Wstrzymane zapisy'}
                        </Badge>
                    </div>
                    <p className="text-xs sm:text-sm text-[#64748B] dark:text-slate-400 mt-1">
                        Sprawdź, jak uczniowie widzą Twój opis, cennik przedmiotów, grafik i opinie w marketplace.
                    </p>
                </div>
                {auth.user && (
                    <Link href={route('tutors.show', auth.user.id)}>
                        <Button variant="outline" size="sm" icon={<ExternalLink className="h-4 w-4" />}>
                            Podgląd publicznego profilu
                        </Button>
                    </Link>
                )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-6">
                    <Card>
                        <CardHeader
                            title="Opis i warunki lekcji"
                            description="Te informacje wyświetlają się na Twojej karcie w marketplace i stronie profilu."
                        />

                        <form onSubmit={submitProfile} className="space-y-4">
                            <Input
                                label="Nagłówek oferty (widoczny pod imieniem)"
                                value={form.data.headline}
                                onChange={(e) => form.setData('headline', e.target.value)}
                                error={form.errors.headline}
                                required
                            />

                            <Input
                                label="Wyróżnik osiągnięć (krótki highlight na karcie i profilu)"
                                value={form.data.achievements_highlight}
                                onChange={(e) => form.setData('achievements_highlight', e.target.value)}
                                placeholder="np. Finalistka Olimpiady • 94% średnia matur uczniów"
                                error={form.errors.achievements_highlight}
                            />

                            <Textarea
                                label="Opis doświadczenia i sukcesów"
                                value={form.data.bio}
                                onChange={(e) => form.setData('bio', e.target.value)}
                                error={form.errors.bio}
                                className="min-h-[120px]"
                                required
                            />

                            <Textarea
                                label="Metodyka i styl nauczania"
                                value={form.data.teaching_style}
                                onChange={(e) => form.setData('teaching_style', e.target.value)}
                                placeholder="np. Wspólne rozwiązywanie arkuszy CKE, interaktywna tablica..."
                            />

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <Input
                                    label={`Stawka bazowa (${priceLimits.min}–${priceLimits.max} zł/h)`}
                                    type="number"
                                    min={priceLimits.min}
                                    max={priceLimits.max}
                                    value={form.data.hourly_rate}
                                    onChange={(e) => form.setData('hourly_rate', Number(e.target.value))}
                                    error={form.errors.hourly_rate}
                                    required
                                />
                                <Select
                                    label="Min. czas lekcji"
                                    value={form.data.min_lesson_duration}
                                    onChange={(e) => form.setData('min_lesson_duration', Number(e.target.value))}
                                >
                                    <option value={30}>30 min</option>
                                    <option value={45}>45 min</option>
                                    <option value={60}>60 min</option>
                                </Select>
                                <Select
                                    label="Maks. czas lekcji"
                                    value={form.data.max_lesson_duration}
                                    onChange={(e) => form.setData('max_lesson_duration', Number(e.target.value))}
                                >
                                    <option value={60}>60 min</option>
                                    <option value={90}>90 min</option>
                                    <option value={120}>120 min</option>
                                </Select>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-100 mb-2">Poziomy nauczania</label>
                                <div className="flex flex-wrap gap-2">
                                    {allLevels.map((lvl) => {
                                        const active = form.data.education_levels.includes(lvl.slug);
                                        return (
                                            <button
                                                key={lvl.slug}
                                                type="button"
                                                onClick={() => toggleLevel(lvl.slug)}
                                                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                                                    active
                                                        ? 'bg-violet-50 dark:bg-violet-950/60 border-[#7C3AED] text-[#7C3AED] dark:text-violet-300'
                                                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-[#64748B] dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                                                }`}
                                            >
                                                {lvl.label}
                                            </button>
                                        );
                                    })}
                                </div>
                                {form.errors.education_levels && (
                                    <p className="text-xs text-rose-600 mt-1">{form.errors.education_levels}</p>
                                )}
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-100 mb-2">Jak prowadzę lekcje (kafelki wizualne na profilu)</label>
                                <div className="flex flex-wrap gap-2">
                                    {allFormats.map((fmt) => {
                                        const active = form.data.lesson_formats.includes(fmt);
                                        return (
                                            <button
                                                key={fmt}
                                                type="button"
                                                onClick={() => toggleFormat(fmt)}
                                                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                                                    active
                                                        ? 'bg-blue-50 dark:bg-blue-950/60 border-[#2563EB] text-[#2563EB] dark:text-sky-300'
                                                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-[#64748B] dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                                                }`}
                                            >
                                                {fmt}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            <label className="flex items-center gap-2.5 text-xs font-medium text-[#0F172A] dark:text-slate-200 cursor-pointer pt-1">
                                <input
                                    type="checkbox"
                                    checked={form.data.is_accepting_students}
                                    onChange={(e) => form.setData('is_accepting_students', e.target.checked)}
                                    className="rounded border-slate-300 text-[#7C3AED]"
                                />
                                Aktualnie przyjmuję nowych uczniów na lekcje
                            </label>

                            <Button type="submit" variant="secondary" loading={form.processing} icon={<Save className="h-4 w-4" />}>
                                Zapisz profil korepetytora
                            </Button>
                        </form>
                    </Card>

                    {/* Promowanie profilu */}
                    <Card className="border-amber-300/80 dark:border-amber-500/30 bg-amber-50/40 dark:bg-amber-950/20">
                        <CardHeader
                            title="Promuj swój profil w Marketplace"
                            description="Wyróżnione profile wyświetlają się na samej górze wyszukiwarki oraz na stronie głównej."
                            action={
                                tutorProfile.is_promoted ? (
                                    <Badge variant="success">
                                        <Crown className="h-3 w-3" /> Aktywne do {tutorProfile.promoted_until}
                                    </Badge>
                                ) : (
                                    <Badge variant="warning">Niepromowany</Badge>
                                )
                            }
                        />
                        <form onSubmit={submitPromote} className="space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                {[
                                    { id: 'boost_7d', label: '7 dni wyróżnienia', price: '19 zł' },
                                    { id: 'boost_14d', label: '14 dni wyróżnienia', price: '34 zł' },
                                    { id: 'boost_30d', label: '30 dni wyróżnienia', price: '59 zł' },
                                ].map((plan) => {
                                    const active = promoteForm.data.plan === plan.id;
                                    return (
                                        <button
                                            key={plan.id}
                                            type="button"
                                            onClick={() => promoteForm.setData('plan', plan.id)}
                                            className={`p-3.5 rounded-xl border text-left transition-all ${
                                                active
                                                    ? 'bg-white dark:bg-slate-900 border-amber-500 ring-2 ring-amber-400/25 shadow-xs'
                                                    : 'bg-white/85 dark:bg-slate-900/60 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                                            }`}
                                        >
                                            <p className="text-xs font-bold text-[#0F172A] dark:text-white">{plan.label}</p>
                                            <p className="text-lg font-extrabold text-amber-600 dark:text-amber-400 mt-1">{plan.price}</p>
                                            <p className="text-[11px] text-[#64748B] dark:text-slate-400">Odznaka + priorytet na liście</p>
                                        </button>
                                    );
                                })}
                            </div>
                            <div className="flex flex-wrap items-end justify-between gap-3">
                                <div className="w-full sm:w-64">
                                    <Select
                                        label="Metoda płatności"
                                        value={promoteForm.data.payment_method}
                                        onChange={(e) => promoteForm.setData('payment_method', e.target.value)}
                                    >
                                        {payoutAccount.stripe_configured && (
                                            <option value="stripe_checkout">Stripe (BLIK / Karta / Przelewy24)</option>
                                        )}
                                        <option value="local_blik_sim">BLIK</option>
                                        <option value="local_card_sim">Karta płatnicza</option>
                                        <option value="wallet_sim">Portfel uczniowski</option>
                                    </Select>
                                </div>
                                <Button type="submit" loading={promoteForm.processing} icon={<Sparkles className="h-4 w-4" />}>
                                    {tutorProfile.is_promoted ? 'Przedłuż promowanie' : 'Aktywuj promowanie'}
                                </Button>
                            </div>
                        </form>
                    </Card>

                    <PayoutAccountCard payoutAccount={payoutAccount} />
                </div>

                {/* Przedmioty korepetytora */}
                <div className="space-y-6">
                    <Card>
                        <CardHeader title="Dodaj przedmiot" description="Ustaw osobną cenę i poziom." />
                        <form onSubmit={submitSubject} className="space-y-3">
                            <Select
                                label="Przedmiot"
                                value={subjectForm.data.subject_id}
                                onChange={(e) => subjectForm.setData('subject_id', e.target.value)}
                            >
                                {availableSubjects.map((s) => (
                                    <option key={s.id} value={s.id}>{s.name}</option>
                                ))}
                            </Select>
                            <Select
                                label="Poziom"
                                value={subjectForm.data.level}
                                onChange={(e) => subjectForm.setData('level', e.target.value)}
                            >
                                {allLevels.map((l) => (
                                    <option key={l.slug} value={l.slug}>{l.label}</option>
                                ))}
                            </Select>
                            <Input
                                label="Cena (zł / godz.)"
                                type="number"
                                min={priceLimits.min}
                                max={priceLimits.max}
                                value={subjectForm.data.price_per_hour}
                                onChange={(e) => subjectForm.setData('price_per_hour', Number(e.target.value))}
                                error={subjectForm.errors.price_per_hour}
                            />
                            <Button type="submit" className="w-full" size="sm" loading={subjectForm.processing} icon={<BookPlus className="h-4 w-4" />}>
                                Dodaj przedmiot
                            </Button>
                        </form>
                    </Card>

                    <Card>
                        <CardHeader title={`Twoje przedmioty (${tutorProfile.subjects.length})`} />
                        {tutorProfile.subjects.length === 0 ? (
                            <p className="text-xs text-[#64748B] dark:text-slate-400">Dodaj przynajmniej jeden przedmiot, aby pojawiać się w wyszukiwarce.</p>
                        ) : (
                            <div className="space-y-2.5">
                                {tutorProfile.subjects.map((ts) => (
                                    <div key={ts.id} className="p-3 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/60 dark:bg-slate-800/40 flex items-center justify-between gap-2">
                                        <div>
                                            <p className="text-sm font-bold text-[#0F172A] dark:text-white">{ts.subject_name}</p>
                                            <div className="flex items-center gap-1.5 mt-1">
                                                <Badge variant="neutral">{allLevels.find((l) => l.slug === ts.level)?.label ?? ts.level}</Badge>
                                                <span className="text-xs font-bold text-[#2563EB] dark:text-sky-400">{ts.price_per_hour.toFixed(0)} zł/h</span>
                                            </div>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => router.delete(route('tutor.subjects.remove', ts.id), { preserveScroll: true })}
                                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                                            title="Usuń przedmiot"
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </Card>
                </div>
            </div>
        </AppLayout>
    );
}
