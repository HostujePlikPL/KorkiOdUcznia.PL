import { Head, Link, router } from '@inertiajs/react';
import { Eye, Search } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { PaginatedData } from '@/types';
import { Avatar } from '@/Components/ui/Avatar';
import { Badge } from '@/Components/ui/Badge';
import { Button } from '@/Components/ui/Button';
import { Card } from '@/Components/ui/Card';
import { Input, Select } from '@/Components/ui/Input';
import { Pagination } from '@/Components/ui/Pagination';

interface UserRow {
    id: number;
    name: string;
    email: string;
    avatar_url: string | null;
    roles: string[];
    is_active: boolean;
    is_banned: boolean;
    is_minor: boolean;
    guardian_consent_status: string;
    points: number;
    last_login_at: string | null;
    created_at: string;
}

export default function AdminUsersIndex({
    users,
    roles,
    filters,
}: {
    users: PaginatedData<UserRow>;
    roles: { id: number; slug: string; name: string }[];
    filters: { search?: string; role?: string; status?: string; minor?: string };
}) {
    const [form, setForm] = useState({
        search: filters.search ?? '',
        role: filters.role ?? '',
        status: filters.status ?? '',
        minor: filters.minor ?? '',
    });

    function submit(e: FormEvent) {
        e.preventDefault();
        const params = Object.fromEntries(Object.entries(form).filter(([, v]) => v !== ''));
        router.get(route('admin.users.index'), params, { preserveState: true });
    }

    return (
        <AdminLayout title="Zarządzanie użytkownikami">
            <Head title="Użytkownicy — Admin" />

            <Card className="mb-6" padding="sm">
                <form onSubmit={submit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
                    <Input
                        label="Szukaj (imię lub e-mail)"
                        value={form.search}
                        onChange={(e) => setForm({ ...form, search: e.target.value })}
                        placeholder="np. Michał..."
                    />
                    <Select label="Rola" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                        <option value="">Wszystkie role</option>
                        {roles.map((r) => (
                            <option key={r.id} value={r.slug}>{r.name}</option>
                        ))}
                    </Select>
                    <Select label="Status konta" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                        <option value="">Dowolny</option>
                        <option value="active">Aktywne</option>
                        <option value="inactive">Nieaktywne</option>
                        <option value="banned">Zablokowane</option>
                    </Select>
                    <Select label="Wiek / Ochrona" value={form.minor} onChange={(e) => setForm({ ...form, minor: e.target.value })}>
                        <option value="">Wszyscy</option>
                        <option value="1">Tylko niepełnoletni</option>
                    </Select>
                    <Button type="submit" icon={<Search className="h-4 w-4" />}>Filtruj</Button>
                </form>
            </Card>

            <Card padding="none">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 border-b border-slate-200 text-[#64748B]">
                            <tr>
                                <th className="py-3 px-4 font-semibold">Użytkownik</th>
                                <th className="py-3 px-4 font-semibold">Role</th>
                                <th className="py-3 px-4 font-semibold">Status</th>
                                <th className="py-3 px-4 font-semibold">Ochrona RODO</th>
                                <th className="py-3 px-4 font-semibold">Ostatnie logowanie</th>
                                <th className="py-3 px-4 font-semibold text-right">Akcje</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {users.data.map((u) => (
                                <tr key={u.id} className="hover:bg-slate-50/70">
                                    <td className="py-3 px-4">
                                        <div className="flex items-center gap-2.5">
                                            <Avatar name={u.name} src={u.avatar_url} size="sm" />
                                            <div>
                                                <p className="font-bold text-[#0F172A]">{u.name}</p>
                                                <p className="text-[#64748B]">{u.email}</p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="py-3 px-4">
                                        <div className="flex flex-wrap gap-1">
                                            {u.roles.map((r) => (
                                                <Badge key={r} variant="primary">{r}</Badge>
                                            ))}
                                        </div>
                                    </td>
                                    <td className="py-3 px-4">
                                        {u.is_banned ? (
                                            <Badge variant="danger">Zablokowany</Badge>
                                        ) : u.is_active ? (
                                            <Badge variant="success">Aktywny</Badge>
                                        ) : (
                                            <Badge variant="neutral">Nieaktywny</Badge>
                                        )}
                                    </td>
                                    <td className="py-3 px-4">
                                        {u.is_minor ? (
                                            <Badge variant={u.guardian_consent_status === 'approved' ? 'success' : 'warning'}>
                                                Niepełnoletni ({u.guardian_consent_status === 'approved' ? 'zgoda OK' : 'brak zgody'})
                                            </Badge>
                                        ) : (
                                            <span className="text-[#64748B]">Pełnoletni</span>
                                        )}
                                    </td>
                                    <td className="py-3 px-4 text-[#64748B]">{u.last_login_at || 'Brak'}</td>
                                    <td className="py-3 px-4 text-right">
                                        <Link href={route('admin.users.show', u.id)}>
                                            <Button size="sm" variant="outline" icon={<Eye className="h-3.5 w-3.5" />}>
                                                Szczegóły
                                            </Button>
                                        </Link>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </Card>
            <Pagination links={users.links} />
        </AdminLayout>
    );
}
