import { Head, router, useForm } from '@inertiajs/react';
import { Flag } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { PaginatedData } from '@/types';
import { Badge } from '@/Components/ui/Badge';
import { Button } from '@/Components/ui/Button';
import { Card } from '@/Components/ui/Card';
import { EmptyState } from '@/Components/ui/EmptyState';
import { Select, Textarea } from '@/Components/ui/Input';
import { Modal } from '@/Components/ui/Modal';
import { Pagination } from '@/Components/ui/Pagination';

interface ReportRow {
    id: number;
    reporter_name: string;
    target_type: string;
    target_id: number;
    reason: string;
    details: string | null;
    status: string;
    reviewer_name: string | null;
    resolution_notes: string | null;
    reviewed_at: string | null;
    created_at: string;
}

export default function AdminReportsIndex({
    reports,
    statusFilter,
}: {
    reports: PaginatedData<ReportRow>;
    statusFilter: string;
}) {
    const [activeReport, setActiveReport] = useState<ReportRow | null>(null);
    const form = useForm({ status: 'resolved', resolution_notes: '' });

    function openReview(r: ReportRow) {
        setActiveReport(r);
        form.setData({ status: r.status === 'pending' ? 'resolved' : r.status, resolution_notes: r.resolution_notes ?? '' });
    }

    function submit(e: FormEvent) {
        e.preventDefault();
        if (!activeReport) return;
        form.put(route('admin.reports.update', activeReport.id), {
            onSuccess: () => setActiveReport(null),
        });
    }

    return (
        <AdminLayout title="System zgłoszeń i moderacji">
            <Head title="Zgłoszenia — Admin" />

            <div className="flex flex-wrap gap-2 mb-6">
                {[
                    { value: '', label: 'Wszystkie' },
                    { value: 'pending', label: 'Oczekujące' },
                    { value: 'in_review', label: 'W trakcie' },
                    { value: 'resolved', label: 'Rozwiązane' },
                    { value: 'dismissed', label: 'Odrzucone' },
                ].map((t) => (
                    <Button
                        key={t.value}
                        size="sm"
                        variant={statusFilter === t.value ? 'primary' : 'outline'}
                        onClick={() => router.get(route('admin.reports.index'), t.value ? { status: t.value } : {}, { preserveState: true })}
                    >
                        {t.label}
                    </Button>
                ))}
            </div>

            {reports.data.length === 0 ? (
                <EmptyState icon={<Flag className="h-6 w-6" />} title="Brak zgłoszeń" description="Kolejka zgłoszeń jest pusta." />
            ) : (
                <div className="space-y-3">
                    {reports.data.map((r) => (
                        <Card key={r.id} padding="sm">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                                <div>
                                    <div className="flex flex-wrap items-center gap-2 mb-1">
                                        <Badge variant={r.status === 'pending' ? 'danger' : r.status === 'resolved' ? 'success' : 'warning'}>
                                            {r.status}
                                        </Badge>
                                        <Badge variant="neutral">{r.target_type} #{r.target_id}</Badge>
                                        <span className="text-xs text-[#64748B]">Zgłosił: {r.reporter_name} • {r.created_at}</span>
                                    </div>
                                    <p className="text-sm font-bold text-[#0F172A]">{r.reason}</p>
                                    {r.details && <p className="text-xs text-[#64748B] mt-1">{r.details}</p>}
                                    {r.resolution_notes && (
                                        <p className="text-xs text-emerald-700 mt-1">
                                            Decyzja ({r.reviewer_name}, {r.reviewed_at}): {r.resolution_notes}
                                        </p>
                                    )}
                                </div>
                                <Button size="sm" variant="outline" onClick={() => openReview(r)}>
                                    Rozpatrz
                                </Button>
                            </div>
                        </Card>
                    ))}
                    <Pagination links={reports.links} />
                </div>
            )}

            <Modal open={!!activeReport} onClose={() => setActiveReport(null)} title={`Rozpatrz zgłoszenie #${activeReport?.id ?? ''}`}>
                <form onSubmit={submit} className="space-y-4">
                    <Select label="Nowy status" value={form.data.status} onChange={(e) => form.setData('status', e.target.value)}>
                        <option value="pending">Oczekujące</option>
                        <option value="in_review">W trakcie analizy</option>
                        <option value="resolved">Rozwiązane (podjęto akcję)</option>
                        <option value="dismissed">Odrzucone (nieuzasadnione)</option>
                    </Select>
                    <Textarea
                        label="Notatka z rozpatrzenia"
                        value={form.data.resolution_notes}
                        onChange={(e) => form.setData('resolution_notes', e.target.value)}
                        placeholder="Opisz podjęte działania..."
                    />
                    <div className="flex justify-end gap-2">
                        <Button type="button" variant="ghost" onClick={() => setActiveReport(null)}>Anuluj</Button>
                        <Button type="submit" loading={form.processing}>Zapisz decyzję</Button>
                    </div>
                </form>
            </Modal>
        </AdminLayout>
    );
}
