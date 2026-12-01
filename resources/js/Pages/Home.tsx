import { Head, Link, router } from '@inertiajs/react';
import {
    ArrowRight,
    Award,
    BookOpen,
    CheckCircle2,
    ChevronDown,
    MessageCircle,
    Search,
    ShieldCheck,
    Sparkles,
    Star,
    Users,
    Video,
} from 'lucide-react';
import { FormEvent, useState } from 'react';
import { PublicLayout } from '@/Layouts/PublicLayout';
import { SubjectItem, TutorCardItem } from '@/types';
import { Avatar } from '@/Components/ui/Avatar';
import { AdSlot } from '@/Components/AdSlot';
import { Badge } from '@/Components/ui/Badge';
import { Button } from '@/Components/ui/Button';
import { Card } from '@/Components/ui/Card';
import { SubjectIcon } from '@/Components/ui/SubjectIcon';
import { TutorCard } from '@/Components/ui/TutorCard';

interface HomeQuestion {
    id: number;
    title: string;
    slug: string;
    status: string;
    answers_count: number;
    subject_name: string;
    subject_color: string;
    author_name: string;
    created_at: string;
}

interface HomeReview {
    id: number;
    rating: number;
    comment: string;
    student_name: string;
    student_avatar: string | null;
    tutor_name: string;
    subject_name: string;
}

const faqs = [
    {
        q: 'Kto może zostać korepetytorem na KorkiOdUcznia.pl?',
        a: 'Każdy uczeń szkoły średniej, student lub absolwent, który dobrze rozumie wybrany przedmiot i chce pomagać rówieśnikom. W ustawieniach konta możesz włączyć jednocześnie tryb ucznia i korepetytora.',
    },
    {
        q: 'Jak wygląda bezpieczeństwo osób niepełnoletnich?',
        a: 'Konta osób poniżej 18 roku życia są oznaczane jako wymagające zgody rodzica lub opiekuna prawnego, domyślnie ukrywają wiek publicznie i działają w ramach moderowanej komunikacji zgodnej z RODO.',
    },
    {
        q: 'Jak rozliczane są płatności za lekcje?',
        a: 'Stawka każdej lekcji jest widoczna od razu przed rezerwacją. Po zakończonych zajęciach uczeń może opłacić lekcję oraz przekazać korepetytorowi dobrowolny napiwek bez dodatkowej prowizji.',
    },
    {
        q: 'Jak działa wirtualna klasa podczas lekcji?',
        a: 'Po potwierdzeniu rezerwacji uczeń i korepetytor wchodzą do wspólnego pokoju lekcji z interaktywną tablicą, wspólnymi notatkami, timerem, czatem oraz rozmową wideo i głosową na żywo.',
    },
];

