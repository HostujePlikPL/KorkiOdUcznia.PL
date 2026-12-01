import { Head, Link, router, usePage } from '@inertiajs/react';
import { Award, CheckCircle2, Eye, HelpCircle, MessageSquare, Pin, Plus, Search } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { PublicLayout } from '@/Layouts/PublicLayout';
import { PageProps, PaginatedData, SubjectItem } from '@/types';
import { Avatar } from '@/Components/ui/Avatar';
import { Badge } from '@/Components/ui/Badge';
import { Button } from '@/Components/ui/Button';
import { Card, CardHeader } from '@/Components/ui/Card';
import { EmptyState } from '@/Components/ui/EmptyState';
import { Pagination } from '@/Components/ui/Pagination';
import { AdSlot } from '@/Components/AdSlot';

interface QuestionCard {
    id: number;
    title: string;
    slug: string;
    excerpt: string;
    grade_level: string | null;
    difficulty: 'latwe' | 'srednie' | 'trudne';
    is_urgent: boolean;
    status: string;
    is_pinned: boolean;
    answers_count: number;
    views_count: number;
    subject_name: string;
    subject_slug: string;
    subject_color: string;
    author_name: string;
    author_avatar: string | null;
    created_at: string;
}

interface LeaderItem {
    id: number;
    name: string;
    avatar_url: string | null;
    points: number;
    can_teach: boolean;
}

