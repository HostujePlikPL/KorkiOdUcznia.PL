import { Head, Link, router, usePage } from '@inertiajs/react';
import { BookOpen, Clock, Eye, Heart, MessageSquare, PenLine, Search, Sparkles } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { PublicLayout } from '@/Layouts/PublicLayout';
import { PageProps, PaginatedData, SubjectItem } from '@/types';
import { Avatar } from '@/Components/ui/Avatar';
import { Badge } from '@/Components/ui/Badge';
import { Button } from '@/Components/ui/Button';
import { Card } from '@/Components/ui/Card';
import { EmptyState } from '@/Components/ui/EmptyState';
import { Pagination } from '@/Components/ui/Pagination';

interface BlogCard {
    id: number;
    title: string;
    slug: string;
    excerpt: string;
    cover_url: string | null;
    difficulty_level: string;
    reading_time_minutes: number;
    tags: string[];
    views_count: number;
    likes_count: number;
    comments_count: number;
    is_featured: boolean;
    subject_name: string;
    subject_slug: string;
    subject_color: string;
    author_id: number;
    author_name: string;
    author_avatar: string | null;
    author_is_tutor: boolean;
    created_at: string;
}

const levelLabels: Record<string, string> = {
    podstawowy: 'Poziom podstawowy',
    sredni: 'Poziom średni',
    rozszerzony: 'Poziom rozszerzony',
};

