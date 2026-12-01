import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { ArrowLeft, Calendar, Clock, Eye, Flag, GraduationCap, Heart, MessageSquare, Send, Star } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { PublicLayout } from '@/Layouts/PublicLayout';
import { PageProps } from '@/types';
import { Avatar } from '@/Components/ui/Avatar';
import { Badge } from '@/Components/ui/Badge';
import { Button } from '@/Components/ui/Button';
import { Card, CardHeader } from '@/Components/ui/Card';
import { Select, Textarea } from '@/Components/ui/Input';
import { Modal } from '@/Components/ui/Modal';

interface BlogComment {
    id: number;
    body: string;
    author_name: string;
    author_avatar: string | null;
    created_at: string;
}

interface RelatedTutor {
    id: number;
    name: string;
    avatar_url: string | null;
    hourly_rate: number;
    rating_avg: number;
    is_verified: boolean;
}

function renderStructuredContent(text: string) {
    return text.split(/\n{2,}/).map((block, idx) => {
        const trimmed = block.trim();
        if (trimmed.startsWith('## ')) {
            return (
                <h2 key={idx} className="text-lg sm:text-xl font-extrabold text-[#0F172A] mt-6 mb-2">
                    {trimmed.replace(/^##\s+/, '')}
                </h2>
            );
        }
        if (trimmed.startsWith('### ')) {
            return (
                <h3 key={idx} className="text-base font-bold text-[#0F172A] mt-4 mb-1.5">
                    {trimmed.replace(/^###\s+/, '')}
                </h3>
            );
        }
        if (trimmed.startsWith('```')) {
            const code = trimmed.replace(/^```[a-zA-Z]*\n?/, '').replace(/```$/, '');
            return (
                <pre key={idx} className="p-4 rounded-xl bg-[#0F172A] text-slate-100 text-xs sm:text-sm font-mono overflow-x-auto my-3">
                    <code>{code}</code>
                </pre>
            );
        }
        return (
            <p key={idx} className="text-sm sm:text-base text-[#0F172A] leading-relaxed whitespace-pre-line my-3">
                {trimmed}
            </p>
        );
    });
}

export default function BlogShow({
    post,
    comments,
    relatedTutors,
}: {
    post: {
        id: number;
        title: string;
        slug: string;
        excerpt: string;
        content: string;
        cover_url: string | null;
        difficulty_level: string;
        reading_time_minutes: number;
        tags: string[];
        views_count: number;
        likes_count: number;
        comments_count: number;
        is_liked: boolean;
        subject_name: string;
        subject_slug: string;
        subject_color: string;
        author_id: number;
        author_name: string;
        author_avatar: string | null;
        author_points: number;
        author_tagline: string | null;
        author_is_tutor: boolean;
        created_at: string;
    };
    comments: BlogComment[];
    relatedTutors: RelatedTutor[];
}) {
    const { auth } = usePage<PageProps>().props;
    const [reportOpen, setReportOpen] = useState(false);
    const commentForm = useForm({ body: '' });
    const reportForm = useForm({
        reportable_type: 'blog_post',
        reportable_id: post.id,
        reason: 'Błędne informacje merytoryczne',
        details: '',
    });

    function submitComment(e: FormEvent) {
        e.preventDefault();
        commentForm.post(route('blog.comments.store', post.id), {
            preserveScroll: true,
            onSuccess: () => commentForm.reset(),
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
            <Head title={post.title} />

            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
                <Link href={route('blog.index')} className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64748B] hover:text-[#0F172A]">
                    <ArrowLeft className="h-4 w-4" /> Wróć do blogów i poradników
                </Link>

                <Card padding="none" className="overflow-hidden">
                    {post.cover_url && (
                        <img src={post.cover_url} alt={post.title} className="w-full h-56 sm:h-72 object-cover" />
                    )}

                    <div className="p-6 sm:p-8">
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                            <div className="flex flex-wrap items-center gap-2">
                                <Badge variant="primary">{post.subject_name}</Badge>
                                <Badge variant="neutral">Poziom: {post.difficulty_level}</Badge>
                                <span className="text-xs text-[#64748B] inline-flex items-center gap-1">
                                    <Clock className="h-3.5 w-3.5" /> {post.reading_time_minutes} min czytania
                                </span>
                                <span className="text-xs text-[#64748B] inline-flex items-center gap-1">
                                    <Eye className="h-3.5 w-3.5" /> {post.views_count}
                                </span>
                            </div>
                            {auth.user && (
                                <button
                                    type="button"
                                    onClick={() => setReportOpen(true)}
                                    className="text-xs text-[#64748B] hover:text-rose-600 inline-flex items-center gap-1"
                                >
                                    <Flag className="h-3.5 w-3.5" /> Zgłoś
                                </button>
                            )}
                        </div>

                        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] leading-tight">{post.title}</h1>

                        <div className="flex flex-wrap items-center justify-between gap-4 mt-4 pb-5 border-b border-slate-100">
                            <div className="flex items-center gap-3">
                                <Avatar name={post.author_name} src={post.author_avatar} size="md" />
                                <div>
                                    <div className="flex items-center gap-2">
                                        <span className="text-sm font-bold text-[#0F172A]">{post.author_name}</span>
                                        {post.author_is_tutor && <Badge variant="secondary">Korepetytor</Badge>}
                                    </div>
                                    <p className="text-xs text-[#64748B]">
                                        {post.author_points} pkt • Opublikowano {post.created_at}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-2">
                                <Button
                                    size="sm"
                                    variant={post.is_liked ? 'primary' : 'outline'}
                                    icon={<Heart className={`h-4 w-4 ${post.is_liked ? 'fill-white' : 'text-rose-500'}`} />}
                                    onClick={() =>
                                        auth.user
                                            ? router.post(route('blog.like', post.id), {}, { preserveScroll: true })
                                            : router.visit(route('login'))
                                    }
                                >
                                    Pomocny artykuł ({post.likes_count})
                                </Button>
                                {post.author_is_tutor && (
                                    <Link href={route('tutors.show', post.author_id)}>
                                        <Button size="sm" variant="secondary" icon={<Calendar className="h-4 w-4" />}>
                                            Umów lekcję z autorem
                                        </Button>
                                    </Link>
                                )}
                            </div>
                        </div>

                        <div className="mt-6">{renderStructuredContent(post.content)}</div>

                        {post.tags.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 mt-6 pt-5 border-t border-slate-100">
                                {post.tags.map((tag) => (
                                    <Badge key={tag} variant="neutral">#{tag}</Badge>
                                ))}
                            </div>
                        )}
                    </div>
                </Card>

                {/* Korepetytorzy z tego przedmiotu */}
                {relatedTutors.length > 0 && (
                    <Card className="bg-blue-50/50 border-blue-200/80">
                        <CardHeader
                            title={`Chcesz przećwiczyć temat „${post.subject_name}” na lekcji 1-na-1?`}
                            action={<GraduationCap className="h-5 w-5 text-[#2563EB]" />}
                        />
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            {relatedTutors.map((t) => (
                                <Link
                                    key={t.id}
                                    href={route('tutors.show', t.id)}
                                    className="p-3 rounded-xl bg-white border border-blue-100 hover:border-[#2563EB] flex items-center gap-3 transition-colors"
                                >
                                    <Avatar name={t.name} src={t.avatar_url} size="sm" verified={t.is_verified} />
                                    <div className="min-w-0">
                                        <p className="text-xs font-bold text-[#0F172A] truncate">{t.name}</p>
                                        <p className="text-[11px] text-[#64748B] flex items-center gap-1">
                                            <Star className="h-3 w-3 text-amber-400 fill-amber-400" />
                                            {t.rating_avg.toFixed(1)} • {t.hourly_rate.toFixed(0)} zł/h
                                        </p>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    </Card>
                )}

                {/* Komentarze */}
                <Card>
                    <CardHeader title={`Komentarze (${comments.length})`} action={<MessageSquare className="h-4 w-4 text-[#64748B]" />} />
                    <div className="space-y-3 mb-6">
                        {comments.length === 0 ? (
                            <p className="text-xs text-[#64748B]">Brak komentarzy. Podziel się opinią lub zadaj pytanie do artykułu!</p>
                        ) : (
                            comments.map((c) => (
                                <div key={c.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 flex items-start gap-3">
                                    <Avatar name={c.author_name} src={c.author_avatar} size="xs" />
                                    <div className="text-xs">
                                        <p className="font-bold text-[#0F172A]">
                                            {c.author_name} <span className="font-normal text-slate-400">• {c.created_at}</span>
                                        </p>
                                        <p className="text-[#0F172A] mt-1 leading-relaxed">{c.body}</p>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>

                    {auth.user ? (
                        <form onSubmit={submitComment} className="space-y-3">
                            <Textarea
                                label="Dodaj komentarz"
                                value={commentForm.data.body}
                                onChange={(e) => commentForm.setData('body', e.target.value)}
                                placeholder="Dziękuję za świetne wyjaśnienie! Mam jeszcze jedno pytanie..."
                                error={commentForm.errors.body}
                                className="min-h-[80px]"
                                required
                            />
                            <Button type="submit" size="sm" loading={commentForm.processing} icon={<Send className="h-3.5 w-3.5" />}>
                                Opublikuj komentarz
                            </Button>
                        </form>
                    ) : (
                        <Link href={route('login')}>
                            <Button size="sm" variant="outline">Zaloguj się, aby skomentować</Button>
                        </Link>
                    )}
                </Card>
            </div>

            <Modal open={reportOpen} onClose={() => setReportOpen(false)} title="Zgłoś artykuł do moderacji">
                <form onSubmit={submitReport} className="space-y-4">
                    <Select label="Powód" value={reportForm.data.reason} onChange={(e) => reportForm.setData('reason', e.target.value)}>
                        <option value="Błędne informacje merytoryczne">Błędne informacje merytoryczne</option>
                        <option value="Spam lub reklama">Spam lub reklama</option>
                        <option value="Nieodpowiednie treści">Nieodpowiednie treści</option>
                    </Select>
                    <Textarea label="Szczegóły" value={reportForm.data.details} onChange={(e) => reportForm.setData('details', e.target.value)} />
                    <div className="flex justify-end gap-2">
                        <Button type="button" variant="ghost" onClick={() => setReportOpen(false)}>Anuluj</Button>
                        <Button type="submit" variant="danger" loading={reportForm.processing}>Wyślij zgłoszenie</Button>
                    </div>
                </form>
            </Modal>
        </PublicLayout>
    );
}
