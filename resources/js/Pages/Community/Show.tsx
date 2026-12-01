import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import {
    ArrowLeft,
    ArrowRight,
    Award,
    CheckCircle2,
    Flag,
    GraduationCap,
    MessageSquare,
    Send,
    Star,
    ThumbsUp,
} from 'lucide-react';
import { FormEvent, useState } from 'react';
import { PublicLayout } from '@/Layouts/PublicLayout';
import { PageProps } from '@/types';
import { Avatar } from '@/Components/ui/Avatar';
import { Badge } from '@/Components/ui/Badge';
import { Button } from '@/Components/ui/Button';
import { Card, CardHeader } from '@/Components/ui/Card';
import { Modal } from '@/Components/ui/Modal';
import { Select, Textarea } from '@/Components/ui/Input';

interface CommentData {
    id: number;
    body: string;
    author_name: string;
    created_at: string;
}

interface AnswerData {
    id: number;
    body: string;
    answer_type: 'solution' | 'hint';
    is_accepted: boolean;
    likes_count: number;
    is_liked: boolean;
    author_id: number;
    author_name: string;
    author_avatar: string | null;
    author_points: number;
    author_is_tutor: boolean;
    created_at: string;
    comments: CommentData[];
}

interface SuggestedTutor {
    id: number;
    name: string;
    avatar_url: string | null;
    headline: string;
    hourly_rate: number;
    rating_avg: number;
    is_verified: boolean;
}

