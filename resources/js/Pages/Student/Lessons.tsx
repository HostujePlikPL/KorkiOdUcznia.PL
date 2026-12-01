import { Head, Link, router, useForm } from '@inertiajs/react';
import { Calendar, CheckCircle2, Clock, CreditCard, Gift, RefreshCw, Star, Video, XCircle } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { AppLayout } from '@/Layouts/AppLayout';
import { PaginatedData } from '@/types';
import { Avatar } from '@/Components/ui/Avatar';
import { Badge } from '@/Components/ui/Badge';
import { Button } from '@/Components/ui/Button';
import { Card } from '@/Components/ui/Card';
import { EmptyState } from '@/Components/ui/EmptyState';
import { Input, Select, Textarea } from '@/Components/ui/Input';
import { Modal } from '@/Components/ui/Modal';
import { Pagination } from '@/Components/ui/Pagination';

interface LessonItem {
    id: number;
    booking_code: string;
    tutor_id: number;
    tutor_name: string;
    tutor_avatar: string | null;
    subject_name: string;
    scheduled_start_at: string;
    scheduled_start_iso: string;
    duration_minutes: number;
    total_price: number;
    payment_status: 'unpaid' | 'paid';
    tip_amount: number;
    status: string;
    topic: string | null;
    cancellation_reason: string | null;
    classroom_token: string;
    has_review: boolean;
    can_enter_classroom: boolean;
}

const statusBadges: Record<string, { label: string; variant: 'warning' | 'success' | 'danger' | 'primary' | 'neutral' }> = {
    pending: { label: 'Oczekująca', variant: 'warning' },
    confirmed: { label: 'Potwierdzona', variant: 'success' },
    cancelled: { label: 'Anulowana', variant: 'danger' },
    completed: { label: 'Zakończona', variant: 'primary' },
    no_show: { label: 'Nieodbyta', variant: 'neutral' },
};