export default function CommunityIndex({
    questions,
    subjects,
    leaderboard,
    filters,
}: {
    questions: PaginatedData<QuestionCard>;
    subjects: SubjectItem[];
    leaderboard: LeaderItem[];
    filters: { search?: string; subject?: string; status?: string };
}) {
    const { auth } = usePage<PageProps>().props;
    const [search, setSearch] = useState(filters.search ?? '');

    function applyFilter(next: Record<string, string | undefined>) {
        router.get(
            route('community.index'),
            {
                search: next.search !== undefined ? next.search : filters.search,
                subject: next.subject !== undefined ? next.subject : filters.subject,
                status: next.status !== undefined ? next.status : filters.status,
            },
            { preserveState: true, replace: true }
        );
    }

    function handleSearch(e: FormEvent) {
        e.preventDefault();
        applyFilter({ search: search || undefined });
    }

    return (
        <PublicLayout>
            <Head title="Społeczność i zadania Q&A" />

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
                {/* Nawigacja modułu Wiedza */}
                <div className="flex flex-wrap items-center gap-2 mb-6">
                    <Link href={route('community.index')} className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-[#2563EB] text-white">
                        Zadania Q&amp;A
                    </Link>
                    <Link href={route('forum.index')} className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-white border border-slate-200 text-[#64748B] hover:text-[#0F172A]">
                        Forum dyskusyjne
                    </Link>
                    <Link href={route('blog.index')} className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-white border border-slate-200 text-[#64748B] hover:text-[#0F172A]">
                        Blogi i poradniki
                    </Link>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A]">Społeczność uczniowska i zadania</h1>
                        <p className="text-sm text-[#64748B] mt-1">
                            Zadaj pytanie, wrzuć zdjęcie zadania, pomagaj rówieśnikom i zdobywaj punkty do rankingu.
                        </p>
                    </div>
                    <Link href={auth.user ? route('community.create') : route('login')}>
                        <Button variant="primary" size="lg" icon={<Plus className="h-4 w-4" />}>
                            Zadaj pytanie (+10 pkt)
                        </Button>
                    </Link>
                </div>

                {/* Pasek wyszukiwania i filtrów */}
                <Card className="mb-7" padding="sm">
                    <div className="flex flex-col md:flex-row gap-3">
                        <form onSubmit={handleSearch} className="flex-1 flex gap-2">
                            <div className="relative flex-1">
                                <Search className="h-4 w-4 text-[#64748B] absolute left-3.5 top-3" />
                                <input
                                    type="text"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Szukaj zadań, np. delta, równanie kwadratowe, Python..."
                                    className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#2563EB]"
                                />
                            </div>
                            <Button type="submit" size="md">Szukaj</Button>
                        </form>

                        <div className="flex items-center gap-1.5">
                            {[
                                { value: '', label: 'Wszystkie' },
                                { value: 'open', label: 'Otwarte' },
                                { value: 'solved', label: 'Rozwiązane' },
                            ].map((st) => (
                                <Button
                                    key={st.value}
                                    size="sm"
                                    variant={(filters.status ?? '') === st.value ? 'secondary' : 'outline'}
                                    onClick={() => applyFilter({ status: st.value || undefined })}
                                >
                                    {st.label}
                                </Button>
                            ))}
                        </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5 mt-3 pt-3 border-t border-slate-100">
                        <button
                            type="button"
                            onClick={() => applyFilter({ subject: undefined })}
                            className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                                !filters.subject
                                    ? 'bg-[#2563EB] text-white border-[#2563EB]'
                                    : 'bg-white text-[#64748B] border-slate-200 hover:border-slate-300'
                            }`}
                        >
                            Wszystkie przedmioty
                        </button>
                        {subjects.map((s) => {
                            const active = filters.subject === s.slug;
                            return (
                                <button
                                    key={s.id}
                                    type="button"
                                    onClick={() => applyFilter({ subject: active ? undefined : s.slug })}
                                    className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                                        active
                                            ? 'bg-[#2563EB] text-white border-[#2563EB]'
                                            : 'bg-white text-[#64748B] border-slate-200 hover:border-slate-300'
                                    }`}
                                >
                                    {s.name}
                                </button>
                            );
                        })}
                    </div>
                </Card>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-7">
                    {/* Lista pytań */}
                    <div className="lg:col-span-2 space-y-4">
                        {questions.data.length === 0 ? (
                            <EmptyState
                                icon={<HelpCircle className="h-6 w-6" />}
                                title="Brak zadań dla wybranych filtrów"
                                description="Bądź pierwszą osobą, która zada pytanie z tego przedmiotu!"
                                action={
                                    <Link href={route('community.create')}>
                                        <Button>Dodaj pytanie</Button>
                                    </Link>
                                }
                            />
                        ) : (
                            <>
                                {questions.data.map((q) => (
                                    <Link key={q.id} href={route('community.show', q.slug)} className="block group">
                                        <Card hoverable>
                                            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <Badge variant="primary">{q.subject_name}</Badge>
                                                    {q.grade_level && <Badge variant="neutral">{q.grade_level}</Badge>}
                                                    {q.is_urgent && <Badge variant="danger">Pilne!</Badge>}
                                                    {q.difficulty === 'trudne' && <Badge variant="secondary">Trudne</Badge>}
                                                    {q.is_pinned && (
                                                        <Badge variant="secondary">
                                                            <Pin className="h-3 w-3" /> Przypięte
                                                        </Badge>
                                                    )}
                                                </div>
                                                <Badge variant={q.status === 'solved' ? 'success' : 'warning'}>
                                                    {q.status === 'solved' ? (
                                                        <>
                                                            <CheckCircle2 className="h-3 w-3" /> Rozwiązane
                                                        </>
                                                    ) : (
                                                        'Otwarte'
                                                    )}
                                                </Badge>
                                            </div>

                                            <h2 className="text-lg font-bold text-[#0F172A] group-hover:text-[#2563EB] transition-colors">
                                                {q.title}
                                            </h2>
                                            <p className="text-sm text-[#64748B] mt-1.5 line-clamp-2">{q.excerpt}</p>

                                            <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-[#64748B]">
                                                <div className="flex items-center gap-2">
                                                    <Avatar name={q.author_name} src={q.author_avatar} size="xs" />
                                                    <span className="font-semibold text-[#0F172A]">{q.author_name}</span>
                                                    <span>• {q.created_at}</span>
                                                </div>
                                                <div className="flex items-center gap-4">
                                                    <span className="inline-flex items-center gap-1">
                                                        <MessageSquare className="h-3.5 w-3.5" /> {q.answers_count} odp.
                                                    </span>
                                                    <span className="inline-flex items-center gap-1">
                                                        <Eye className="h-3.5 w-3.5" /> {q.views_count}
                                                    </span>
                                                </div>
                                            </div>
                                        </Card>
                                    </Link>
                                ))}
                                <Pagination links={questions.links} />
                            </>
                        )}
                    </div>

                    {/* Ranking użytkowników (Punkty) */}
                    <div className="space-y-5">
                        <Card>
                            <CardHeader
                                title="Ranking pomocnych uczniów"
                                description="Punkty za pytania (+10), odpowiedzi (+15), polubienia (+5) i najlepsze rozwiązania (+25)."
                                action={<Award className="h-5 w-5 text-amber-500" />}
                            />
                            <div className="space-y-3">
                                {leaderboard.map((u, idx) => (
                                    <div key={u.id} className="flex items-center justify-between gap-3">
                                        <div className="flex items-center gap-2.5 min-w-0">
                                            <span
                                                className={`w-6 h-6 rounded-full text-xs font-extrabold flex items-center justify-center shrink-0 ${
                                                    idx === 0
                                                        ? 'bg-amber-100 text-amber-700'
                                                        : idx === 1
                                                          ? 'bg-slate-200 text-slate-700'
                                                          : idx === 2
                                                            ? 'bg-orange-100 text-orange-700'
                                                            : 'bg-slate-100 text-[#64748B]'
                                                }`}
                                            >
                                                {idx + 1}
                                            </span>
                                            <Avatar name={u.name} src={u.avatar_url} size="xs" />
                                            <div className="min-w-0">
                                                <p className="text-xs font-bold text-[#0F172A] truncate">{u.name}</p>
                                                {u.can_teach && <p className="text-[10px] text-[#2563EB]">Korepetytor</p>}
                                            </div>
                                        </div>
                                        <span className="text-xs font-extrabold text-[#0F172A] shrink-0">{u.points} pkt</span>
                                    </div>
                                ))}
                            </div>
                        </Card>

                        <AdSlot slotKey="community_feed" compact />
                    </div>
                </div>
            </div>
        </PublicLayout>
    );
}
