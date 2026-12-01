import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    Calendar as CalendarIcon,
    Check,
    ChevronLeft,
    ChevronRight,
    Clock,
    Plus,
    Power,
    Save,
    Timer,
    Trash2,
    Video,
    X,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import { AppLayout } from '@/Layouts/AppLayout';
import { Avatar } from '@/Components/ui/Avatar';
import { Badge } from '@/Components/ui/Badge';
import { Button } from '@/Components/ui/Button';
import { Card, CardHeader } from '@/Components/ui/Card';
import { Input, Select } from '@/Components/ui/Input';

interface SlotItem {
    id: number;
    day_of_week: number | null;
    specific_date: string | null;
    start_time: string;
    end_time: string;
    is_recurring: boolean;
    is_active: boolean;
}

interface CalendarBooking {
    id: number;
    booking_code: string;
    student_id: number;
    student_name: string;
    student_avatar: string | null;
    subject_name: string;
    topic: string | null;
    date_iso: string;
    date: string;
    time_range: string;
    duration_minutes: number;
    status: 'confirmed' | 'pending';
    classroom_token: string;
}

const dayLabels: Record<number, string> = {
    1: 'Poniedziałek',
    2: 'Wtorek',
    3: 'Środa',
    4: 'Czwartek',
    5: 'Piątek',
    6: 'Sobota',
    7: 'Niedziela',
};

const monthNames = [
    'Styczeń',
    'Luty',
    'Marzec',
    'Kwiecień',
    'Maj',
    'Czerwiec',
    'Lipiec',
    'Sierpień',
    'Wrzesień',
    'Październik',
    'Listopad',
    'Grudzień',
];

