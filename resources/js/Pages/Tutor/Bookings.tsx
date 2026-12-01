import { Head, Link, router, useForm } from '@inertiajs/react';
import { Calendar, Check, CheckCircle2, Clock, RefreshCw, UserX, Video, XCircle } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { AppLayout } from '@/Layouts/AppLayout';
import { PaginatedData } from '@/types';
import { Avatar } from '@/Components/ui/Avatar';
import { Badge } from '@/Components/ui/Badge';
import { Button } from '@/Components/ui/Button';
import { Card } from '@/Components/ui/Card';
import { EmptyState } from '@/Components/ui/EmptyState';
import { Input, Textarea } from '@/Components/ui/Input';
import { Modal } from '@/Components/ui/Modal';
import { Pagination } from '@/Components/ui/Pagination';

interface TutorBooking {
    id: number;
    booking_code: string;
    student_id: number;
    student_name: string;
    student_avatar: string | null;
    subject_name: string;
    scheduled_start_at: string;
    scheduled_start_iso: string;
    duration_minutes: number;
    total_price: number;
    status: string;
    topic: string | null;
    student_notes: string | null;
    classroom_token: string;
    can_enter_classroom: boolean;
}

const statusBadges: Record<string, { label: string; variant: 'warning' | 'success' | 'danger' | 'primary' | 'neutral' }> = {
    pending: { label: 'Oczekująca', variant: 'warning' },
    confirmed: { label: 'Potwierdzona', variant: 'success' },
    cancelled: { label: 'Anulowana', variant: 'danger' },
    completed: { label: 'Zakończona', variant: 'primary' },
    no_show: { label: 'Nieodbyta', variant: 'neutral' },
};

