import { Head } from '@inertiajs/react';
import { History } from 'lucide-react';
import { AppLayout } from '@/Layouts/AppLayout';
import { PaginatedData } from '@/types';
import { Badge } from '@/Components/ui/Badge';
import { Card, CardHeader } from '@/Components/ui/Card';
import { EmptyState } from '@/Components/ui/EmptyState';
import { Pagination } from '@/Components/ui/Pagination';

interface PastBooking {
    id: number;
    booking_code: string;
    tutor_name: string;
    subject_name: string;
    scheduled_start_at: string;
    duration_minutes: number;
    total_price: number;
    status: string;
    topic: string | null;
}

export default function StudentHistory({
    pastBookings,
    activityLogs,
}: {
    pastBookings: PaginatedData<PastBooking>;
    activityLogs: { id: number; description: string; created_at: string }[];
}) {
    return (
        <AppLayout mode="student" title="Historia nauki i aktywności">
            <Head title="Historia" />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2">
                    <Card>
                        <CardHeader title="Zakończone i anulowane lekcje" />
                        {pastBookings.data.length === 0 ? (
                            <EmptyState
                                icon={<History className="h-6 w-6" />}
                                title="Brak historii lekcji"
                                description="Po zakończeniu lub anulowaniu pierwszych lekcji zobaczysz tutaj pełne archiwum."
                            />
                        ) : (
                            <div className="space-y-3">
                                {pastBookings.data.map((b) => (
                                    <div key={b.id} className="p-3.5 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3">
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <span className="text-xs font-mono text-[#64748B]">{b.booking_code}</span>
                                                <Badge variant="primary">{b.subject_name}</Badge>
                                                <Badge variant={b.status === 'completed' ? 'success' : 'danger'}>
                                                    {b.status === 'completed' ? 'Zakończona' : b.status === 'cancelled' ? 'Anulowana' : 'Nieodbyta'}
                                                </Badge>
                                            </div>
                                            <p className="text-sm font-bold text-[#0F172A] mt-1">{b.topic || 'Korepetycje'}</p>
                                            <p className="text-xs text-[#64748B]">
                                                {b.tutor_name} • {b.scheduled_start_at} ({b.duration_minutes} min)
                                            </p>
                                        </div>
                                        <span className="text-sm font-bold text-[#0F172A]">{b.total_price.toFixed(2)} zł</span>
                                    </div>
                                ))}
                                <Pagination links={pastBookings.links} />
                            </div>
                        )}
                    </Card>
                </div>

                <div>
                    <Card>
                        <CardHeader title="Dziennik konta" />
                        <div className="space-y-3">
                            {activityLogs.map((log) => (
                                <div key={log.id} className="text-xs pb-2.5 border-b border-slate-100 last:border-0">
                                    <p className="font-medium text-[#0F172A]">{log.description}</p>
                                    <span className="text-[11px] text-[#64748B]">{log.created_at}</span>
                                </div>
                            ))}
                        </div>
                    </Card>
                </div>
            </div>
        </AppLayout>
    );
}