export default function BlogIndex({
    posts,
    subjects,
    filters,
}: {
    posts: PaginatedData<BlogCard>;
    subjects: SubjectItem[];
    filters: { search?: string; subject?: string; level?: string };
}) {
    const { auth } = usePage<PageProps>().props;
    const [search, setSearch] = useState(filters.search ?? '');

    function applyFilter(next: Record<string, string | undefined>) {
        router.get(
            route('blog.index'),
            {
                search: next.search !== undefined ? next.search : filters.search,
                subject: next.subject !== undefined ? next.subject : filters.subject,
                level: next.level !== undefined ? next.level : filters.level,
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
            <Head title="Blogi i poradniki edukacyjne" />

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
                {/* Nawigacja modułu Wiedza */}
                <div className="flex flex-wrap items-center gap-2 mb-6">
                    <Link href={route('community.index')} className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-white border border-slate-200 text-[#64748B] hover:text-[#0F172A]">
                        Zadania Q&amp;A
                    </Link>
                    <Link href={route('forum.index')} className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-white border border-slate-200 text-[#64748B] hover:text-[#0F172A]">
                        Forum dyskusyjne
                    </Link>
                    <Link href={route('blog.index')} className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-[#2563EB] text-white">
                        Blogi i poradniki
                    </Link>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A]">Blogi i tłumaczenia tematów</h1>
                        <p className="text-sm text-[#64748B] mt-1">
                            Uczniowie i korepetytorzy tłumaczą trudne zagadnienia prostym językiem — od podstaw aż po maturę.
                        </p>
                    </div>
                    <Link href={auth.user ? route('blog.create') : route('login')}>
                        <Button variant="primary" size="lg" icon={<PenLine className="h-4 w-4" />}>
                            Napisz poradnik (+30 pkt)
                        </Button>
                    </Link>
                </div>

                {/* Filtry */}
                <Card className="mb-8" padding="sm">
                    <div className="flex flex-col md:flex-row gap-3">
                        <form onSubmit={submitSearch} className="flex-1 flex gap-2">
                            <div className="relative flex-1">
                                <Search className="h-4 w-4 text-[#64748B] absolute left-3.5 top-3" />
                                <input
                                    type="text"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Szukaj tematu, np. funkcja kwadratowa, Python, rozprawka..."
                                    className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#2563EB]"
                                />
                            </div>
                            <Button type="submit">Szukaj</Button>
                        </form>

                        <div className="flex flex-wrap items-center gap-1.5">
                            {[
                                { id: '', label: 'Wszystkie poziomy' },
                                { id: 'podstawowy', label: 'Podstawowy' },
                                { id: 'sredni', label: 'Średni' },
                                { id: 'rozszerzony', label: 'Rozszerzony' },
                            ].map((lvl) => (
                                <Button
                                    key={lvl.id}
                                    size="sm"
                                    variant={(filters.level ?? '') === lvl.id ? 'secondary' : 'outline'}
                                    onClick={() => applyFilter({ level: lvl.id || undefined })}
                                >
                                    {lvl.label}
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

                {posts.data.length === 0 ? (
                    <EmptyState
                        icon={<BookOpen className="h-6 w-6" />}
                        title="Brak poradników w tej kategorii"
                        description="Wytłumacz wybrany temat krok po kroku i zdobądź +30 pkt społeczności!"
                        action={
                            <Link href={auth.user ? route('blog.create') : route('login')}>
                                <Button>Napisz pierwszy artykuł</Button>
                            </Link>
                        }
                    />
                ) : (
                    <>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {posts.data.map((post) => (
                                <Link key={post.id} href={route('blog.show', post.slug)} className="block group">
                                    <Card hoverable padding="none" className="h-full overflow-hidden flex flex-col justify-between">
                                        <div>
                                            {post.cover_url ? (
                                                <img src={post.cover_url} alt={post.title} className="w-full h-40 object-cover" />
                                            ) : (
                                                <div
                                                    className="h-24 w-full px-5 flex items-center justify-between"
                                                    style={{ backgroundColor: `${post.subject_color}14` }}
                                                >
                                                    <Badge variant="primary">{post.subject_name}</Badge>
                                                    {post.is_featured && (
                                                        <Badge variant="secondary">
                                                            <Sparkles className="h-3 w-3" /> Polecany
                                                        </Badge>
                                                    )}
                                                </div>
                                            )}

                                            <div className="p-5">
                                                <div className="flex flex-wrap items-center gap-2 mb-2 text-[11px] text-[#64748B]">
                                                    {post.cover_url && <Badge variant="primary">{post.subject_name}</Badge>}
                                                    <span>{levelLabels[post.difficulty_level] ?? post.difficulty_level}</span>
                                                    <span>•</span>
                                                    <span className="inline-flex items-center gap-1">
                                                        <Clock className="h-3 w-3" /> {post.reading_time_minutes} min czytania
                                                    </span>
                                                </div>

                                                <h2 className="text-base font-extrabold text-[#0F172A] group-hover:text-[#2563EB] transition-colors line-clamp-2">
                                                    {post.title}
                                                </h2>
                                                <p className="text-xs text-[#64748B] mt-2 line-clamp-3 leading-relaxed">
                                                    {post.excerpt}
                                                </p>

                                                {post.tags.length > 0 && (
                                                    <div className="flex flex-wrap gap-1 mt-3">
                                                        {post.tags.slice(0, 3).map((tag) => (
                                                            <span key={tag} className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-[#64748B]">
                                                                #{tag}
                                                            </span>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        <div className="px-5 py-3.5 border-t border-slate-100 flex items-center justify-between text-xs text-[#64748B]">
                                            <div className="flex items-center gap-2 min-w-0">
                                                <Avatar name={post.author_name} src={post.author_avatar} size="xs" />
                                                <span className="font-semibold text-[#0F172A] truncate">{post.author_name}</span>
                                            </div>
                                            <div className="flex items-center gap-3 shrink-0">
                                                <span className="inline-flex items-center gap-1">
                                                    <Heart className="h-3.5 w-3.5 text-rose-500" /> {post.likes_count}
                                                </span>
                                                <span className="inline-flex items-center gap-1">
                                                    <MessageSquare className="h-3.5 w-3.5" /> {post.comments_count}
                                                </span>
                                                <span className="inline-flex items-center gap-1">
                                                    <Eye className="h-3.5 w-3.5" /> {post.views_count}
                                                </span>
                                            </div>
                                        </div>
                                    </Card>
                                </Link>
                            ))}
                        </div>
                        <Pagination links={posts.links} />
                    </>
                )}
            </div>
        </PublicLayout>
    );
}