export default function StudentLessons({
    bookings,
    statusFilter,
}: {
    bookings: PaginatedData<LessonItem>;
    statusFilter: string;
}) {
    const [cancelTarget, setCancelTarget] = useState<LessonItem | null>(null);
    const [rescheduleTarget, setRescheduleTarget] = useState<LessonItem | null>(null);
    const [reviewTarget, setReviewTarget] = useState<LessonItem | null>(null);
    const [payTarget, setPayTarget] = useState<LessonItem | null>(null);
    const [tipTarget, setTipTarget] = useState<LessonItem | null>(null);

    const cancelForm = useForm({ reason: '' });
    const rescheduleForm = useForm({ scheduled_start_at: '' });
    const reviewForm = useForm({ rating: 5, comment: '' });
    const payForm = useForm({
        payment_method: 'local_blik_sim',
        tip_amount: 0,
        tip_note: '',
    });
    const tipForm = useForm({
        amount_pln: 10,
        payment_method: 'local_blik_sim',
        note: '',
    });

    function submitCancel(e: FormEvent) {
        e.preventDefault();
        if (!cancelTarget) return;
        cancelForm.post(route('bookings.cancel', cancelTarget.id), {
            onSuccess: () => {
                setCancelTarget(null);
                cancelForm.reset();
            },
        });
    }

    function submitReschedule(e: FormEvent) {
        e.preventDefault();
        if (!rescheduleTarget) return;
        rescheduleForm.post(route('bookings.reschedule', rescheduleTarget.id), {
            onSuccess: () => {
                setRescheduleTarget(null);
                rescheduleForm.reset();
            },
        });
    }

    function submitReview(e: FormEvent) {
        e.preventDefault();
        if (!reviewTarget) return;
        reviewForm.post(route('bookings.review', reviewTarget.id), {
            onSuccess: () => {
                setReviewTarget(null);
                reviewForm.reset();
            },
        });
    }

    function submitPayment(e: FormEvent) {
        e.preventDefault();
        if (!payTarget) return;
        payForm.post(route('payments.lesson', payTarget.id), {
            preserveScroll: true,
            onSuccess: () => {
                setPayTarget(null);
                payForm.reset('tip_amount', 'tip_note');
            },
        });
    }

    function submitTip(e: FormEvent) {
        e.preventDefault();
        if (!tipTarget) return;
        tipForm.post(route('payments.tip', tipTarget.id), {
            preserveScroll: true,
            onSuccess: () => {
                setTipTarget(null);
                tipForm.reset('note');
            },
        });
    }

    return (
        <AppLayout mode="student" title="Moje lekcje">
            <Head title="Moje lekcje" />

            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                <div className="flex flex-wrap gap-2">
                    {[
                        { value: '', label: 'Wszystkie' },
                        { value: 'pending', label: 'Oczekujące' },
                        { value: 'confirmed', label: 'Potwierdzone' },
                        { value: 'completed', label: 'Zakończone' },
                        { value: 'cancelled', label: 'Anulowane' },
                    ].map((tab) => (
                        <Button
                            key={tab.value}
                            size="sm"
                            variant={statusFilter === tab.value ? 'primary' : 'outline'}
                            onClick={() =>
                                router.get(route('student.lessons'), tab.value ? { status: tab.value } : {}, {
                                    preserveState: true,
                                })
                            }
                        >
                            {tab.label}
                        </Button>
                    ))}
                </div>
                <Link href={route('tutors.index')}>
                    <Button size="sm">Nowa rezerwacja</Button>
                </Link>
            </div>

            {bookings.data.length === 0 ? (
                <EmptyState
                    icon={<Calendar className="h-6 w-6" />}
                    title="Brak lekcji w tej kategorii"
                    description="Zarezerwuj swoją pierwszą lekcję z wybranym korepetytorem."
                    action={
                        <Link href={route('tutors.index')}>
                            <Button>Znajdź korepetytora</Button>
                        </Link>
                    }
                />
            ) : (
                <div className="space-y-4">
                    {bookings.data.map((b) => {
                        const badge = statusBadges[b.status] ?? { label: b.status, variant: 'neutral' as const };
                        const canModify = b.status === 'pending' || b.status === 'confirmed';
                        const canPay = b.payment_status !== 'paid' && b.status !== 'cancelled';
                        const canTip = b.status === 'confirmed' || b.status === 'completed';

                        return (
                            <Card key={b.id}>
                                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                                    <div className="flex items-start gap-4">
                                        <Avatar name={b.tutor_name} src={b.tutor_avatar} size="md" />
                                        <div>
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="text-xs font-mono text-[#64748B]">{b.booking_code}</span>
                                                <Badge variant="primary">{b.subject_name}</Badge>
                                                <Badge variant={badge.variant}>{badge.label}</Badge>
                                                {b.status !== 'cancelled' && (
                                                    <Badge variant={b.payment_status === 'paid' ? 'success' : 'warning'}>
                                                        {b.payment_status === 'paid' ? (
                                                            <>
                                                                <CheckCircle2 className="h-3 w-3" /> Opłacona
                                                            </>
                                                        ) : (
                                                            'Do opłacenia'
                                                        )}
                                                    </Badge>
                                                )}
                                                {b.tip_amount > 0 && (
                                                    <Badge variant="secondary">Napiwek: {b.tip_amount.toFixed(0)} zł</Badge>
                                                )}
                                            </div>
                                            <h3 className="text-base font-bold text-[#0F172A] mt-1">
                                                {b.topic || 'Lekcja indywidualna'}
                                            </h3>
                                            <div className="flex flex-wrap items-center gap-3 text-xs text-[#64748B] mt-1">
                                                <span>
                                                    Korepetytor:{' '}
                                                    <Link href={route('tutors.show', b.tutor_id)} className="font-semibold text-[#0F172A] hover:text-[#2563EB]">
                                                        {b.tutor_name}
                                                    </Link>
                                                </span>
                                                <span className="inline-flex items-center gap-1">
                                                    <Clock className="h-3.5 w-3.5" /> {b.scheduled_start_at} ({b.duration_minutes} min)
                                                </span>
                                                <span className="font-semibold text-[#0F172A]">{b.total_price.toFixed(2)} zł</span>
                                            </div>
                                            {b.cancellation_reason && (
                                                <p className="text-xs text-rose-600 mt-1.5">Powód anulowania: {b.cancellation_reason}</p>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                                        {canPay && (
                                            <Button
                                                size="sm"
                                                variant="success"
                                                icon={<CreditCard className="h-3.5 w-3.5" />}
                                                onClick={() => setPayTarget(b)}
                                            >
                                                Opłać lekcję
                                            </Button>
                                        )}
                                        {canTip && (
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                className="border-violet-200 text-[#7C3AED] hover:bg-violet-50"
                                                icon={<Gift className="h-3.5 w-3.5" />}
                                                onClick={() => setTipTarget(b)}
                                            >
                                                Daj napiwek
                                            </Button>
                                        )}
                                        {b.can_enter_classroom && (
                                            <Link href={route('classroom.show', b.classroom_token)}>
                                                <Button size="sm" variant="primary" icon={<Video className="h-4 w-4" />}>
                                                    Wirtualna klasa
                                                </Button>
                                            </Link>
                                        )}
                                        {canModify && (
                                            <>
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    icon={<RefreshCw className="h-3.5 w-3.5" />}
                                                    onClick={() => {
                                                        setRescheduleTarget(b);
                                                        rescheduleForm.setData('scheduled_start_at', b.scheduled_start_iso);
                                                    }}
                                                >
                                                    Zmień termin
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    variant="ghost"
                                                    className="text-rose-600 hover:bg-rose-50"
                                                    icon={<XCircle className="h-3.5 w-3.5" />}
                                                    onClick={() => setCancelTarget(b)}
                                                >
                                                    Anuluj
                                                </Button>
                                            </>
                                        )}
                                        {b.status === 'completed' && !b.has_review && (
                                            <Button
                                                size="sm"
                                                variant="secondary"
                                                icon={<Star className="h-3.5 w-3.5" />}
                                                onClick={() => setReviewTarget(b)}
                                            >
                                                Oceń lekcję
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            </Card>
                        );
                    })}
                    <Pagination links={bookings.links} />
                </div>
            )}

            {/* Modal płatności za lekcję (+ opcjonalny napiwek) */}
            <Modal
                open={!!payTarget}
                onClose={() => setPayTarget(null)}
                title={`Opłać lekcję ${payTarget?.booking_code ?? ''}`}
                description="Wybierz wygodną metodę płatności oraz opcjonalne podziękowanie dla korepetytora."
            >
                {payTarget && (
                    <form onSubmit={submitPayment} className="space-y-4">
                        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                            <p><strong>Przedmiot:</strong> {payTarget.subject_name} ({payTarget.duration_minutes} min)</p>
                            <p><strong>Korepetytor:</strong> {payTarget.tutor_name}</p>
                            <p className="text-sm font-extrabold text-[#0F172A] pt-1">
                                Kwota lekcji: {payTarget.total_price.toFixed(2)} zł
                            </p>
                        </div>

                        <Select
                            label="Metoda płatności"
                            value={payForm.data.payment_method}
                            onChange={(e) => payForm.setData('payment_method', e.target.value)}
                        >
                            <option value="local_blik_sim">BLIK</option>
                            <option value="local_card_sim">Karta płatnicza</option>
                            <option value="wallet_sim">Portfel uczniowski</option>
                            <option value="stripe_checkout">Stripe (BLIK / Karta / Przelewy24)</option>
                        </Select>

                        <div>
                            <label className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                                Dodatkowy napiwek dla korepetytora (100% trafia do korepetytora)
                            </label>
                            <div className="flex flex-wrap gap-2 mb-2">
                                {[0, 5, 10, 20].map((amt) => (
                                    <button
                                        key={amt}
                                        type="button"
                                        onClick={() => payForm.setData('tip_amount', amt)}
                                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                                            Number(payForm.data.tip_amount) === amt
                                                ? 'bg-violet-50 border-[#7C3AED] text-[#7C3AED]'
                                                : 'bg-white border-slate-200 text-[#64748B]'
                                        }`}
                                    >
                                        {amt === 0 ? 'Bez napiwku' : `+${amt} zł`}
                                    </button>
                                ))}
                            </div>
                            <Input
                                type="number"
                                min={0}
                                max={500}
                                value={payForm.data.tip_amount}
                                onChange={(e) => payForm.setData('tip_amount', Number(e.target.value))}
                                placeholder="Własna kwota napiwku (PLN)"
                            />
                        </div>

                        {Number(payForm.data.tip_amount) > 0 && (
                            <Input
                                label="Podziękowanie do napiwku (opcjonalnie)"
                                value={payForm.data.tip_note}
                                onChange={(e) => payForm.setData('tip_note', e.target.value)}
                                placeholder="np. Dzięki za super tłumaczenie!"
                            />
                        )}

                        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between text-xs">
                            <span className="font-semibold text-emerald-900">Razem do zapłaty (testowo):</span>
                            <span className="text-base font-extrabold text-[#059669]">
                                {(payTarget.total_price + Number(payForm.data.tip_amount || 0)).toFixed(2)} zł
                            </span>
                        </div>

                        <div className="flex justify-end gap-2">
                            <Button type="button" variant="ghost" onClick={() => setPayTarget(null)}>Anuluj</Button>
                            <Button type="submit" variant="success" loading={payForm.processing} icon={<CreditCard className="h-4 w-4" />}>
                                Zatwierdź płatność
                            </Button>
                        </div>
                    </form>
                )}
            </Modal>

            {/* Modal osobnego napiwku */}
            <Modal
                open={!!tipTarget}
                onClose={() => setTipTarget(null)}
                title={`Przekaż napiwek dla: ${tipTarget?.tutor_name ?? ''}`}
                description="0% prowizji — cała kwota napiwku jest doliczana do zarobków korepetytora."
            >
                <form onSubmit={submitTip} className="space-y-4">
                    <div className="flex flex-wrap gap-2">
                        {[5, 10, 20, 50].map((amt) => (
                            <button
                                key={amt}
                                type="button"
                                onClick={() => tipForm.setData('amount_pln', amt)}
                                className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors ${
                                    Number(tipForm.data.amount_pln) === amt
                                        ? 'bg-violet-50 border-[#7C3AED] text-[#7C3AED]'
                                        : 'bg-white border-slate-200 text-[#64748B]'
                                }`}
                            >
                                {amt} zł
                            </button>
                        ))}
                    </div>
                    <Input
                        label="Kwota napiwku (PLN)"
                        type="number"
                        min={2}
                        max={500}
                        value={tipForm.data.amount_pln}
                        onChange={(e) => tipForm.setData('amount_pln', Number(e.target.value))}
                        required
                    />
                    <Select
                        label="Metoda płatności"
                        value={tipForm.data.payment_method}
                        onChange={(e) => tipForm.setData('payment_method', e.target.value)}
                    >
                        <option value="local_blik_sim">BLIK</option>
                        <option value="local_card_sim">Karta płatnicza</option>
                        <option value="wallet_sim">Portfel uczniowski</option>
                        <option value="stripe_checkout">Stripe (BLIK / Karta / Przelewy24)</option>
                    </Select>
                    <Textarea
                        label="Wiadomość z podziękowaniem (opcjonalnie)"
                        value={tipForm.data.note}
                        onChange={(e) => tipForm.setData('note', e.target.value)}
                        placeholder="Dzięki za pomoc przed sprawdzianem!"
                        className="min-h-[72px]"
                    />
                    <div className="flex justify-end gap-2">
                        <Button type="button" variant="ghost" onClick={() => setTipTarget(null)}>Anuluj</Button>
                        <Button type="submit" variant="secondary" loading={tipForm.processing} icon={<Gift className="h-4 w-4" />}>
                            Wyślij napiwek
                        </Button>
                    </div>
                </form>
            </Modal>

            {/* Modal anulowania */}
            <Modal open={!!cancelTarget} onClose={() => setCancelTarget(null)} title="Anuluj rezerwację">
                <form onSubmit={submitCancel} className="space-y-4">
                    <Textarea
                        label="Powód anulowania"
                        value={cancelForm.data.reason}
                        onChange={(e) => cancelForm.setData('reason', e.target.value)}
                        placeholder="Napisz krótko dlaczego odwołujesz lekcję..."
                        required
                    />
                    <div className="flex justify-end gap-2">
                        <Button type="button" variant="ghost" onClick={() => setCancelTarget(null)}>Wróć</Button>
                        <Button type="submit" variant="danger" loading={cancelForm.processing}>Potwierdź anulowanie</Button>
                    </div>
                </form>
            </Modal>

            {/* Modal zmiany terminu */}
            <Modal open={!!rescheduleTarget} onClose={() => setRescheduleTarget(null)} title="Zmień termin lekcji">
                <form onSubmit={submitReschedule} className="space-y-4">
                    <Input
                        label="Nowa data i godzina rozpoczęcia"
                        type="datetime-local"
                        value={rescheduleForm.data.scheduled_start_at}
                        onChange={(e) => rescheduleForm.setData('scheduled_start_at', e.target.value)}
                        error={rescheduleForm.errors.scheduled_start_at}
                        required
                    />
                    <div className="flex justify-end gap-2">
                        <Button type="button" variant="ghost" onClick={() => setRescheduleTarget(null)}>Anuluj</Button>
                        <Button type="submit" loading={rescheduleForm.processing}>Zapisz nowy termin</Button>
                    </div>
                </form>
            </Modal>

            {/* Modal wystawienia opinii */}
            <Modal open={!!reviewTarget} onClose={() => setReviewTarget(null)} title="Oceń zakończoną lekcję">
                <form onSubmit={submitReview} className="space-y-4">
                    <Select
                        label="Ocena (1–5 gwiazdek)"
                        value={reviewForm.data.rating}
                        onChange={(e) => reviewForm.setData('rating', Number(e.target.value))}
                    >
                        <option value={5}>5 ★ — Rewelacyjnie</option>
                        <option value={4}>4 ★ — Bardzo dobrze</option>
                        <option value={3}>3 ★ — W porządku</option>
                        <option value={2}>2 ★ — Przeciętnie</option>
                        <option value={1}>1 ★ — Słabo</option>
                    </Select>
                    <Textarea
                        label="Twoja opinia"
                        value={reviewForm.data.comment}
                        onChange={(e) => reviewForm.setData('comment', e.target.value)}
                        placeholder="Jak oceniasz sposób tłumaczenia i atmosferę podczas lekcji?"
                        error={reviewForm.errors.comment}
                        required
                    />
                    <div className="flex justify-end gap-2">
                        <Button type="button" variant="ghost" onClick={() => setReviewTarget(null)}>Anuluj</Button>
                        <Button type="submit" loading={reviewForm.processing}>Opublikuj opinię</Button>
                    </div>
                </form>
            </Modal>
        </AppLayout>
    );
}