export default function TutorCalendar({
    slots,
    upcomingBookings,
    timeSettings,
}: {
    slots: SlotItem[];
    upcomingBookings: CalendarBooking[];
    timeSettings?: {
        break_between_lessons_minutes: number;
        min_lesson_duration: number;
        max_lesson_duration: number;
        response_time_minutes: number;
    };
}) {
    const timeForm = useForm({
        break_between_lessons_minutes: timeSettings?.break_between_lessons_minutes ?? 10,
        min_lesson_duration: timeSettings?.min_lesson_duration ?? 45,
        max_lesson_duration: timeSettings?.max_lesson_duration ?? 90,
        response_time_minutes: timeSettings?.response_time_minutes ?? 15,
    });

    function submitTimeSettings(e: FormEvent) {
        e.preventDefault();
        timeForm.post(route('tutor.calendar.time-settings'), { preserveScroll: true });
    }
    const form = useForm({
        is_recurring: true,
        day_of_week: 1,
        specific_date: '',
        start_time: '16:00',
        end_time: '19:00',
    });

    const today = new Date();
    const [viewDate, setViewDate] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
    const [selectedDayIso, setSelectedDayIso] = useState<string>(today.toISOString().slice(0, 10));

    const calendarCells = useMemo(() => {
        const year = viewDate.getFullYear();
        const month = viewDate.getMonth();
        const firstDay = new Date(year, month, 1);
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        // Poniedziałek = 0 ... Niedziela = 6
        const startOffset = (firstDay.getDay() + 6) % 7;

        const cells: { dateIso: string | null; dayNum: number | null; bookings: CalendarBooking[] }[] = [];
        for (let i = 0; i < startOffset; i++) {
            cells.push({ dateIso: null, dayNum: null, bookings: [] });
        }

        for (let d = 1; d <= daysInMonth; d++) {
            const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
            cells.push({
                dateIso: iso,
                dayNum: d,
                bookings: upcomingBookings.filter((b) => b.date_iso === iso),
            });
        }

        return cells;
    }, [viewDate, upcomingBookings]);

    const selectedDayBookings = useMemo(
        () => upcomingBookings.filter((b) => b.date_iso === selectedDayIso),
        [upcomingBookings, selectedDayIso]
    );

    const confirmedLessons = upcomingBookings.filter((b) => b.status === 'confirmed');
    const pendingLessons = upcomingBookings.filter((b) => b.status === 'pending');

    function submit(e: FormEvent) {
        e.preventDefault();
        form.post(route('tutor.calendar.store'), { preserveScroll: true });
    }

    return (
        <AppLayout mode="tutor" title="Kalendarz lekcji i dostępności">
            <Head title="Kalendarz dostępności" />

            {/* Podsumowanie zaakceptowanych i nowych zleceń */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                <Card padding="sm">
                    <p className="text-xs text-[#64748B]">Zaakceptowane korepetycje</p>
                    <p className="text-2xl font-extrabold text-[#10B981] mt-1">{confirmedLessons.length}</p>
                </Card>
                <Card padding="sm">
                    <p className="text-xs text-[#64748B]">Nowe zlecenia do akceptacji</p>
                    <p className="text-2xl font-extrabold text-amber-600 mt-1">{pendingLessons.length}</p>
                </Card>
                <Card padding="sm">
                    <p className="text-xs text-[#64748B]">Aktywne okna w grafiku</p>
                    <p className="text-2xl font-extrabold text-[#2563EB] mt-1">{slots.filter((s) => s.is_active).length}</p>
                </Card>
            </div>

            {/* Wizualny kalendarz miesięczny z zaakceptowanymi korkami */}
            <Card className="mb-6">
                <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
                    <div>
                        <h2 className="text-lg font-extrabold text-[#0F172A]">
                            Kalendarz zajęć: {monthNames[viewDate.getMonth()]} {viewDate.getFullYear()}
                        </h2>
                        <div className="flex items-center gap-4 text-xs text-[#64748B] mt-1">
                            <span className="inline-flex items-center gap-1.5">
                                <span className="h-2.5 w-2.5 rounded-full bg-[#10B981]" /> Zaakceptowana lekcja
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                                <span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> Nowe zlecenie (oczekujące)
                            </span>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1))}
                            icon={<ChevronLeft className="h-4 w-4" />}
                        >
                            Poprzedni
                        </Button>
                        <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1))}
                        >
                            Następny <ChevronRight className="h-4 w-4" />
                        </Button>
                    </div>
                </div>

                <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-bold text-[#64748B] mb-2">
                    <div>Pn</div>
                    <div>Wt</div>
                    <div>Śr</div>
                    <div>Cz</div>
                    <div>Pt</div>
                    <div>Sb</div>
                    <div>Nd</div>
                </div>

                <div className="grid grid-cols-7 gap-1.5">
                    {calendarCells.map((cell, idx) => {
                        if (!cell.dateIso) {
                            return <div key={idx} className="min-h-[82px] rounded-xl bg-slate-50/50" />;
                        }
                        const isSelected = selectedDayIso === cell.dateIso;
                        return (
                            <button
                                key={cell.dateIso}
                                type="button"
                                onClick={() => setSelectedDayIso(cell.dateIso!)}
                                className={`min-h-[82px] p-1.5 rounded-xl border text-left flex flex-col justify-between transition-all duration-150 ${
                                    isSelected
                                        ? 'border-[#2563EB] bg-blue-50/60 ring-2 ring-[#2563EB]/20'
                                        : 'border-slate-200 bg-white hover:border-slate-300'
                                }`}
                            >
                                <span className={`text-xs font-bold ${isSelected ? 'text-[#2563EB]' : 'text-[#0F172A]'}`}>
                                    {cell.dayNum}
                                </span>
                                <div className="space-y-1 mt-1 w-full">
                                    {cell.bookings.slice(0, 2).map((b) => (
                                        <div
                                            key={b.id}
                                            className={`px-1.5 py-0.5 rounded-md text-[10px] font-semibold truncate ${
                                                b.status === 'confirmed'
                                                    ? 'bg-emerald-100 text-emerald-800'
                                                    : 'bg-amber-100 text-amber-800'
                                            }`}
                                        >
                                            {b.time_range.split(' – ')[0]} {b.student_name.split(' ')[0]}
                                        </div>
                                    ))}
                                    {cell.bookings.length > 2 && (
                                        <div className="text-[10px] font-semibold text-[#64748B]">
                                            +{cell.bookings.length - 2} więcej
                                        </div>
                                    )}
                                </div>
                            </button>
                        );
                    })}
                </div>

                {/* Szczegóły wybranego dnia */}
                <div className="mt-5 pt-5 border-t border-slate-100 animate-fade-in">
                    <h3 className="text-sm font-bold text-[#0F172A] mb-3">
                        Lekcje w dniu {selectedDayIso} ({selectedDayBookings.length})
                    </h3>
                    {selectedDayBookings.length === 0 ? (
                        <p className="text-xs text-[#64748B]">Brak zaplanowanych lekcji w tym dniu.</p>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {selectedDayBookings.map((b) => (
                                <div
                                    key={b.id}
                                    className={`p-3.5 rounded-xl border flex flex-col justify-between gap-3 ${
                                        b.status === 'confirmed'
                                            ? 'border-emerald-200 bg-emerald-50/40'
                                            : 'border-amber-200 bg-amber-50/40'
                                    }`}
                                >
                                    <div className="flex items-start gap-3">
                                        <Avatar name={b.student_name} src={b.student_avatar} size="sm" />
                                        <div className="min-w-0">
                                            <div className="flex flex-wrap items-center gap-1.5">
                                                <Badge variant={b.status === 'confirmed' ? 'success' : 'warning'}>
                                                    {b.status === 'confirmed' ? 'Zaakceptowana' : 'Nowe zlecenie'}
                                                </Badge>
                                                <Badge variant="primary">{b.subject_name}</Badge>
                                            </div>
                                            <p className="text-xs font-bold text-[#0F172A] mt-1">{b.student_name}</p>
                                            <p className="text-xs text-[#64748B] truncate">{b.topic || 'Korepetycje'}</p>
                                            <p className="text-[11px] font-semibold text-[#2563EB] mt-0.5 flex items-center gap-1">
                                                <Clock className="h-3 w-3" /> {b.time_range} ({b.duration_minutes} min)
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2">
                                        {b.status === 'confirmed' ? (
                                            <Link href={route('classroom.show', b.classroom_token)}>
                                                <Button size="sm" variant="primary" icon={<Video className="h-3.5 w-3.5" />}>
                                                    Otwórz klasę
                                                </Button>
                                            </Link>
                                        ) : (
                                            <>
                                                <Button
                                                    size="sm"
                                                    variant="success"
                                                    icon={<Check className="h-3.5 w-3.5" />}
                                                    onClick={() => router.post(route('bookings.confirm', b.id), {}, { preserveScroll: true })}
                                                >
                                                    Akceptuj
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    icon={<X className="h-3.5 w-3.5" />}
                                                    onClick={() => router.post(route('bookings.cancel', b.id), { reason: 'Termin nieodpowiedni' }, { preserveScroll: true })}
                                                >
                                                    Odrzuć
                                                </Button>
                                            </>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </Card>

            {/* Zarządzanie oknami dostępności */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <Card>
                    <CardHeader title="Dodaj przedział godzin" description="Określ kiedy uczniowie mogą rezerwować lekcje." />
                    <form onSubmit={submit} className="space-y-4">
                        <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
                            <button
                                type="button"
                                onClick={() => form.setData('is_recurring', true)}
                                className={`py-2 text-xs font-semibold rounded-lg transition-colors ${
                                    form.data.is_recurring ? 'bg-white text-[#7C3AED] shadow-xs' : 'text-[#64748B]'
                                }`}
                            >
                                Stały dzień tygodnia
                            </button>
                            <button
                                type="button"
                                onClick={() => form.setData('is_recurring', false)}
                                className={`py-2 text-xs font-semibold rounded-lg transition-colors ${
                                    !form.data.is_recurring ? 'bg-white text-[#7C3AED] shadow-xs' : 'text-[#64748B]'
                                }`}
                            >
                                Konkretna data
                            </button>
                        </div>

                        {form.data.is_recurring ? (
                            <Select
                                label="Dzień tygodnia"
                                value={form.data.day_of_week}
                                onChange={(e) => form.setData('day_of_week', Number(e.target.value))}
                                error={form.errors.day_of_week}
                            >
                                {Object.entries(dayLabels).map(([val, label]) => (
                                    <option key={val} value={val}>{label}</option>
                                ))}
                            </Select>
                        ) : (
                            <Input
                                label="Data"
                                type="date"
                                value={form.data.specific_date}
                                onChange={(e) => form.setData('specific_date', e.target.value)}
                                error={form.errors.specific_date}
                                required
                            />
                        )}

                        <div className="grid grid-cols-2 gap-3">
                            <Input
                                label="Od godziny"
                                type="time"
                                value={form.data.start_time}
                                onChange={(e) => form.setData('start_time', e.target.value)}
                                error={form.errors.start_time}
                                required
                            />
                            <Input
                                label="Do godziny"
                                type="time"
                                value={form.data.end_time}
                                onChange={(e) => form.setData('end_time', e.target.value)}
                                error={form.errors.end_time}
                                required
                            />
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                            {[
                                { label: 'Popołudnie 15:00–18:00', start: '15:00', end: '18:00' },
                                { label: 'Wieczór 18:00–21:00', start: '18:00', end: '21:00' },
                                { label: 'Poranek 09:00–13:00', start: '09:00', end: '13:00' },
                            ].map((preset) => (
                                <button
                                    key={preset.label}
                                    type="button"
                                    onClick={() => {
                                        form.setData('start_time', preset.start);
                                        form.setData('end_time', preset.end);
                                    }}
                                    className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-violet-50 hover:text-[#7C3AED] text-[10px] font-semibold text-[#64748B] transition-colors"
                                >
                                    {preset.label}
                                </button>
                            ))}
                        </div>

                        <Button type="submit" variant="secondary" className="w-full" loading={form.processing} icon={<Plus className="h-4 w-4" />}>
                            Dodaj termin
                        </Button>
                    </form>
                </Card>

                <div className="lg:col-span-2 space-y-6">
                    <Card>
                        <CardHeader
                            title="Zarządzanie czasem i buforem między lekcjami"
                            description="Ustal automatyczną przerwę na odpoczynek między zajęciami oraz preferowane długości lekcji."
                        />
                        <form onSubmit={submitTimeSettings} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
                            <Select
                                label="Przerwa między lekcjami"
                                value={timeForm.data.break_between_lessons_minutes}
                                onChange={(e) => timeForm.setData('break_between_lessons_minutes', Number(e.target.value))}
                            >
                                <option value={0}>Bez przerwy (0 min)</option>
                                <option value={5}>5 minut</option>
                                <option value={10}>10 minut</option>
                                <option value={15}>15 minut</option>
                                <option value={20}>20 minut</option>
                                <option value={30}>30 minut</option>
                            </Select>
                            <Select
                                label="Min. długość lekcji"
                                value={timeForm.data.min_lesson_duration}
                                onChange={(e) => timeForm.setData('min_lesson_duration', Number(e.target.value))}
                            >
                                <option value={30}>30 minut</option>
                                <option value={45}>45 minut</option>
                                <option value={60}>60 minut</option>
                            </Select>
                            <Select
                                label="Maks. długość lekcji"
                                value={timeForm.data.max_lesson_duration}
                                onChange={(e) => timeForm.setData('max_lesson_duration', Number(e.target.value))}
                            >
                                <option value={60}>60 minut</option>
                                <option value={90}>90 minut</option>
                                <option value={120}>120 minut</option>
                            </Select>
                            <Button type="submit" variant="primary" loading={timeForm.processing} icon={<Save className="h-4 w-4" />}>
                                Zapisz czas
                            </Button>
                        </form>
                        <p className="text-[11px] text-[#64748B] mt-3 flex items-center gap-1.5">
                            <Timer className="h-3.5 w-3.5 text-[#7C3AED]" />
                            Informacja o buforze przerw ({timeForm.data.break_between_lessons_minutes} min) oraz czasie odpowiedzi (~{timeForm.data.response_time_minutes} min) wyświetla się uczniom na Twoim profilu.
                        </p>
                    </Card>
                    <Card>
                        <CardHeader title={`Twoje zdefiniowane godziny (${slots.length})`} />
                        {slots.length === 0 ? (
                            <p className="text-sm text-[#64748B] py-4">Nie dodałeś jeszcze żadnych okienek dostępności.</p>
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                {slots.map((slot) => (
                                    <div
                                        key={slot.id}
                                        className={`p-3.5 rounded-xl border flex items-center justify-between gap-2 transition-opacity ${
                                            slot.is_active ? 'bg-white border-slate-200' : 'bg-slate-50 border-slate-200 opacity-60'
                                        }`}
                                    >
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <CalendarIcon className="h-3.5 w-3.5 text-[#7C3AED]" />
                                                <span className="text-xs font-bold text-[#0F172A]">
                                                    {slot.is_recurring ? dayLabels[slot.day_of_week ?? 1] : slot.specific_date}
                                                </span>
                                                <Badge variant={slot.is_recurring ? 'secondary' : 'primary'}>
                                                    {slot.is_recurring ? 'Co tydzień' : 'Jednorazowo'}
                                                </Badge>
                                            </div>
                                            <p className="text-xs font-semibold text-[#2563EB] mt-1 flex items-center gap-1">
                                                <Clock className="h-3 w-3" /> {slot.start_time} – {slot.end_time}
                                            </p>
                                        </div>

                                        <div className="flex items-center gap-1">
                                            <button
                                                type="button"
                                                onClick={() => router.post(route('tutor.calendar.toggle', slot.id), {}, { preserveScroll: true })}
                                                className="p-1.5 rounded-lg text-slate-400 hover:text-[#2563EB] hover:bg-blue-50"
                                                title={slot.is_active ? 'Wyłącz tymczasowo' : 'Aktywuj'}
                                            >
                                                <Power className="h-4 w-4" />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => router.delete(route('tutor.calendar.destroy', slot.id), { preserveScroll: true })}
                                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                                                title="Usuń termin"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </Card>
                </div>
            </div>
        </AppLayout>
    );
}
