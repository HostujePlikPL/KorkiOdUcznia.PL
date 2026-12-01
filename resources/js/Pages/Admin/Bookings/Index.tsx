import { Head, router, useForm } from '@inertiajs/react';
import { History, Search } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { PaginatedData } from '@/types';
import { Badge } from '@/Components/ui/Badge';
import { Button } from '@/Components/ui/Button';
import { Card } from '@/Components/ui/Card';
import { Input, Select } from '@/Components/ui/Input';
import { Modal } from '@/Components/ui/Modal';
import { Pagination } from '@/Components/ui/Pagination';

interface BookingAdminRow {
    id: number;
    booking_code: string;
    student_name: string;
    student_email: string;
    tutor_name: string;
    tutor_email: string;
    subject_name: string;
    scheduled_start_at: string;
    duration_minutes: number;
    total_price: number;
    status: string;
    topic: string | null;
    history: { from_status: string | null; to_status: string; changer_name: string; note: string | null; created_at: string }[];
}

export default function AdminBookingsIndex({
    bookings,
    filters,
}: {
    bookings: PaginatedData<BookingAdminRow>;
    filters: { status: string; search: string };
}) {
    const [search, setSearch] = useState(filters.search);
    const [status, setStatus] = useState(filters.status);
    const [selectedBooking, setSelectedBooking] = useState<BookingAdminRow | null>(null);

    const statusForm = useForm({ status: 'confirmed', note: '' });

    function filter(e: FormEvent) {
        e.preventDefault();
        router.get(route('admin.bookings.index'), { search: search || undefined, status: status || undefined }, { preserveState: true });
    }

    function openDetail(b: BookingAdminRow) {
        setSelectedBooking(b);
        statusForm.setData({ status: b.status, note: '' });
    }

    function submitStatus(e: FormEvent) {
        e.preventDefault();
        if (!selectedBooking) return;
        statusForm.post(route('admin.bookings.status', selectedBooking.id), {
            onSuccess: () => setSelectedBooking(null),
        });
    }

    return (
        <AdminLayout title="Zarządzanie rezerwacjami">
            <Head title="Rezerwacje — Admin" />

            <Card className="mb-6" padding="sm">
                <form onSubmit={filter} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                    <Input label="Szukaj (kod lub uczestnik)" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="np. KOU-2026..." />
                    <Select label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
                        <option value="">Wszystkie statusy</option>
                        <option value="pending">Oczekująca</option>
                        <option value="confirmed">Potwierdzona</option>
                        <option value="completed">Zakończona</option>
                        <option value="cancelled">Anulowana</option>
                        <option value="no_show">Nieodbyta</option>
                    </Select>
                    <Button type="submit" icon={<Search className="h-4 w-4" />}>Filtruj</Button>
                </form>
            </Card>

            <Card padding="none">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 border-b border-slate-200 text-[#64748B]">
                            <tr>
                                <th className="py-3 px-4 font-semibold">Kod</th>
                                <th className="py-3 px-4 font-semibold">Uczeń</th>
                                <th className="py-3 px-4 font-semibold">Korepetytor</th>
                                <th className="py-3 px-4 font-semibold">Przedmiot i termin</th>
                                <th className="py-3 px-4 font-semibold">Status</th>
                                <th className="py-3 px-4 font-semibold text-right">Szczegóły</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {bookings.data.map((b) => (
                                <tr key={b.id} className="hover:bg-slate-50/70">
                                    <td className="py-3 px-4 font-mono font-semibold text-[#0F172A]">{b.booking_code}</td>
                                    <td className="py-3 px-4">
                                        <p className="font-semibold text-[#0F172A]">{b.student_name}</p>
                                        <p className="text-[#64748B]">{b.student_email}</p>
                                    </td>
                                    <td className="py-3 px-4">
                                        <p className="font-semibold text-[#0F172A]">{b.tutor_name}</p>
                                        <p className="text-[#64748B]">{b.tutor_email}</p>
                                    </td>
                                    <td className="py-3 px-4">
                                        <p className="font-semibold text-[#0F172A]">{b.subject_name} ({b.duration_minutes} min)</p>
                                        <p className="text-[#64748B]">{b.scheduled_start_at}</p>
                                    </td>
                                    <td className="py-3 px-4">
                                        <Badge variant={b.status === 'completed' ? 'success' : b.status === 'cancelled' ? 'danger' : 'primary'}>
                                            {b.status}
                                        </Badge>
                                    </td>
                                    <td className="py-3 px-4 text-right">
                                        <Button size="sm" variant="outline" icon={<History className="h-3.5 w-3.5" />} onClick={() => openDetail(b)}>
                                            Historia i status
                                        </Button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </Card>
            <Pagination links={bookings.links} />

            <Modal open={!!selectedBooking} onClose={() => setSelectedBooking(null)} title={`Rezerwacja ${selectedBooking?.booking_code ?? ''}`} maxWidth="lg">
                {selectedBooking && (
                    <div className="space-y-5">
                        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                            <p><strong>Temat:</strong> {selectedBooking.topic || 'Brak'}</p>
                            <p><strong>Uczeń:</strong> {selectedBooking.student_name} ({selectedBooking.student_email})</p>
                            <p><strong>Korepetytor:</strong> {selectedBooking.tutor_name} ({selectedBooking.tutor_email})</p>
                        </div>

                        <div>
                            <h4 className="text-xs font-bold uppercase text-[#64748B] mb-2">Historia zmian statusu</h4>
                            <div className="space-y-2">
                                {selectedBooking.history.map((h, i) => (
                                    <div key={i} className="p-2.5 rounded-xl border border-slate-200 text-xs flex justify-between gap-2">
                                        <div>
                                            <span className="font-bold text-[#0F172A]">{h.from_status ?? 'nowa'} → {h.to_status}</span>
                                            <p className="text-[#64748B]">{h.note} ({h.changer_name})</p>
                                        </div>
                                        <span className="text-[11px] text-slate-400 shrink-0">{h.created_at}</span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <form onSubmit={submitStatus} className="space-y-3 pt-3 border-t border-slate-100">
                            <Select label="Zmień status administracyjnie" value={statusForm.data.status} onChange={(e) => statusForm.setData('status', e.target.value)}>
                                <option value="pending">Oczekująca</option>
                                <option value="confirmed">Potwierdzona</option>
                                <option value="completed">Zakończona</option>
                                <option value="cancelled">Anulowana</option>
                                <option value="no_show">Nieodbyta</option>
                            </Select>
                            <Input
                                label="Notatka do historii"
                                value={statusForm.data.note}
                                onChange={(e) => statusForm.setData('note', e.target.value)}
                                placeholder="Powód interwencji administratora..."
                            />
                            <div className="flex justify-end gap-2">
                                <Button type="button" variant="ghost" onClick={() => setSelectedBooking(null)}>Zamknij</Button>
                                <Button type="submit" loading={statusForm.processing}>Zapisz status</Button>
                            </div>
                        </form>
                    </div>
                )}
            </Modal>
        </AdminLayout>
    );
}
