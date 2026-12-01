import { Head, Link, router, usePage } from '@inertiajs/react';
import { Eye, Lock, MessageSquare, MessagesSquare, Pin, Plus, Search, ThumbsUp } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { PublicLayout } from '@/Layouts/PublicLayout';
import { PageProps, PaginatedData, SubjectItem } from '@/types';
import { Avatar } from '@/Components/ui/Avatar';
import { Badge } from '@/Components/ui/Badge';
import { Button } from '@/Components/ui/Button';
import { Card } from '@/Components/ui/Card';
import { EmptyState } from '@/Components/ui/EmptyState';
import { Select } from '@/Components/ui/Input';
import { Pagination } from '@/Components/ui/Pagination';

interface ForumTopicRow {
    id: number;
    title: string;
    slug: string;
    excerpt: string;
    category: string;
    category_label: string;
    subject_name: string | null;
    subject_slug: string | null;
    views_count: number;
    replies_count: number;
    likes_count: number;
    is_pinned: boolean;
    is_locked: boolean;
    author_name: string;
    author_avatar: string | null;
    last_activity: string;
}

export default function ForumIndex({
    topics,
    subjects,
    categories,
    filters,
}: {
    topics: PaginatedData<ForumTopicRow>;
    subjects: SubjectItem[];
    categories: Record<string, string>;
    filters: { search?: string; category?: string; subject?: string };
}) {
    const { auth } = usePage<PageProps>().props;
    const [search, setSearch] = useState(filters.search ?? '');

    function applyFilter(next: Record<string, string | undefined>) {
        router.get(
            route('forum.index'),
            {
                search: next.search !== undefined ? next.search : filters.search,
                category: next.category !== undefined ? next.category : filters.category,
                subject: next.subject !== undefined ? next.subject : filters.subject,
            },
            { preserveState: true, replace: true }
        );
    }

    function submitSearch(e: FormEvent) {
        e.preventDefault();
        applyFilter({ search: search || undefined });
    }

    return (
        <PublicLayout>
            <Head title="Forum uczniowskie" />

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
                {/* Nawigacja modułu Wiedza */}
                <div className="flex flex-wrap items-center gap-2 mb-6">
                    <Link href={route('community.index')} className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-white border border-slate-200 text-[#64748B] hover:text-[#0F172A]">
                        Zadania Q&amp;A
                    </Link>
                    <Link href={route('forum.index')} className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-[#2563EB] text-white">
                        Forum dyskusyjne
                    </Link>
                    <Link href={route('blog.index')} className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-white border border-slate-200 text-[#64748B] hover:text-[#0F172A]">
                        Blogi i poradniki
                    </Link>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A]">Forum dyskusyjne uczniów</h1>
                        <p className="text-sm text-[#64748B] mt-1">
                            Rozmawiaj o maturze, wymieniaj się notatkami, metodami nauki i doświadczeniami ze szkół.
                        </p>
                    </div>
                    <Link href={auth.user ? route('forum.create') : route('login')}>
                        <Button variant="primary" size="lg" icon={<Plus className="h-4 w-4" />}>
                            Nowy wątek (+10 pkt)
                        </Button>
                    </Link>
                </div>

                {/* Filtry */}
                <Card className="mb-7" padding="sm">
                    <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center">
                        <form onSubmit={submitSearch} className="flex-1 flex gap-2">
                            <div className="relative flex-1">
                                <Search className="h-4 w-4 text-[#64748B] absolute left-3.5 top-3" />
                                <input
                                    type="text"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Szukaj wątków na forum..."
                                    className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#2563EB]"
                                />
                            </div>
                            <Button type="submit">Szukaj</Button>
                        </form>

                        <div className="w-full md:w-56">
                            <Select
                                value={filters.subject ?? ''}
                                onChange={(e) => applyFilter({ subject: e.target.value || undefined })}
                            >
                                <option value="">Wszystkie przedmioty</option>
                                {subjects.map((s) => (
                                    <option key={s.id} value={s.slug}>{s.name}</option>
                                ))}
                            </Select>
                        </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5 mt-3 pt-3 border-t border-slate-100">
                        <button
                            type="button"
                            onClick={() => applyFilter({ category: undefined })}
                            className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                                !filters.category
                                    ? 'bg-[#7C3AED] text-white border-[#7C3AED]'
                                    : 'bg-white text-[#64748B] border-slate-200 hover:border-slate-300'
                            }`}
                        >
                            Wszystkie działy
                        </button>
                        {Object.entries(categories).map(([slug, label]) => {
                            const active = filters.category === slug;
                            return (
                                <button
                                    key={slug}
                                    type="button"
                                    onClick={() => applyFilter({ category: active ? undefined : slug })}
                                    className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                                        active
                                            ? 'bg-[#7C3AED] text-white border-[#7C3AED]'
                                            : 'bg-white text-[#64748B] border-slate-200 hover:border-slate-300'
                                    }`}
                                >
                                    {label}
                                </button>
                            );
                        })}
                    </div>
                </Card>

                {topics.data.length === 0 ? (
                    <EmptyState
                        icon={<MessagesSquare className="h-6 w-6" />}
                        title="Brak wątków w tym dziale"
                        description="Załóż pierwszą dyskusję i zaproś innych uczniów do rozmowy!"
                        action={
                            <Link href={auth.user ? route('forum.create') : route('login')}>
                                <Button>Załóż pierwszy wątek</Button>
                            </Link>
                        }
                    />
                ) : (
                    <div className="space-y-3.5">
                        {topics.data.map((topic) => (
                            <Link key={topic.id} href={route('forum.show', topic.slug)} className="block group">
                                <Card hoverable padding="sm">
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                        <div className="space-y-1.5 min-w-0">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <Badge variant="secondary">{topic.category_label}</Badge>
                                                {topic.subject_name && <Badge variant="primary">{topic.subject_name}</Badge>}
                                                {topic.is_pinned && (
                                                    <Badge variant="success">
                                                        <Pin className="h-3 w-3" /> Przypięty
                                                    </Badge>
                                                )}
                                                {topic.is_locked && (
                                                    <Badge variant="neutral">
                                                        <Lock className="h-3 w-3" /> Zamknięty
                                                    </Badge>
                                                )}
                                            </div>
                                            <h2 className="text-base font-bold text-[#0F172A] group-hover:text-[#2563EB] transition-colors">
                                                {topic.title}
                                            </h2>
                                            <p className="text-xs text-[#64748B] line-clamp-2">{topic.excerpt}</p>
                                            <div className="flex items-center gap-2 text-[11px] text-[#64748B] pt-1">
                                                <Avatar name={topic.author_name} src={topic.author_avatar} size="xs" />
                                                <span className="font-semibold text-[#0F172A]">{topic.author_name}</span>
                                                <span>• ostatnia aktywność {topic.last_activity}</span>
                                            </div>
                                        </div>

                                        <div className="flex sm:flex-col items-end justify-between gap-2 shrink-0 text-xs text-[#64748B]">
                                            <span className="inline-flex items-center gap-1 font-semibold text-[#0F172A]">
                                                <MessageSquare className="h-3.5 w-3.5 text-[#2563EB]" /> {topic.replies_count} wpisów
                                            </span>
                                            <div className="flex items-center gap-3 text-[11px]">
                                                <span className="inline-flex items-center gap-1">
                                                    <ThumbsUp className="h-3 w-3" /> {topic.likes_count}
                                                </span>
                                                <span className="inline-flex items-center gap-1">
                                                    <Eye className="h-3 w-3" /> {topic.views_count}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </Card>
                            </Link>
                        ))}
                        <Pagination links={topics.links} />
                    </div>
                )}
            </div>
        </PublicLayout>
    );
}