export default function TutorBookings({
    bookings,
    statusFilter,
}: {
    bookings: PaginatedData<TutorBooking>;
    statusFilter: string;
}) {
    const [cancelTarget, setCancelTarget] = useState<TutorBooking | null>(null);
    const [rescheduleTarget, setRescheduleTarget] = useState<TutorBooking | null>(null);
    const cancelForm = useForm({ reason: '' });
    const rescheduleForm = useForm({ scheduled_start_at: '' });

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

    return (
        <AppLayout mode="tutor" title="Rezerwacje lekcji">
            <Head title="Rezerwacje" />

            <div className="flex flex-wrap gap-2 mb-6">
                {[
                    { value: '', label: 'Wszystkie' },
                    { value: 'pending', label: 'Oczekujące' },
                    { value: 'confirmed', label: 'Potwierdzone' },
                    { value: 'completed', label: 'Zakończone' },
                    { value: 'cancelled', label: 'Anulowane' },
                    { value: 'no_show', label: 'Nieodbyte' },
                ].map((tab) => (
                    <Button
                        key={tab.value}
                        size="sm"
                        variant={statusFilter === tab.value ? 'secondary' : 'outline'}
                        onClick={() =>
                            router.get(route('tutor.bookings'), tab.value ? { status: tab.value } : {}, {
                                preserveState: true,
                            })
                        }
                    >
                        {tab.label}
                    </Button>
                ))}
            </div>

            {bookings.data.length === 0 ? (
                <EmptyState
                    icon={<Calendar className="h-6 w-6" />}
                    title="Brak rezerwacji"
                    description="Nie masz jeszcze rezerwacji spełniających to kryterium."
                />
            ) : (
                <div className="space-y-4">
                    {bookings.data.map((b) => {
                        const badge = statusBadges[b.status] ?? { label: b.status, variant: 'neutral' as const };
                        return (
                            <Card key={b.id}>
                                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                                    <div className="flex items-start gap-4">
                                        <Avatar name={b.student_name} src={b.student_avatar} size="md" />
                                        <div>
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="text-xs font-mono text-[#64748B]">{b.booking_code}</span>
                                                <Badge variant="primary">{b.subject_name}</Badge>
                                                <Badge variant={badge.variant}>{badge.label}</Badge>
                                            </div>
                                            <h3 className="text-base font-bold text-[#0F172A] mt-1">{b.topic || 'Korepetycje'}</h3>
                                            <p className="text-xs text-[#64748B] mt-1 flex flex-wrap items-center gap-2">
                                                <span>Uczeń: <strong className="text-[#0F172A]">{b.student_name}</strong></span>
                                                <span>•</span>
                                                <span className="inline-flex items-center gap-1">
                                                    <Clock className="h-3.5 w-3.5" /> {b.scheduled_start_at} ({b.duration_minutes} min)
                                                </span>
                                                <span>•</span>
                                                <span className="font-semibold text-[#0F172A]">{b.total_price.toFixed(2)} zł</span>
                                            </p>
                                            {b.student_notes && (
                                                <p className="text-xs text-[#64748B] mt-1.5 italic">Notatka ucznia: „{b.student_notes}”</p>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                                        {b.status === 'pending' && (
                                            <Button
                                                size="sm"
                                                variant="success"
                                                icon={<Check className="h-3.5 w-3.5" />}
                                                onClick={() => router.post(route('bookings.confirm', b.id), {}, { preserveScroll: true })}
                                            >
                                                Potwierdź
                                            </Button>
                                        )}
                                        {b.status === 'confirmed' && (
                                            <>
                                                <Link href={route('classroom.show', b.classroom_token)}>
                                                    <Button size="sm" variant="primary" icon={<Video className="h-3.5 w-3.5" />}>
                                                        Otwórz klasę
                                                    </Button>
                                                </Link>
                                                <Button
                                                    size="sm"
                                                    variant="success"
                                                    icon={<CheckCircle2 className="h-3.5 w-3.5" />}
                                                    onClick={() => router.post(route('bookings.complete', b.id), {}, { preserveScroll: true })}
                                                >
                                                    Zakończ
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    icon={<UserX className="h-3.5 w-3.5" />}
                                                    onClick={() => router.post(route('bookings.no-show', b.id), {}, { preserveScroll: true })}
                                                >
                                                    Nieodbyta
                                                </Button>
                                            </>
                                        )}
                                        {(b.status === 'pending' || b.status === 'confirmed') && (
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
                                    </div>
                                </div>
                            </Card>
                        );
                    })}
                    <Pagination links={bookings.links} />
                </div>
            )}

            <Modal open={!!cancelTarget} onClose={() => setCancelTarget(null)} title="Anuluj lekcję">
                <form onSubmit={submitCancel} className="space-y-4">
                    <Textarea
                        label="Powód anulowania"
                        value={cancelForm.data.reason}
                        onChange={(e) => cancelForm.setData('reason', e.target.value)}
                        required
                    />
                    <div className="flex justify-end gap-2">
                        <Button type="button" variant="ghost" onClick={() => setCancelTarget(null)}>Wróć</Button>
                        <Button type="submit" variant="danger" loading={cancelForm.processing}>Anuluj rezerwację</Button>
                    </div>
                </form>
            </Modal>

            <Modal open={!!rescheduleTarget} onClose={() => setRescheduleTarget(null)} title="Zaproponuj nowy termin">
                <form onSubmit={submitReschedule} className="space-y-4">
                    <Input
                        label="Nowa data i godzina"
                        type="datetime-local"
                        value={rescheduleForm.data.scheduled_start_at}
                        onChange={(e) => rescheduleForm.setData('scheduled_start_at', e.target.value)}
                        error={rescheduleForm.errors.scheduled_start_at}
                        required
                    />
                    <div className="flex justify-end gap-2">
                        <Button type="button" variant="ghost" onClick={() => setRescheduleTarget(null)}>Anuluj</Button>
                        <Button type="submit" loading={rescheduleForm.processing}>Zapisz termin</Button>
                    </div>
                </form>
            </Modal>
        </AppLayout>
    );
}
