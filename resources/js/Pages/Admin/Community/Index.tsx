import { Head, Link, router } from '@inertiajs/react';
import { Ban, Eye, EyeOff, Lock, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { Badge } from '@/Components/ui/Badge';
import { Button } from '@/Components/ui/Button';
import { Card } from '@/Components/ui/Card';

export default function AdminCommunityIndex({
    questions,
    answers,
    comments,
    blogPosts,
    forumTopics,
}: {
    questions: {
        id: number;
        title: string;
        slug: string;
        status: string;
        subject_name: string;
        author_id: number;
        author_name: string;
        author_banned: boolean;
        answers_count: number;
        created_at: string;
    }[];
    answers: {
        id: number;
        excerpt: string;
        question_title: string;
        author_id: number;
        author_name: string;
        is_hidden: boolean;
        created_at: string;
    }[];
    comments: {
        id: number;
        body: string;
        author_name: string;
        is_hidden: boolean;
        created_at: string;
    }[];
    blogPosts: {
        id: number;
        title: string;
        slug: string;
        status: string;
        subject_name: string;
        author_name: string;
        likes_count: number;
        created_at: string;
    }[];
    forumTopics: {
        id: number;
        title: string;
        slug: string;
        status: string;
        is_locked: boolean;
        category: string;
        author_name: string;
        replies_count: number;
        created_at: string;
    }[];
}) {
    const [tab, setTab] = useState<'questions' | 'answers' | 'comments' | 'blogs' | 'forum'>('questions');

    return (
        <AdminLayout title="Moderacja społeczności, Forum i Blogów">
            <Head title="Moderacja społeczności — Admin" />

            <div className="flex flex-wrap gap-2 mb-6">
                <Button size="sm" variant={tab === 'questions' ? 'primary' : 'outline'} onClick={() => setTab('questions')}>
                    Pytania ({questions.length})
                </Button>
                <Button size="sm" variant={tab === 'blogs' ? 'primary' : 'outline'} onClick={() => setTab('blogs')}>
                    Blogi / Poradniki ({blogPosts.length})
                </Button>
                <Button size="sm" variant={tab === 'forum' ? 'primary' : 'outline'} onClick={() => setTab('forum')}>
                    Forum ({forumTopics.length})
                </Button>
                <Button size="sm" variant={tab === 'answers' ? 'primary' : 'outline'} onClick={() => setTab('answers')}>
                    Odpowiedzi ({answers.length})
                </Button>
                <Button size="sm" variant={tab === 'comments' ? 'primary' : 'outline'} onClick={() => setTab('comments')}>
                    Komentarze ({comments.length})
                </Button>
            </div>

            {tab === 'questions' && (
                <div className="space-y-3">
                    {questions.map((q) => (
                        <Card key={q.id} padding="sm">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                                <div>
                                    <div className="flex flex-wrap items-center gap-2 mb-1">
                                        <Badge variant="primary">{q.subject_name}</Badge>
                                        <Badge variant={q.status === 'hidden' ? 'danger' : q.status === 'solved' ? 'success' : 'neutral'}>
                                            {q.status}
                                        </Badge>
                                        <span className="text-xs text-[#64748B]">
                                            Autor: <strong className="text-[#0F172A]">{q.author_name}</strong> • {q.created_at}
                                        </span>
                                    </div>
                                    <Link href={route('community.show', q.slug)} className="text-sm font-bold text-[#0F172A] hover:text-[#2563EB]">
                                        {q.title}
                                    </Link>
                                </div>

                                <div className="flex flex-wrap gap-2 shrink-0">
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        icon={q.status === 'hidden' ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                                        onClick={() => router.post(route('admin.community.questions.toggle', q.id), {}, { preserveScroll: true })}
                                    >
                                        {q.status === 'hidden' ? 'Przywróć' : 'Ukryj'}
                                    </Button>
                                    {!q.author_banned && (
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            className="text-amber-700 border-amber-200 hover:bg-amber-50"
                                            icon={<Ban className="h-3.5 w-3.5" />}
                                            onClick={() => router.post(route('admin.community.spam-block', q.author_id), {}, { preserveScroll: true })}
                                        >
                                            Zablokuj spam
                                        </Button>
                                    )}
                                    <Button
                                        size="sm"
                                        variant="danger"
                                        icon={<Trash2 className="h-3.5 w-3.5" />}
                                        onClick={() => router.delete(route('admin.community.questions.delete', q.id), { preserveScroll: true })}
                                    >
                                        Usuń
                                    </Button>
                                </div>
                            </div>
                        </Card>
                    ))}
                </div>
            )}

            {tab === 'blogs' && (
                <div className="space-y-3">
                    {blogPosts.map((b) => (
                        <Card key={b.id} padding="sm">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                                <div>
                                    <div className="flex flex-wrap items-center gap-2 mb-1">
                                        <Badge variant="primary">{b.subject_name}</Badge>
                                        <Badge variant={b.status === 'hidden' ? 'danger' : 'success'}>{b.status}</Badge>
                                        <span className="text-xs text-[#64748B]">
                                            {b.author_name} • {b.likes_count} polubień • {b.created_at}
                                        </span>
                                    </div>
                                    <Link href={route('blog.show', b.slug)} className="text-sm font-bold text-[#0F172A] hover:text-[#2563EB]">
                                        {b.title}
                                    </Link>
                                </div>
                                <div className="flex gap-2 shrink-0">
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => router.post(route('admin.community.blogs.toggle', b.id), {}, { preserveScroll: true })}
                                    >
                                        {b.status === 'hidden' ? 'Przywróć' : 'Ukryj'}
                                    </Button>
                                    <Button
                                        size="sm"
                                        variant="danger"
                                        onClick={() => router.delete(route('admin.community.blogs.delete', b.id), { preserveScroll: true })}
                                    >
                                        Usuń
                                    </Button>
                                </div>
                            </div>
                        </Card>
                    ))}
                </div>
            )}

            {tab === 'forum' && (
                <div className="space-y-3">
                    {forumTopics.map((t) => (
                        <Card key={t.id} padding="sm">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                                <div>
                                    <div className="flex flex-wrap items-center gap-2 mb-1">
                                        <Badge variant="secondary">{t.category}</Badge>
                                        <Badge variant={t.status === 'hidden' ? 'danger' : 'success'}>{t.status}</Badge>
                                        {t.is_locked && <Badge variant="neutral">Zamknięty</Badge>}
                                        <span className="text-xs text-[#64748B]">
                                            {t.author_name} • {t.replies_count} wpisów • {t.created_at}
                                        </span>
                                    </div>
                                    <Link href={route('forum.show', t.slug)} className="text-sm font-bold text-[#0F172A] hover:text-[#2563EB]">
                                        {t.title}
                                    </Link>
                                </div>
                                <div className="flex flex-wrap gap-2 shrink-0">
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        icon={<Lock className="h-3.5 w-3.5" />}
                                        onClick={() => router.post(route('admin.community.forum.lock', t.id), {}, { preserveScroll: true })}
                                    >
                                        {t.is_locked ? 'Otwórz' : 'Zamknij'}
                                    </Button>
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => router.post(route('admin.community.forum.toggle', t.id), {}, { preserveScroll: true })}
                                    >
                                        {t.status === 'hidden' ? 'Przywróć' : 'Ukryj'}
                                    </Button>
                                    <Button
                                        size="sm"
                                        variant="danger"
                                        onClick={() => router.delete(route('admin.community.forum.delete', t.id), { preserveScroll: true })}
                                    >
                                        Usuń
                                    </Button>
                                </div>
                            </div>
                        </Card>
                    ))}
                </div>
            )}

            {tab === 'answers' && (
                <div className="space-y-3">
                    {answers.map((a) => (
                        <Card key={a.id} padding="sm">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                                <div>
                                    <div className="flex items-center gap-2 mb-1">
                                        <Badge variant={a.is_hidden ? 'danger' : 'success'}>{a.is_hidden ? 'Ukryta' : 'Widoczna'}</Badge>
                                        <span className="text-xs text-[#64748B]">
                                            {a.author_name} • w wątku: <strong>{a.question_title}</strong>
                                        </span>
                                    </div>
                                    <p className="text-xs text-[#0F172A]">{a.excerpt}</p>
                                </div>
                                <div className="flex gap-2 shrink-0">
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => router.post(route('admin.community.answers.toggle', a.id), {}, { preserveScroll: true })}
                                    >
                                        {a.is_hidden ? 'Przywróć' : 'Ukryj'}
                                    </Button>
                                    <Button
                                        size="sm"
                                        variant="danger"
                                        onClick={() => router.delete(route('admin.community.answers.delete', a.id), { preserveScroll: true })}
                                    >
                                        Usuń
                                    </Button>
                                </div>
                            </div>
                        </Card>
                    ))}
                </div>
            )}

            {tab === 'comments' && (
                <div className="space-y-3">
                    {comments.map((c) => (
                        <Card key={c.id} padding="sm">
                            <div className="flex items-center justify-between gap-3">
                                <div>
                                    <p className="text-xs font-bold text-[#0F172A]">{c.author_name} • <span className="font-normal text-[#64748B]">{c.created_at}</span></p>
                                    <p className="text-xs text-[#0F172A] mt-1">{c.body}</p>
                                </div>
                                <Button
                                    size="sm"
                                    variant="danger"
                                    onClick={() => router.delete(route('admin.community.comments.delete', c.id), { preserveScroll: true })}
                                >
                                    Usuń
                                </Button>
                            </div>
                        </Card>
                    ))}
                </div>
            )}
        </AdminLayout>
    );
}
