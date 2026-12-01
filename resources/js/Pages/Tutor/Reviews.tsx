import { Head, useForm } from '@inertiajs/react';
import { MessageSquareReply, Star } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { AppLayout } from '@/Layouts/AppLayout';
import { PaginatedData } from '@/types';
import { Avatar } from '@/Components/ui/Avatar';
import { Badge } from '@/Components/ui/Badge';
import { Button } from '@/Components/ui/Button';
import { Card } from '@/Components/ui/Card';
import { EmptyState } from '@/Components/ui/EmptyState';
import { Textarea } from '@/Components/ui/Input';
import { Pagination } from '@/Components/ui/Pagination';

interface ReviewItem {
    id: number;
    rating: number;
    comment: string;
    tutor_reply: string | null;
    tutor_replied_at: string | null;
    student_name: string;
    student_avatar: string | null;
    subject_name: string | null;
    created_at: string;
}

export default function TutorReviews({ reviews }: { reviews: PaginatedData<ReviewItem> }) {
    const [replyingId, setReplyingId] = useState<number | null>(null);
    const replyForm = useForm({ tutor_reply: '' });

    function submitReply(e: FormEvent, reviewId: number) {
        e.preventDefault();
        replyForm.post(route('tutor.reviews.reply', reviewId), {
            preserveScroll: true,
            onSuccess: () => {
                setReplyingId(null);
                replyForm.reset();
            },
        });
    }

    return (
        <AppLayout mode="tutor" title="Opinie uczniów">
            <Head title="Opinie" />

            {reviews.data.length === 0 ? (
                <EmptyState
                    icon={<Star className="h-6 w-6" />}
                    title="Nie masz jeszcze opinii"
                    description="Po pierwszej zakończonej lekcji uczniowie będą mogli zostawić Ci ocenę i komentarz."
                />
            ) : (
                <div className="space-y-4">
                    {reviews.data.map((r) => (
                        <Card key={r.id}>
                            <div className="flex items-center justify-between gap-3">
                                <div className="flex items-center gap-3">
                                    <Avatar name={r.student_name} src={r.student_avatar} size="sm" />
                                    <div>
                                        <p className="text-sm font-bold text-[#0F172A]">{r.student_name}</p>
                                        <p className="text-xs text-[#64748B]">{r.created_at}</p>
                                    </div>
                                    {r.subject_name && <Badge variant="primary">{r.subject_name}</Badge>}
                                </div>
                                <div className="flex items-center gap-0.5">
                                    {Array.from({ length: r.rating }).map((_, idx) => (
                                        <Star key={idx} className="h-4 w-4 text-amber-400 fill-amber-400" />
                                    ))}
                                </div>
                            </div>
                            <p className="text-sm text-[#0F172A] mt-3">{r.comment}</p>

                            {r.tutor_reply ? (
                                <div className="mt-3 p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs text-[#64748B]">
                                    <span className="font-bold text-[#0F172A]">Twoja odpowiedź ({r.tutor_replied_at}):</span> {r.tutor_reply}
                                </div>
                            ) : replyingId === r.id ? (
                                <form onSubmit={(e) => submitReply(e, r.id)} className="mt-3 space-y-2">
                                    <Textarea
                                        value={replyForm.data.tutor_reply}
                                        onChange={(e) => replyForm.setData('tutor_reply', e.target.value)}
                                        placeholder="Podziękuj za opinię lub odnieś się do lekcji..."
                                        className="min-h-[72px]"
                                        required
                                    />
                                    <div className="flex gap-2">
                                        <Button type="submit" size="sm" loading={replyForm.processing}>Wyślij odpowiedź</Button>
                                        <Button type="button" size="sm" variant="ghost" onClick={() => setReplyingId(null)}>Anuluj</Button>
                                    </div>
                                </form>
                            ) : (
                                <Button
                                    className="mt-3"
                                    size="sm"
                                    variant="outline"
                                    icon={<MessageSquareReply className="h-3.5 w-3.5" />}
                                    onClick={() => setReplyingId(r.id)}
                                >
                                    Odpowiedz na opinię
                                </Button>
                            )}
                        </Card>
                    ))}
                    <Pagination links={reviews.links} />
                </div>
            )}
        </AppLayout>
    );
}