export default function Home({
    subjects,
    featuredTutors,
    recentQuestions,
    reviews,
    stats,
}: {
    subjects: SubjectItem[];
    featuredTutors: TutorCardItem[];
    recentQuestions: HomeQuestion[];
    reviews: HomeReview[];
    stats: {
        tutors_count: number;
        students_count: number;
        lessons_count: number;
        questions_count: number;
    };
}) {
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedSubject, setSelectedSubject] = useState('');
    const [openFaq, setOpenFaq] = useState<number | null>(0);

    function handleSearch(e: FormEvent) {
        e.preventDefault();
        router.get(route('tutors.index'), {
            search: searchQuery || undefined,
            subject: selectedSubject || undefined,
        });
    }

    return (
        <PublicLayout>
            <Head title="Korepetycje od uczniów dla uczniów" />

            {/* HERO */}
            <section className="relative overflow-hidden bg-gradient-to-b from-slate-50 via-white to-[#F8FAFC] dark:from-[#0B1120] dark:via-[#0F172A] dark:to-[#0B1120] border-b border-slate-200/80 dark:border-slate-800">
                <div
                    className="pointer-events-none absolute inset-x-0 -top-24 h-72 opacity-50 dark:opacity-35 blur-3xl"
                    style={{
                        background:
                            'radial-gradient(60% 60% at 50% 30%, rgba(37, 99, 235, 0.22), rgba(124, 58, 237, 0.14), transparent)',
                    }}
                />
                <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24">
                    <div className="max-w-3xl mx-auto text-center">
                        <Badge variant="primary" className="mb-5 px-3.5 py-1 text-xs font-semibold">
                            <Sparkles className="h-3.5 w-3.5" />
                            Nowoczesny polski marketplace korepetycji rówieśniczych
                        </Badge>

                        <h1 className="text-3xl sm:text-5xl lg:text-[52px] font-extrabold text-[#0F172A] dark:text-white tracking-tight leading-[1.12]">
                            Uczniowie pomagają uczniom.{' '}
                            <span className="text-[#2563EB] dark:text-sky-400">Ucz się i zarabiaj</span> na swojej wiedzy.
                        </h1>

                        <p className="mt-5 text-base sm:text-lg text-[#475569] dark:text-slate-300 max-w-2xl mx-auto leading-relaxed">
                            Zrozum trudne tematy z pomocą starszych kolegów, finalistów olimpiad i studentów.
                            Rezerwuj lekcje 1-na-1, rozwiązuj zadania w społeczności i ucz się w wirtualnej klasie.
                        </p>

                        {/* Wyszukiwarka korepetytorów */}
                        <form
                            onSubmit={handleSearch}
                            className="mt-8 bg-white dark:bg-slate-900 p-2 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-[0_14px_36px_rgba(15,23,42,0.08)] dark:shadow-[0_14px_36px_rgba(0,0,0,0.45)] flex flex-col sm:flex-row gap-2"
                        >
                            <div className="flex-1 flex items-center gap-2.5 px-3">
                                <Search className="h-4 w-4 text-[#64748B] dark:text-slate-400 shrink-0" />
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Czego chcesz się nauczyć? np. matura z matematyki, Python..."
                                    className="w-full py-2.5 text-sm bg-transparent text-[#0F172A] dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none"
                                />
                            </div>
                            <select
                                value={selectedSubject}
                                onChange={(e) => setSelectedSubject(e.target.value)}
                                className="sm:w-48 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-sm text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#2563EB]"
                            >
                                <option value="">Wszystkie przedmioty</option>
                                {subjects.map((s) => (
                                    <option key={s.id} value={s.slug}>
                                        {s.name}
                                    </option>
                                ))}
                            </select>
                            <Button type="submit" size="lg" className="sm:px-6 shrink-0">
                                Szukaj korepetytora
                            </Button>
                        </form>

                        {/* Statystyki z bazy */}
                        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-xs sm:text-sm text-[#475569] dark:text-slate-400">
                            <span className="inline-flex items-center gap-1.5">
                                <Users className="h-4 w-4 text-[#2563EB] dark:text-sky-400" />
                                <strong className="text-[#0F172A] dark:text-white">{stats.tutors_count}</strong> aktywnych korepetytorów
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                                <BookOpen className="h-4 w-4 text-[#7C3AED] dark:text-violet-400" />
                                <strong className="text-[#0F172A] dark:text-white">{stats.questions_count}</strong> pytań w społeczności
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                                <ShieldCheck className="h-4 w-4 text-[#10B981] dark:text-emerald-400" />
                                Zweryfikowane profile &amp; RODO
                            </span>
                        </div>
                    </div>
                </div>
            </section>

            {/* POPULARNE PRZEDMIOTY */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
                <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
                    <div>
                        <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] dark:text-white">Popularne przedmioty</h2>
                        <p className="text-sm text-[#64748B] dark:text-slate-400 mt-1">Wybierz kategorię i znajdź wsparcie dopasowane do Twojego poziomu.</p>
                    </div>
                    <Link href={route('tutors.index')} className="text-sm font-semibold text-[#2563EB] dark:text-sky-400 hover:underline inline-flex items-center gap-1">
                        Zobacz cały katalog <ArrowRight className="h-4 w-4" />
                    </Link>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
                    {subjects.map((subject) => (
                        <Link
                            key={subject.id}
                            href={`${route('tutors.index')}?subject=${subject.slug}`}
                            className="group bg-white dark:bg-slate-900/90 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-4 hover:border-[#2563EB]/50 dark:hover:border-sky-400/50 hover:shadow-md transition-all relative overflow-hidden"
                        >
                            <div className="absolute inset-x-0 top-0 h-1 opacity-85" style={{ backgroundColor: subject.color }} />
                            <div
                                className="h-10 w-10 rounded-xl flex items-center justify-center mb-3 transition-transform group-hover:scale-105"
                                style={{ backgroundColor: `${subject.color}20`, color: subject.color }}
                            >
                                <SubjectIcon name={subject.icon} className="h-5 w-5" />
                            </div>
                            <h3 className="text-sm font-bold text-[#0F172A] dark:text-white group-hover:text-[#2563EB] dark:group-hover:text-sky-400 transition-colors">
                                {subject.name}
                            </h3>
                            <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                                {subject.tutors_count ?? 0} korepetytorów
                            </p>
                        </Link>
                    ))}
                </div>
            </section>

            {/* POLECANI KOREPETYTORZY */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
                <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
                    <div>
                        <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] dark:text-white">Polecani korepetytorzy</h2>
                        <p className="text-sm text-[#64748B] dark:text-slate-400 mt-1">Najwyżej oceniani uczniowie i studenci gotowi pomóc Ci w tym tygodniu.</p>
                    </div>
                    <Link href={route('tutors.index')}>
                        <Button variant="outline" size="sm" icon={<ArrowRight className="h-4 w-4" />}>
                            Wszyscy korepetytorzy
                        </Button>
                    </Link>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {featuredTutors.map((tutor) => (
                        <TutorCard key={tutor.id} tutor={tutor} />
                    ))}
                </div>

                <div className="mt-10">
                    <AdSlot slotKey="home_banner" />
                </div>
            </section>

            {/* JAK DZIAŁA PLATFORMA */}
            <section id="jak-to-dziala" className="bg-white dark:bg-slate-950/60 border-y border-slate-200/80 dark:border-slate-800 py-16">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center max-w-2xl mx-auto mb-12">
                        <Badge variant="secondary" className="mb-3">Prosty proces w 3 krokach</Badge>
                        <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] dark:text-white">Jak działa KorkiOdUcznia.pl?</h2>
                        <p className="text-sm text-[#64748B] dark:text-slate-400 mt-2">Od znalezienia odpowiedniej osoby po wspólną lekcję na tablicy — wszystko w jednym miejscu.</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {[
                            {
                                step: '01',
                                title: 'Wybierz korepetytora i termin',
                                desc: 'Filtruj po przedmiocie, poziomie nauki, cenie oraz wolnych godzinach w kalendarzu.',
                                icon: Search,
                                color: 'text-[#2563EB] dark:text-sky-400 bg-blue-50 dark:bg-blue-950/50',
                            },
                            {
                                step: '02',
                                title: 'Omów temat na czacie',
                                desc: 'Wyślij zdjęcia zadań przed lekcją w bezpiecznych wiadomościach prywatnych.',
                                icon: MessageCircle,
                                color: 'text-[#7C3AED] dark:text-violet-400 bg-violet-50 dark:bg-violet-950/50',
                            },
                            {
                                step: '03',
                                title: 'Ucz się w wirtualnej klasie',
                                desc: 'Pracujcie wspólnie na tablicy interaktywnej, zapisujcie notatki i zbierajcie punkty.',
                                icon: Video,
                                color: 'text-[#10B981] dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50',
                            },
                        ].map((item) => {
                            const Icon = item.icon;
                            return (
                                <Card key={item.step} className="relative">
                                    <div className="flex items-center justify-between mb-4">
                                        <div className={`h-11 w-11 rounded-xl flex items-center justify-center ${item.color}`}>
                                            <Icon className="h-5 w-5" />
                                        </div>
                                        <span className="text-2xl font-extrabold text-slate-200 dark:text-slate-700 font-display">{item.step}</span>
                                    </div>
                                    <h3 className="text-base font-bold text-[#0F172A] dark:text-white">{item.title}</h3>
                                    <p className="text-sm text-[#64748B] dark:text-slate-400 mt-2 leading-relaxed">{item.desc}</p>
                                </Card>
                            );
                        })}
                    </div>
                </div>
            </section>

            {/* DLA OSÓB CHCĄCYCH UDZIELAĆ KOREPETYCJI */}
            <section id="dla-korepetytorow" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
                <div className="bg-[#0F172A] text-white rounded-3xl p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
                    <div>
                        <Badge variant="success" className="mb-4">Zarabiaj na swojej wiedzy</Badge>
                        <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight">
                            Jesteś dobry z matmy, angielskiego albo programowania? Ucz innych uczniów!
                        </h2>
                        <p className="text-sm sm:text-base text-slate-300 mt-4 leading-relaxed">
                            Jedno konto pozwala Ci zarówno uczyć się od innych, jak i prowadzić własne lekcje.
                            Sam ustalasz stawkę, godziny w kalendarzu i przedmioty, których nauczasz.
                        </p>
                        <ul className="mt-6 space-y-2.5 text-sm text-slate-200">
                            <li className="flex items-center gap-2.5">
                                <CheckCircle2 className="h-4 w-4 text-[#10B981] shrink-0" />
                                Elastyczny grafik dopasowany do planu lekcji i studiów
                            </li>
                            <li className="flex items-center gap-2.5">
                                <CheckCircle2 className="h-4 w-4 text-[#10B981] shrink-0" />
                                Buduj portfolio, zdobywaj opinie i odznakę zweryfikowanego korepetytora
                            </li>
                            <li className="flex items-center gap-2.5">
                                <CheckCircle2 className="h-4 w-4 text-[#10B981] shrink-0" />
                                Pomagaj w społeczności Q&amp;A i zdobywaj nowych uczniów
                            </li>
                        </ul>
                        <div className="mt-8 flex flex-wrap gap-3">
                            <Link href={`${route('register')}?role=tutor`}>
                                <Button variant="primary" size="lg">Zostań korepetytorem</Button>
                            </Link>
                            <Link href={route('community.index')}>
                                <Button variant="outline" size="lg" className="bg-transparent border-slate-700 text-white hover:bg-slate-800">
                                    Zobacz społeczność
                                </Button>
                            </Link>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="p-5 rounded-2xl bg-slate-800/80 border border-slate-700">
                            <Award className="h-6 w-6 text-[#10B981] mb-3" />
                            <p className="text-2xl font-extrabold">100%</p>
                            <p className="text-xs text-slate-400 mt-1">Swobody w wyborze stawek i godzin w kalendarzu</p>
                        </div>
                        <div className="p-5 rounded-2xl bg-slate-800/80 border border-slate-700">
                            <Users className="h-6 w-6 text-[#2563EB] mb-3" />
                            <p className="text-2xl font-extrabold">2 w 1</p>
                            <p className="text-xs text-slate-400 mt-1">Jedno konto dla trybu ucznia i korepetytora</p>
                        </div>
                        <div className="col-span-2 p-5 rounded-2xl bg-slate-800/80 border border-slate-700">
                            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Wirtualna klasa</p>
                            <p className="text-sm font-medium text-slate-200 mt-1.5">
                                Wbudowana tablica rysunkowa, wspólne notatki i timer lekcji bez instalowania zewnętrznych aplikacji.
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* SPOŁECZNOŚĆ UCZNIOWSKA */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
                <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
                    <div>
                        <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] dark:text-white">Społeczność uczniowska Q&amp;A</h2>
                        <p className="text-sm text-[#64748B] dark:text-slate-400 mt-1">Masz trudne zadanie domowe? Zadaj pytanie, zbieraj punkty i oznaczaj najlepsze rozwiązania.</p>
                    </div>
                    <Link href={route('community.index')}>
                        <Button variant="outline" size="sm" icon={<ArrowRight className="h-4 w-4" />}>
                            Przejdź do zadań
                        </Button>
                    </Link>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    {recentQuestions.map((q) => (
                        <Link key={q.id} href={route('community.show', q.slug)} className="block group">
                            <Card hoverable className="h-full flex flex-col justify-between">
                                <div>
                                    <div className="flex items-center justify-between gap-2 mb-3">
                                        <Badge variant="primary">{q.subject_name}</Badge>
                                        <Badge variant={q.status === 'solved' ? 'success' : 'neutral'}>
                                            {q.status === 'solved' ? 'Rozwiązane' : 'Otwarte'}
                                        </Badge>
                                    </div>
                                    <h3 className="text-base font-bold text-[#0F172A] dark:text-white group-hover:text-[#2563EB] dark:group-hover:text-sky-400 transition-colors line-clamp-2">
                                        {q.title}
                                    </h3>
                                </div>
                                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-[#64748B] dark:text-slate-400">
                                    <span>Autor: {q.author_name}</span>
                                    <span>{q.answers_count} odpowiedzi • {q.created_at}</span>
                                </div>
                            </Card>
                        </Link>
                    ))}
                </div>
            </section>

            {/* OPINIE */}
            {reviews.length > 0 && (
                <section className="bg-white dark:bg-slate-950/60 border-y border-slate-200/80 dark:border-slate-800 py-14">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                        <div className="text-center max-w-xl mx-auto mb-10">
                            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] dark:text-white">Co mówią uczniowie?</h2>
                            <p className="text-sm text-[#64748B] dark:text-slate-400 mt-1">Prawdziwe opinie po zakończonych lekcjach na platformie.</p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                            {reviews.map((rev) => (
                                <Card key={rev.id}>
                                    <div className="flex items-center gap-1 mb-3">
                                        {Array.from({ length: rev.rating }).map((_, idx) => (
                                            <Star key={idx} className="h-4 w-4 text-amber-400 fill-amber-400" />
                                        ))}
                                    </div>
                                    <p className="text-sm text-[#0F172A] dark:text-slate-200 leading-relaxed">„{rev.comment}”</p>
                                    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2.5">
                                        <Avatar name={rev.student_name} src={rev.student_avatar} size="sm" />
                                        <div className="text-xs">
                                            <p className="font-bold text-[#0F172A] dark:text-white">{rev.student_name}</p>
                                            <p className="text-[#64748B] dark:text-slate-400">{rev.subject_name} • u {rev.tutor_name}</p>
                                        </div>
                                    </div>
                                </Card>
                            ))}
                        </div>
                    </div>
                </section>
            )}

            {/* FAQ */}
            <section id="faq" className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
                <div className="text-center mb-10">
                    <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] dark:text-white">Najczęstsze pytania (FAQ)</h2>
                    <p className="text-sm text-[#64748B] dark:text-slate-400 mt-1">Wszystko, co warto wiedzieć przed pierwszą lekcją.</p>
                </div>

                <div className="space-y-3">
                    {faqs.map((faq, idx) => {
                        const isOpen = openFaq === idx;
                        return (
                            <div key={idx} className="bg-white dark:bg-slate-900/90 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                                <button
                                    type="button"
                                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 font-semibold text-sm text-[#0F172A] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                                >
                                    <span>{faq.q}</span>
                                    <ChevronDown className={`h-4 w-4 text-[#64748B] dark:text-slate-400 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                                </button>
                                {isOpen && (
                                    <div className="px-5 pb-4 text-sm text-[#64748B] dark:text-slate-300 leading-relaxed border-t border-slate-100 dark:border-slate-800 pt-3">
                                        {faq.a}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </section>
        </PublicLayout>
    );
}
