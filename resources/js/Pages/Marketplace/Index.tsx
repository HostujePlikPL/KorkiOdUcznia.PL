import { Head, router } from '@inertiajs/react';
import { Filter, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { PublicLayout } from '@/Layouts/PublicLayout';
import { PaginatedData, SubjectItem, TutorCardItem } from '@/types';
import { Button } from '@/Components/ui/Button';
import { Card } from '@/Components/ui/Card';
import { EmptyState } from '@/Components/ui/EmptyState';
import { Input, Select } from '@/Components/ui/Input';
import { Pagination } from '@/Components/ui/Pagination';
import { TutorCard } from '@/Components/ui/TutorCard';
import { AdSlot } from '@/Components/AdSlot';

interface Filters {
    search?: string;
    subject?: string;
    level?: string;
    max_price?: string;
    min_rating?: string;
    day?: string;
    duration?: string;
    sort?: string;
}

export default function MarketplaceIndex({
    tutors,
    subjects,
    filters,
}: {
    tutors: PaginatedData<TutorCardItem>;
    subjects: SubjectItem[];
    filters: Filters;
}) {
    const [form, setForm] = useState<Filters>({
        search: filters.search ?? '',
        subject: filters.subject ?? '',
        level: filters.level ?? '',
        max_price: filters.max_price ?? '',
        min_rating: filters.min_rating ?? '',
        day: filters.day ?? '',
        duration: filters.duration ?? '',
        sort: filters.sort ?? 'recommended',
    });

    function applyFilters(e?: FormEvent) {
        e?.preventDefault();
        const params = Object.fromEntries(
            Object.entries(form).filter(([, val]) => val !== '' && val !== undefined)
        );
        router.get(route('tutors.index'), params, { preserveState: true, replace: true });
    }

    function resetFilters() {
        setForm({
            search: '',
            subject: '',
            level: '',
            max_price: '',
            min_rating: '',
            day: '',
            duration: '',
            sort: 'recommended',
        });
        router.get(route('tutors.index'));
    }

    return (
        <PublicLayout>
            <Head title="Znajdź korepetytora" />

            <div className="bg-white dark:bg-slate-950/60 border-b border-slate-200/80 dark:border-slate-800">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#2563EB] dark:text-sky-400">
                            Katalog sprawdzonych korepetytorów
                        </span>
                        <h1 className="text-2xl sm:text-4xl font-extrabold text-[#0F172A] dark:text-white tracking-tight mt-1">
                            Marketplace korepetytorów
                        </h1>
                        <p className="text-sm sm:text-base text-[#64748B] dark:text-slate-400 mt-1.5">
                            Znaleziono <strong className="text-[#0F172A] dark:text-white">{tutors.total}</strong> dopasowanych korepetytorów gotowych na lekcję 1-na-1.
                        </p>
                    </div>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* Zaawansowane filtry */}
                <Card className="mb-8 border-slate-200/90 dark:border-slate-800 shadow-sm">
                    <form onSubmit={applyFilters} className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                            <Input
                                label="Szukaj po nazwie lub temacie"
                                value={form.search}
                                onChange={(e) => setForm({ ...form, search: e.target.value })}
                                placeholder="np. Zuzanna, matura, Python..."
                            />
                            <Select
                                label="Przedmiot"
                                value={form.subject}
                                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                            >
                                <option value="">Wszystkie przedmioty</option>
                                {subjects.map((s) => (
                                    <option key={s.id} value={s.slug}>
                                        {s.name}
                                    </option>
                                ))}
                            </Select>
                            <Select
                                label="Poziom edukacji"
                                value={form.level}
                                onChange={(e) => setForm({ ...form, level: e.target.value })}
                            >
                                <option value="">Dowolny poziom</option>
                                <option value="szkola_podstawowa">Szkoła podstawowa</option>
                                <option value="szkola_srednia">Szkoła średnia</option>
                                <option value="matura_podstawowa">Matura podstawowa</option>
                                <option value="matura_rozszerzona">Matura rozszerzona</option>
                                <option value="studia">Studia</option>
                            </Select>
                            <Select
                                label="Dostępność (dzień)"
                                value={form.day}
                                onChange={(e) => setForm({ ...form, day: e.target.value })}
                            >
                                <option value="">Dowolny dzień</option>
                                <option value="1">Poniedziałek</option>
                                <option value="2">Wtorek</option>
                                <option value="3">Środa</option>
                                <option value="4">Czwartek</option>
                                <option value="5">Piątek</option>
                                <option value="6">Sobota</option>
                                <option value="7">Niedziela</option>
                            </Select>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
                            <Input
                                label="Maksymalna cena (zł / godz.)"
                                type="number"
                                min={10}
                                max={500}
                                value={form.max_price}
                                onChange={(e) => setForm({ ...form, max_price: e.target.value })}
                                placeholder="np. 70"
                            />
                            <Select
                                label="Minimalna ocena"
                                value={form.min_rating}
                                onChange={(e) => setForm({ ...form, min_rating: e.target.value })}
                            >
                                <option value="">Dowolna ocena</option>
                                <option value="4.5">4.5 ★ i wyżej</option>
                                <option value="4.8">4.8 ★ i wyżej</option>
                                <option value="5.0">Tylko 5.0 ★</option>
                            </Select>
                            <Select
                                label="Czas trwania lekcji"
                                value={form.duration}
                                onChange={(e) => setForm({ ...form, duration: e.target.value })}
                            >
                                <option value="">Dowolny czas</option>
                                <option value="45">45 minut</option>
                                <option value="60">60 minut</option>
                                <option value="90">90 minut</option>
                                <option value="120">120 minut</option>
                            </Select>
                            <Select
                                label="Sortowanie"
                                value={form.sort}
                                onChange={(e) => setForm({ ...form, sort: e.target.value })}
                            >
                                <option value="recommended">Polecani (ocena i weryfikacja)</option>
                                <option value="price_asc">Cena: od najniższej</option>
                                <option value="price_desc">Cena: od najwyższej</option>
                            </Select>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200/80 dark:border-slate-800">
                            <span className="text-xs text-[#64748B] dark:text-slate-400 inline-flex items-center gap-1.5">
                                <SlidersHorizontal className="h-3.5 w-3.5" />
                                Aktualna dostępność i sprawdzone opinie korepetytorów
                            </span>
                            <div className="flex items-center gap-2">
                                <Button type="button" variant="ghost" size="sm" onClick={resetFilters} icon={<RotateCcw className="h-3.5 w-3.5" />}>
                                    Wyczyść
                                </Button>
                                <Button type="submit" size="sm" icon={<Filter className="h-3.5 w-3.5" />}>
                                    Zastosuj filtry
                                </Button>
                            </div>
                        </div>
                    </form>
                </Card>

                <AdSlot slotKey="marketplace_sidebar" compact className="mb-6" />

                {tutors.data.length === 0 ? (
                    <EmptyState
                        icon={<Search className="h-6 w-6" />}
                        title="Brak korepetytorów dla wybranych filtrów"
                        description="Spróbuj zwiększyć maksymalną stawkę lub wyczyścić filtr dnia dostępności."
                        action={<Button onClick={resetFilters}>Pokaż wszystkich korepetytorów</Button>}
                    />
                ) : (
                    <>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                            {tutors.data.map((tutor) => (
                                <TutorCard key={tutor.id} tutor={tutor} />
                            ))}
                        </div>
                        <Pagination links={tutors.links} />
                    </>
                )}
            </div>
        </PublicLayout>
    );
}
