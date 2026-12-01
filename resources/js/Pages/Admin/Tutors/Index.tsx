import { Head, Link, router } from '@inertiajs/react';
import { Eye, EyeOff, Search, ShieldCheck, Star } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { PaginatedData } from '@/types';
import { Avatar } from '@/Components/ui/Avatar';
import { Badge } from '@/Components/ui/Badge';
import { Button } from '@/Components/ui/Button';
import { Card } from '@/Components/ui/Card';
import { Input, Select } from '@/Components/ui/Input';
import { Pagination } from '@/Components/ui/Pagination';

interface TutorAdminRow {
    id: number;
    user_id: number;
    name: string;
    email: string;
    avatar_url: string | null;
    headline: string | null;
    hourly_rate: number;
    rating_avg: number;
    reviews_count: number;
    lessons_completed_count: number;
    is_verified: boolean;
    is_visible: boolean;
    subjects: string[];
}

export default function AdminTutorsIndex({
    tutors,
    filters,
}: {
    tutors: PaginatedData<TutorAdminRow>;
    filters: { search: string; verified: string };
}) {
    const [search, setSearch] = useState(filters.search);
    const [verified, setVerified] = useState(filters.verified);

    function filter(e: FormEvent) {
        e.preventDefault();
        router.get(route('admin.tutors.index'), { search: search || undefined, verified: verified || undefined }, { preserveState: true });
    }

    return (
        <AdminLayout title="Zarządzanie korepetytorami">
            <Head title="Korepetytorzy — Admin" />

            <Card className="mb-6" padding="sm">
                <form onSubmit={filter} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                    <Input label="Szukaj korepetytora" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Imię lub e-mail..." />
                    <Select label="Weryfikacja" value={verified} onChange={(e) => setVerified(e.target.value)}>
                        <option value="">Wszyscy</option>
                        <option value="1">Zweryfikowani</option>
                        <option value="0">Oczekujący na weryfikację</option>
                    </Select>
                    <Button type="submit" icon={<Search className="h-4 w-4" />}>Filtruj</Button>
                </form>
            </Card>

            <div className="space-y-4">
                {tutors.data.map((t) => (
                    <Card key={t.id}>
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div className="flex items-start gap-3.5">
                                <Avatar name={t.name} src={t.avatar_url} size="md" verified={t.is_verified} />
                                <div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <Link href={route('admin.users.show', t.user_id)} className="text-sm font-bold text-[#0F172A] hover:text-[#2563EB]">
                                            {t.name}
                                        </Link>
                                        <Badge variant={t.is_verified ? 'success' : 'warning'}>
                                            {t.is_verified ? 'Zweryfikowany' : 'Niezweryfikowany'}
                                        </Badge>
                                        <Badge variant={t.is_visible ? 'primary' : 'danger'}>
                                            {t.is_visible ? 'Widoczny' : 'Ukryty'}
                                        </Badge>
                                    </div>
                                    <p className="text-xs text-[#64748B] mt-0.5">{t.headline}</p>
                                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B] mt-1.5">
                                        <span>Stawka: <strong className="text-[#0F172A]">{t.hourly_rate.toFixed(0)} zł/h</strong></span>
                                        <span>•</span>
                                        <span className="inline-flex items-center gap-1">
                                            <Star className="h-3.5 w-3.5 text-amber-400 fill-amber-400" />
                                            {t.rating_avg.toFixed(2)} ({t.reviews_count} opinii)
                                        </span>
                                        <span>•</span>
                                        <span>Przedmioty: {t.subjects.join(', ') || 'Brak'}</span>
                                    </div>
                                </div>
                            </div>

                            <div className="flex flex-wrap gap-2 shrink-0">
                                <Button
                                    size="sm"
                                    variant={t.is_verified ? 'outline' : 'success'}
                                    icon={<ShieldCheck className="h-3.5 w-3.5" />}
                                    onClick={() => router.post(route('admin.tutors.verify', t.id), {}, { preserveScroll: true })}
                                >
                                    {t.is_verified ? 'Cofnij weryfikację' : 'Zweryfikuj profil'}
                                </Button>
                                <Button
                                    size="sm"
                                    variant={t.is_visible ? 'outline' : 'primary'}
                                    icon={t.is_visible ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                                    onClick={() => router.post(route('admin.tutors.visibility', t.id), {}, { preserveScroll: true })}
                                >
                                    {t.is_visible ? 'Ukryj profil' : 'Pokaż profil'}
                                </Button>
                            </div>
                        </div>
                    </Card>
                ))}
                <Pagination links={tutors.links} />
            </div>
        </AdminLayout>
    );
}
