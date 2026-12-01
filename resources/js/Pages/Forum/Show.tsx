import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { ArrowLeft, Eye, Flag, Lock, Send, ThumbsUp } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { PublicLayout } from '@/Layouts/PublicLayout';
import { PageProps } from '@/types';
import { Avatar } from '@/Components/ui/Avatar';
import { Badge } from '@/Components/ui/Badge';
import { Button } from '@/Components/ui/Button';
import { Card, CardHeader } from '@/Components/ui/Card';
import { Modal } from '@/Components/ui/Modal';
import { Select, Textarea } from '@/Components/ui/Input';

interface ForumReply {
    id: number;
    body: string;
    likes_count: number;
    is_liked: boolean;
    author_id: number;
    author_name: string;
    author_avatar: string | null;
    author_points: number;
    author_is_tutor: boolean;
    created_at: string;
}

export default function ForumShow({
    topic,
    posts,
}: {
    topic: {
        id: number;
        title: string;
        slug: string;
        body: string;
        category_label: string;
        subject_name: string | null;
        subject_slug: string | null;
        views_count: number;
        replies_count: number;
        likes_count: number;
        is_liked: boolean;
        is_pinned: boolean;
        is_locked: boolean;
        author_id: number;
        author_name: string;
        author_avatar: string | null;
        author_points: number;
        author_is_tutor: boolean;
        created_at: string;
    };
    posts: ForumReply[];
}) {
    const { auth } = usePage<PageProps>().props;
    const [reportTarget, setReportTarget] = useState<{ type: 'forum_topic' | 'forum_post'; id: number } | null>(null);
    const replyForm = useForm({ body: '' });
    const reportForm = useForm({ reportable_type: 'forum_topic', reportable_id: 0, reason: 'Spam lub off-topic', details: '' });

    function submitReply(e: FormEvent) {
        e.preventDefault();
        replyForm.post(route('forum.posts.store', topic.id), {
            preserveScroll: true,
            onSuccess: () => replyForm.reset(),
        });
    }

    function submitReport(e: FormEvent) {
        e.preventDefault();
        if (!reportTarget) return;
        reportForm.transform((data) => ({
            ...data,
            reportable_type: reportTarget.type,
            reportable_id: reportTarget.id,
        }));
        reportForm.post(route('reports.store'), {
            onSuccess: () => {
                setReportTarget(null);
                reportForm.reset('details');
            },
        });
    }

    return (
        <PublicLayout>
            <Head title={topic.title} />

            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
                <Link href={route('forum.index')} className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64748B] hover:text-[#0F172A]">
                    <ArrowLeft className="h-4 w-4" /> Wróć do forum
                </Link>

                <Card>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                        <div className="flex flex-wrap items-center gap-2">
                            <Badge variant="secondary">{topic.category_label}</Badge>
                            {topic.subject_name && <Badge variant="primary">{topic.subject_name}</Badge>}
                            {topic.is_locked && (
                                <Badge variant="neutral">
                                    <Lock className="h-3 w-3" /> Zamknięty
                                </Badge>
                            )}
                        </div>
                        {auth.user && (
                            <button
                                type="button"
                                onClick={() => setReportTarget({ type: 'forum_topic', id: topic.id })}
                                className="text-xs text-[#64748B] hover:text-rose-600 inline-flex items-center gap-1"
                            >
                                <Flag className="h-3.5 w-3.5" /> Zgłoś
                            </button>
                        )}
                    </div>

                    <h1 className="text-xl sm:text-2xl font-extrabold text-[#0F172A]">{topic.title}</h1>

                    <div className="flex flex-wrap items-center justify-between gap-3 mt-3 pb-4 border-b border-slate-100 text-xs text-[#64748B]">
                        <div className="flex items-center gap-2.5">
                            <Avatar name={topic.author_name} src={topic.author_avatar} size="xs" />
                            <span className="font-semibold text-[#0F172A]">{topic.author_name}</span>
                            {topic.author_is_tutor && <Badge variant="primary">Korepetytor</Badge>}
                            <span>({topic.author_points} pkt)</span>
                            <span>• {topic.created_at}</span>
                        </div>
                        <div className="flex items-center gap-3">
                            <span className="inline-flex items-center gap-1">
                                <Eye className="h-3.5 w-3.5" /> {topic.views_count}
                            </span>
                            <Button
                                size="sm"
                                variant={topic.is_liked ? 'primary' : 'outline'}
                                icon={<ThumbsUp className="h-3.5 w-3.5" />}
                                onClick={() =>
                                    auth.user
                                        ? router.post(route('forum.like', topic.id), {}, { preserveScroll: true })
                                        : router.visit(route('login'))
                                }
                            >
                                {topic.likes_count}
                            </Button>
                        </div>
                    </div>

                    <p className="text-sm sm:text-base text-[#0F172A] leading-relaxed whitespace-pre-line mt-4">{topic.body}</p>
                </Card>

                <div className="space-y-4">
                    <h2 className="text-lg font-extrabold text-[#0F172A]">Wypowiedzi ({posts.length})</h2>
                    {posts.map((p) => (
                        <Card key={p.id}>
                            <div className="flex items-center justify-between gap-3 mb-3">
                                <div className="flex items-center gap-2.5">
                                    <Avatar name={p.author_name} src={p.author_avatar} size="sm" />
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <span className="text-sm font-bold text-[#0F172A]">{p.author_name}</span>
                                            {p.author_is_tutor && <Badge variant="secondary">Korepetytor</Badge>}
                                        </div>
                                        <p className="text-[11px] text-[#64748B]">{p.author_points} pkt • {p.created_at}</p>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2">
                                    <Button
                                        size="sm"
                                        variant={p.is_liked ? 'primary' : 'outline'}
                                        icon={<ThumbsUp className="h-3.5 w-3.5" />}
                                        onClick={() =>
                                            auth.user
                                                ? router.post(route('forum.posts.like', p.id), {}, { preserveScroll: true })
                                                : router.visit(route('login'))
                                        }
                                    >
                                        {p.likes_count}
                                    </Button>
                                    {auth.user && (
                                        <button
                                            type="button"
                                            onClick={() => setReportTarget({ type: 'forum_post', id: p.id })}
                                            className="p-1.5 text-slate-400 hover:text-rose-600"
                                        >
                                            <Flag className="h-3.5 w-3.5" />
                                        </button>
                                    )}
                                </div>
                            </div>
                            <p className="text-sm text-[#0F172A] leading-relaxed whitespace-pre-line">{p.body}</p>
                        </Card>
                    ))}
                </div>

                <Card>
                    <CardHeader title="Dodaj odpowiedź w dyskusji (+10 pkt)" />
                    {topic.is_locked ? (
                        <p className="text-sm text-[#64748B]">Wątek jest zamknięty — nie można dodawać nowych odpowiedzi.</p>
                    ) : auth.user ? (
                        <form onSubmit={submitReply} className="space-y-4">
                            <Textarea
                                value={replyForm.data.body}
                                onChange={(e) => replyForm.setData('body', e.target.value)}
                                placeholder="Napisz swoją opinię lub poradę..."
                                error={replyForm.errors.body}
                                required
                            />
                            <Button type="submit" loading={replyForm.processing} icon={<Send className="h-4 w-4" />}>
                                Wyślij odpowiedź
                            </Button>
                        </form>
                    ) : (
                        <Link href={route('login')}>
                            <Button size="sm" variant="outline">Zaloguj się, aby odpowiedzieć</Button>
                        </Link>
                    )}
                </Card>
            </div>

            <Modal open={reportTarget !== null} onClose={() => setReportTarget(null)} title="Zgłoś treść do moderacji">
                <form onSubmit={submitReport} className="space-y-4">
                    <Select label="Powód" value={reportForm.data.reason} onChange={(e) => reportForm.setData('reason', e.target.value)}>
                        <option value="Spam lub off-topic">Spam lub off-topic</option>
                        <option value="Wulgarny lub obraźliwy język">Wulgarny lub obraźliwy język</option>
                    </Select>
                    <Textarea label="Szczegóły" value={reportForm.data.details} onChange={(e) => reportForm.setData('details', e.target.value)} />
                    <div className="flex justify-end gap-2">
                        <Button type="button" variant="ghost" onClick={() => setReportTarget(null)}>Anuluj</Button>
                        <Button type="submit" variant="danger" loading={reportForm.processing}>Wyślij zgłoszenie</Button>
                    </div>
                </form>
            </Modal>
        </PublicLayout>
    );
}