export default function CommunityShow({
    question,
    answers,
    suggestedTutors,
    relatedBlogs,
}: {
    question: {
        id: number;
        title: string;
        slug: string;
        body: string;
        grade_level: string | null;
        difficulty?: string;
        is_urgent?: boolean;
        status: string;
        best_answer_id: number | null;
        views_count: number;
        answers_count: number;
        subject_id: number;
        subject_name: string;
        subject_slug: string;
        author_id: number;
        author_name: string;
        author_avatar: string | null;
        author_points: number;
        created_at: string;
        can_mark_best: boolean;
        attachments: { id: number; url: string; file_name: string }[];
        comments: CommentData[];
    };
    answers: AnswerData[];
    suggestedTutors: SuggestedTutor[];
    relatedBlogs: { id: number; title: string; slug: string; reading_time_minutes: number; author_name: string }[];
}) {
    const { auth } = usePage<PageProps>().props;
    const [commentTarget, setCommentTarget] = useState<{ type: 'question' | 'answer'; id: number } | null>(null);
    const [reportTarget, setReportTarget] = useState<{ type: 'question' | 'answer'; id: number } | null>(null);

    const answerForm = useForm({ body: '', answer_type: 'solution' });
    const commentForm = useForm({ commentable_type: 'question', commentable_id: 0, body: '' });
    const reportForm = useForm({ reportable_type: 'question', reportable_id: 0, reason: 'Spam lub treść niezwiązana z nauką', details: '' });

    function submitAnswer(e: FormEvent) {
        e.preventDefault();
        answerForm.post(route('community.answers.store', question.id), {
            preserveScroll: true,
            onSuccess: () => answerForm.reset(),
        });
    }

    function submitComment(e: FormEvent) {
        e.preventDefault();
        if (!commentTarget) return;
        commentForm.transform((data) => ({
            ...data,
            commentable_type: commentTarget.type,
            commentable_id: commentTarget.id,
        }));
        commentForm.post(route('community.comments.store'), {
            preserveScroll: true,
            onSuccess: () => {
                setCommentTarget(null);
                commentForm.reset('body');
            },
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
            <Head title={question.title} />

            <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
                <Link href={route('community.index')} className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64748B] hover:text-[#0F172A]">
                    <ArrowLeft className="h-4 w-4" /> Wróć do społeczności
                </Link>

                {/* Pytanie */}
                <Card>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                        <div className="flex flex-wrap items-center gap-2">
                            <Badge variant="primary">{question.subject_name}</Badge>
                            {question.grade_level && <Badge variant="neutral">{question.grade_level}</Badge>}
                            {question.is_urgent && <Badge variant="danger">Pilne!</Badge>}
                            <Badge variant={question.status === 'solved' ? 'success' : 'warning'}>
                                {question.status === 'solved' ? 'Rozwiązane' : 'Otwarte'}
                            </Badge>
                        </div>
                        {auth.user && (
                            <button
                                type="button"
                                onClick={() => setReportTarget({ type: 'question', id: question.id })}
                                className="text-xs text-[#64748B] hover:text-rose-600 inline-flex items-center gap-1"
                            >
                                <Flag className="h-3.5 w-3.5" /> Zgłoś
                            </button>
                        )}
                    </div>

                    <h1 className="text-xl sm:text-2xl font-extrabold text-[#0F172A]">{question.title}</h1>

                    <div className="flex items-center gap-3 mt-3 pb-4 border-b border-slate-100 text-xs text-[#64748B]">
                        <Avatar name={question.author_name} src={question.author_avatar} size="xs" />
                        <span className="font-semibold text-[#0F172A]">{question.author_name}</span>
                        <span>({question.author_points} pkt)</span>
                        <span>• {question.created_at}</span>
                        <span>• {question.views_count} wyświetleń</span>
                    </div>

                    <p className="text-sm sm:text-base text-[#0F172A] leading-relaxed whitespace-pre-line mt-4">
                        {question.body}
                    </p>

                    {question.attachments.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-5">
                            {question.attachments.map((att) => (
                                <a key={att.id} href={att.url} target="_blank" rel="noreferrer" className="block rounded-xl overflow-hidden border border-slate-200 hover:border-[#2563EB]">
                                    <img src={att.url} alt={att.file_name} className="w-full h-44 object-cover" />
                                </a>
                            ))}
                        </div>
                    )}

                    {/* Komentarze do pytania */}
                    <div className="mt-5 pt-4 border-t border-slate-100 space-y-2">
                        {question.comments.map((c) => (
                            <div key={c.id} className="text-xs text-[#64748B] bg-slate-50 px-3 py-2 rounded-lg">
                                <strong className="text-[#0F172A]">{c.author_name}:</strong> {c.body}{' '}
                                <span className="text-[11px] text-slate-400">• {c.created_at}</span>
                            </div>
                        ))}
                        {auth.user && (
                            <button
                                type="button"
                                onClick={() => setCommentTarget({ type: 'question', id: question.id })}
                                className="text-xs font-semibold text-[#2563EB] hover:underline"
                            >
                                + Dodaj komentarz do pytania
                            </button>
                        )}
                    </div>
                </Card>

                {/* Sekcja znalezienia korepetytora z tego przedmiotu (zgodnie z wymaganiem 10!) */}
                <Card className="bg-blue-50/60 border-blue-200/80">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
                        <div className="flex items-start gap-3">
                            <div className="h-10 w-10 rounded-xl bg-[#2563EB] text-white flex items-center justify-center shrink-0">
                                <GraduationCap className="h-5 w-5" />
                            </div>
                            <div>
                                <h2 className="text-base font-bold text-[#0F172A]">
                                    Potrzebujesz dokładniejszego wytłumaczenia z przedmiotu {question.subject_name}?
                                </h2>
                                <p className="text-xs text-[#64748B] mt-0.5">
                                    Umów lekcję 1-na-1 z korepetytorem i przećwicz podobne zadania na tablicy.
                                </p>
                            </div>
                        </div>
                        <Link href={`${route('tutors.index')}?subject=${question.subject_slug}`} className="shrink-0">
                            <Button size="sm" icon={<ArrowRight className="h-4 w-4" />}>
                                Znajdź korepetytora ({question.subject_name})
                            </Button>
                        </Link>
                    </div>

                    {suggestedTutors.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            {suggestedTutors.map((t) => (
                                <Link
                                    key={t.id}
                                    href={route('tutors.show', t.id)}
                                    className="p-3 rounded-xl bg-white border border-blue-100 hover:border-[#2563EB] transition-colors flex items-center gap-3"
                                >
                                    <Avatar name={t.name} src={t.avatar_url} size="sm" verified={t.is_verified} />
                                    <div className="min-w-0">
                                        <p className="text-xs font-bold text-[#0F172A] truncate">{t.name}</p>
                                        <p className="text-[11px] text-[#64748B] flex items-center gap-1">
                                            <Star className="h-3 w-3 text-amber-400 fill-amber-400" />
                                            {t.rating_avg > 0 ? t.rating_avg.toFixed(1) : 'Nowy'} • {t.hourly_rate.toFixed(0)} zł/h
                                        </p>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    )}
                    {relatedBlogs && relatedBlogs.length > 0 && (
                        <div className="mt-4 pt-4 border-t border-blue-200/70">
                            <p className="text-xs font-bold text-[#0F172A] mb-2">Powiązane poradniki na blogu:</p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                {relatedBlogs.map((b) => (
                                    <Link
                                        key={b.id}
                                        href={route('blog.show', b.slug)}
                                        className="p-2.5 rounded-xl bg-white border border-blue-100 hover:border-[#2563EB] text-xs transition-colors"
                                    >
                                        <p className="font-bold text-[#0F172A] truncate">{b.title}</p>
                                        <p className="text-[11px] text-[#64748B] mt-0.5">
                                            {b.author_name} • {b.reading_time_minutes} min czytania
                                        </p>
                                    </Link>
                                ))}
                            </div>
                        </div>
                    )}
                </Card>

                {/* Odpowiedzi */}
                <div className="space-y-4">
                    <h2 className="text-lg font-extrabold text-[#0F172A]">
                        Odpowiedzi ({answers.length})
                    </h2>

                    {answers.map((a) => (
                        <Card
                            key={a.id}
                            className={a.is_accepted ? 'border-emerald-300 ring-2 ring-emerald-500/15' : ''}
                        >
                            {a.is_accepted && (
                                <div className="mb-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-[#059669] text-xs font-bold border border-emerald-200">
                                    <Award className="h-3.5 w-3.5" /> Najlepsza odpowiedź wybrana przez autora
                                </div>
                            )}

                            <div className="flex items-center justify-between gap-3 mb-3">
                                <div className="flex items-center gap-2.5">
                                    <Avatar name={a.author_name} src={a.author_avatar} size="sm" />
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <span className="text-sm font-bold text-[#0F172A]">{a.author_name}</span>
                                            {a.author_is_tutor && <Badge variant="secondary">Korepetytor</Badge>}
                                            <Badge variant={a.answer_type === 'hint' ? 'warning' : 'neutral'}>
                                                {a.answer_type === 'hint' ? 'Wskazówka' : 'Rozwiązanie'}
                                            </Badge>
                                        </div>
                                        <p className="text-[11px] text-[#64748B]">
                                            {a.author_points} pkt • {a.created_at}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2">
                                    <Button
                                        size="sm"
                                        variant={a.is_liked ? 'primary' : 'outline'}
                                        icon={<ThumbsUp className="h-3.5 w-3.5" />}
                                        onClick={() =>
                                            auth.user
                                                ? router.post(route('community.answers.like', a.id), {}, { preserveScroll: true })
                                                : router.visit(route('login'))
                                        }
                                    >
                                        {a.likes_count}
                                    </Button>

                                    {question.can_mark_best && !a.is_accepted && (
                                        <Button
                                            size="sm"
                                            variant="success"
                                            icon={<CheckCircle2 className="h-3.5 w-3.5" />}
                                            onClick={() =>
                                                router.post(route('community.answers.best', [question.id, a.id]), {}, { preserveScroll: true })
                                            }
                                        >
                                            Oznacz najlepszą
                                        </Button>
                                    )}

                                    {auth.user && (
                                        <button
                                            type="button"
                                            onClick={() => setReportTarget({ type: 'answer', id: a.id })}
                                            className="p-1.5 text-slate-400 hover:text-rose-600"
                                            title="Zgłoś odpowiedź"
                                        >
                                            <Flag className="h-3.5 w-3.5" />
                                        </button>
                                    )}
                                </div>
                            </div>

                            <p className="text-sm text-[#0F172A] leading-relaxed whitespace-pre-line">{a.body}</p>

                            <div className="mt-4 pt-3 border-t border-slate-100 space-y-2">
                                {a.comments.map((c) => (
                                    <div key={c.id} className="text-xs text-[#64748B] bg-slate-50 px-3 py-2 rounded-lg">
                                        <strong className="text-[#0F172A]">{c.author_name}:</strong> {c.body}{' '}
                                        <span className="text-[11px] text-slate-400">• {c.created_at}</span>
                                    </div>
                                ))}
                                {auth.user && (
                                    <button
                                        type="button"
                                        onClick={() => setCommentTarget({ type: 'answer', id: a.id })}
                                        className="text-xs font-semibold text-[#2563EB] hover:underline"
                                    >
                                        + Skomentuj odpowiedź
                                    </button>
                                )}
                            </div>
                        </Card>
                    ))}
                </div>

                {/* Formularz dodania odpowiedzi */}
                <Card>
                    <CardHeader
                        title="Dodaj swoją odpowiedź (+15 pkt)"
                        description="Wyjaśnij rozwiązanie krok po kroku, aby pomóc autorowi."
                    />
                    {auth.user ? (
                        <form onSubmit={submitAnswer} className="space-y-4">
                            <div className="flex flex-wrap gap-2">
                                {[
                                    { id: 'solution', label: 'Pełne rozwiązanie krok po kroku' },
                                    { id: 'hint', label: 'Wskazówka / Podpowiedź' },
                                ].map((t) => (
                                    <button
                                        key={t.id}
                                        type="button"
                                        onClick={() => answerForm.setData('answer_type', t.id)}
                                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                                            answerForm.data.answer_type === t.id
                                                ? 'bg-blue-50 border-[#2563EB] text-[#2563EB]'
                                                : 'bg-white border-slate-200 text-[#64748B]'
                                        }`}
                                    >
                                        {t.label}
                                    </button>
                                ))}
                            </div>
                            <Textarea
                                value={answerForm.data.body}
                                onChange={(e) => answerForm.setData('body', e.target.value)}
                                placeholder="Napisz dokładne rozwiązanie lub wskazówkę..."
                                className="min-h-[120px]"
                                error={answerForm.errors.body}
                                required
                            />
                            <Button type="submit" loading={answerForm.processing} icon={<Send className="h-4 w-4" />}>
                                Opublikuj odpowiedź
                            </Button>
                        </form>
                    ) : (
                        <div className="flex items-center justify-between gap-4">
                            <p className="text-sm text-[#64748B]">Zaloguj się, aby odpowiadać na zadania i zbierać punkty.</p>
                            <Link href={route('login')}>
                                <Button size="sm" icon={<MessageSquare className="h-4 w-4" />}>Zaloguj się</Button>
                            </Link>
                        </div>
                    )}
                </Card>
            </div>

            <Modal open={commentTarget !== null} onClose={() => setCommentTarget(null)} title="Dodaj komentarz">
                <form onSubmit={submitComment} className="space-y-4">
                    <Textarea
                        label="Treść komentarza"
                        value={commentForm.data.body}
                        onChange={(e) => commentForm.setData('body', e.target.value)}
                        required
                    />
                    <div className="flex justify-end gap-2">
                        <Button type="button" variant="ghost" onClick={() => setCommentTarget(null)}>Anuluj</Button>
                        <Button type="submit" loading={commentForm.processing}>Dodaj komentarz</Button>
                    </div>
                </form>
            </Modal>

            <Modal open={reportTarget !== null} onClose={() => setReportTarget(null)} title="Zgłoś treść do moderacji">
                <form onSubmit={submitReport} className="space-y-4">
                    <Select
                        label="Powód zgłoszenia"
                        value={reportForm.data.reason}
                        onChange={(e) => reportForm.setData('reason', e.target.value)}
                    >
                        <option value="Spam lub treść niezwiązana z nauką">Spam lub treść niezwiązana z nauką</option>
                        <option value="Wulgarny język lub obraźliwa treść">Wulgarny język lub obraźliwa treść</option>
                        <option value="Błędny przedmiot lub duplikat">Błędny przedmiot lub duplikat</option>
                    </Select>
                    <Textarea
                        label="Szczegóły"
                        value={reportForm.data.details}
                        onChange={(e) => reportForm.setData('details', e.target.value)}
                    />
                    <div className="flex justify-end gap-2">
                        <Button type="button" variant="ghost" onClick={() => setReportTarget(null)}>Anuluj</Button>
                        <Button type="submit" variant="danger" loading={reportForm.processing}>Wyślij zgłoszenie</Button>
                    </div>
                </form>
            </Modal>
        </PublicLayout>
    );
}
