import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { ArrowLeft, Ban, Plus, Power, Save, Shield, Trash2 } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { PageProps, UserBadgeItem } from '@/types';
import { Avatar } from '@/Components/ui/Avatar';
import { Badge } from '@/Components/ui/Badge';
import { Button } from '@/Components/ui/Button';
import { Card, CardHeader } from '@/Components/ui/Card';
import { Input, Select, Textarea } from '@/Components/ui/Input';
import { Modal } from '@/Components/ui/Modal';
import { UserBadgePill } from '@/Components/ui/UserBadgePill';

interface ManagedUser {
    id: number;
    name: string;
    email: string;
    avatar_url: string | null;
    is_active: boolean;
    is_banned: boolean;
    ban_reason: string | null;
    is_minor: boolean;
    guardian_consent_status: string;
    guardian_email: string | null;
    can_learn: boolean;
    can_teach: boolean;
    points: number;
    city: string;
    school_type: string;
    grade_level: string;
    role_slugs: string[];
    created_at: string;
}

export default function AdminUserShow({
    managedUser,
    allRoles,
    userBadges,
    allBadges,
    bookings,
    activityLogs,
}: {
    managedUser: ManagedUser;
    allRoles: { id: number; slug: string; name: string }[];
    userBadges: UserBadgeItem[];
    allBadges: { id: number; slug: string; name: string; description: string; icon: string; color: string; rarity: string }[];
    bookings: { id: number; booking_code: string; role_in_booking: string; other_name: string; subject_name: string; status: string; scheduled_start_at: string }[];
    activityLogs: { id: number; action: string; description: string; ip_address: string | null; created_at: string }[];
}) {
    const { auth } = usePage<PageProps>().props;
    const canManageUsers = auth.user?.permissions.includes('users.manage') ?? false;
    const canChangeRoles = auth.user?.permissions.includes('users.roles') ?? false;

    const [banModal, setBanModal] = useState(false);

    const badgeForm = useForm({
        badge_id: allBadges[0]?.id ? String(allBadges[0].id) : '',
        note: '',
    });

    function submitBadge(e: FormEvent) {
        e.preventDefault();
        badgeForm.post(route('admin.users.badges.grant', managedUser.id), {
            preserveScroll: true,
            onSuccess: () => badgeForm.setData('note', ''),
        });
    }

    const editForm = useForm({
        name: managedUser.name,
        email: managedUser.email,
        city: managedUser.city,
        school_type: managedUser.school_type,
        grade_level: managedUser.grade_level,
        guardian_consent_status: managedUser.guardian_consent_status,
    });

    const roleForm = useForm({
        roles: managedUser.role_slugs,
    });

    const banForm = useForm({
        ban_reason: '',
    });

    function toggleRole(slug: string) {
        const has = roleForm.data.roles.includes(slug);
        roleForm.setData('roles', has ? roleForm.data.roles.filter((r) => r !== slug) : [...roleForm.data.roles, slug]);
    }

    function submitEdit(e: FormEvent) {
        e.preventDefault();
        editForm.put(route('admin.users.update', managedUser.id), { preserveScroll: true });
    }

    function submitRoles(e: FormEvent) {
        e.preventDefault();
        roleForm.put(route('admin.users.roles', managedUser.id), { preserveScroll: true });
    }

    function submitBan(e: FormEvent) {
        e.preventDefault();
        banForm.post(route('admin.users.ban', managedUser.id), {
            onSuccess: () => {
                setBanModal(false);
                banForm.reset();
            },
        });
    }

    return (
        <AdminLayout title={`Użytkownik: ${managedUser.name}`}>
            <Head title={`${managedUser.name} — Admin`} />

            <Link href={route('admin.users.index')} className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64748B] hover:text-[#0F172A] mb-5">
                <ArrowLeft className="h-4 w-4" /> Wróć do listy użytkowników
            </Link>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-6">
                    {/* Nagłówek i szybkie akcje */}
                    <Card>
                        <div className="flex flex-wrap items-center justify-between gap-4">
                            <div className="flex items-center gap-3.5">
                                <Avatar name={managedUser.name} src={managedUser.avatar_url} size="lg" />
                                <div>
                                    <h2 className="text-lg font-extrabold text-[#0F172A]">{managedUser.name}</h2>
                                    <p className="text-xs text-[#64748B]">{managedUser.email} • Dołączył {managedUser.created_at}</p>
                                    <div className="flex flex-wrap gap-1.5 mt-2">
                                        {managedUser.is_banned ? (
                                            <Badge variant="danger">Zablokowany: {managedUser.ban_reason}</Badge>
                                        ) : managedUser.is_active ? (
                                            <Badge variant="success">Aktywny</Badge>
                                        ) : (
                                            <Badge variant="neutral">Dezaktywowany</Badge>
                                        )}
                                        {managedUser.is_minor && <Badge variant="warning">Niepełnoletni</Badge>}
                                    </div>
                                </div>
                            </div>

                            {canManageUsers && (
                                <div className="flex flex-wrap gap-2">
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        icon={<Power className="h-3.5 w-3.5" />}
                                        onClick={() => router.post(route('admin.users.toggle-active', managedUser.id), {}, { preserveScroll: true })}
                                    >
                                        {managedUser.is_active ? 'Dezaktywuj' : 'Aktywuj'}
                                    </Button>
                                    {managedUser.is_banned ? (
                                        <Button
                                            size="sm"
                                            variant="success"
                                            onClick={() => router.post(route('admin.users.ban', managedUser.id), {}, { preserveScroll: true })}
                                        >
                                            Odblokuj konto
                                        </Button>
                                    ) : (
                                        <Button
                                            size="sm"
                                            variant="danger"
                                            icon={<Ban className="h-3.5 w-3.5" />}
                                            onClick={() => setBanModal(true)}
                                        >
                                            Zablokuj konto
                                        </Button>
                                    )}
                                </div>
                            )}
                        </div>
                    </Card>

                    {/* Edycja danych */}
                    {canManageUsers && (
                        <Card>
                            <CardHeader title="Edycja danych użytkownika" />
                            <form onSubmit={submitEdit} className="space-y-4">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <Input
                                        label="Imię i nazwisko"
                                        value={editForm.data.name}
                                        onChange={(e) => editForm.setData('name', e.target.value)}
                                        error={editForm.errors.name}
                                    />
                                    <Input
                                        label="E-mail"
                                        type="email"
                                        value={editForm.data.email}
                                        onChange={(e) => editForm.setData('email', e.target.value)}
                                        error={editForm.errors.email}
                                    />
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                    <Input
                                        label="Miasto"
                                        value={editForm.data.city}
                                        onChange={(e) => editForm.setData('city', e.target.value)}
                                    />
                                    <Input
                                        label="Szkoła"
                                        value={editForm.data.school_type}
                                        onChange={(e) => editForm.setData('school_type', e.target.value)}
                                    />
                                    <Select
                                        label="Status zgody opiekuna"
                                        value={editForm.data.guardian_consent_status}
                                        onChange={(e) => editForm.setData('guardian_consent_status', e.target.value)}
                                    >
                                        <option value="not_required">Nie wymagana</option>
                                        <option value="pending">Oczekująca</option>
                                        <option value="approved">Zatwierdzona</option>
                                    </Select>
                                </div>
                                <Button type="submit" size="sm" loading={editForm.processing} icon={<Save className="h-4 w-4" />}>
                                    Zapisz dane
                                </Button>
                            </form>
                        </Card>
                    )}

                    {/* Zarządzanie rolami (Super Admin) */}
                    {canChangeRoles && (
                        <Card>
                            <CardHeader
                                title="Role i uprawnienia konta"
                                description="Dostępne wyłącznie dla Super Admina."
                                action={<Shield className="h-4 w-4 text-[#7C3AED]" />}
                            />
                            <form onSubmit={submitRoles} className="space-y-4">
                                <div className="flex flex-wrap gap-2">
                                    {allRoles.map((r) => {
                                        const active = roleForm.data.roles.includes(r.slug);
                                        return (
                                            <button
                                                key={r.id}
                                                type="button"
                                                onClick={() => toggleRole(r.slug)}
                                                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                                                    active
                                                        ? 'bg-blue-50 border-[#2563EB] text-[#2563EB]'
                                                        : 'bg-white border-slate-200 text-[#64748B]'
                                                }`}
                                            >
                                                {r.name}
                                            </button>
                                        );
                                    })}
                                </div>
                                <Button type="submit" size="sm" variant="secondary" loading={roleForm.processing}>
                                    Zaktualizuj role
                                </Button>
                            </form>
                        </Card>
                    )}

                    {/* Odznaki i osiągnięcia */}
                    <Card>
                        <CardHeader
                            title={`Odznaki i osiągnięcia (${userBadges.length})`}
                            description="Specjalne i automatyczne wyróżnienia widoczne na profilu użytkownika."
                        />
                        {userBadges.length > 0 ? (
                            <div className="flex flex-wrap gap-2 mb-4">
                                {userBadges.map((b) => (
                                    <div key={b.id} className="inline-flex items-center gap-1 bg-slate-50 pr-1.5 rounded-full border border-slate-200">
                                        <UserBadgePill badge={b} />
                                        {canManageUsers && (
                                            <button
                                                type="button"
                                                title="Odbierz odznakę"
                                                onClick={() => router.delete(route('admin.users.badges.revoke', [managedUser.id, b.id]), { preserveScroll: true })}
                                                className="p-1 text-slate-400 hover:text-rose-600 transition-colors"
                                            >
                                                <Trash2 className="h-3 w-3" />
                                            </button>
                                        )}
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-xs text-[#64748B] mb-4">Użytkownik nie posiada jeszcze odznak.</p>
                        )}

                        {canManageUsers && allBadges.length > 0 && (
                            <form onSubmit={submitBadge} className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-slate-100 items-end">
                                <Select
                                    label="Przyznaj odznakę"
                                    value={badgeForm.data.badge_id}
                                    onChange={(e) => badgeForm.setData('badge_id', e.target.value)}
                                >
                                    {allBadges.map((b) => (
                                        <option key={b.id} value={b.id}>
                                            {b.name}
                                        </option>
                                    ))}
                                </Select>
                                <Input
                                    label="Notatka (opcjonalnie)"
                                    value={badgeForm.data.note}
                                    onChange={(e) => badgeForm.setData('note', e.target.value)}
                                    placeholder="np. Za udział w testach beta"
                                />
                                <Button type="submit" size="sm" variant="primary" loading={badgeForm.processing} icon={<Plus className="h-4 w-4" />}>
                                    Przyznaj odznakę
                                </Button>
                            </form>
                        )}
                    </Card>

                    {/* Historia rezerwacji */}
                    <Card>
                        <CardHeader title={`Historia rezerwacji (${bookings.length})`} />
                        {bookings.length === 0 ? (
                            <p className="text-xs text-[#64748B]">Brak rezerwacji dla tego konta.</p>
                        ) : (
                            <div className="space-y-2">
                                {bookings.map((b) => (
                                    <div key={b.id} className="p-3 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
                                        <div>
                                            <span className="font-mono text-[#64748B]">{b.booking_code}</span> •{' '}
                                            <span className="font-bold text-[#0F172A]">{b.subject_name}</span> ({b.role_in_booking} z {b.other_name})
                                            <p className="text-[#64748B]">{b.scheduled_start_at}</p>
                                        </div>
                                        <Badge variant="neutral">{b.status}</Badge>
                                    </div>
                                ))}
                            </div>
                        )}
                    </Card>
                </div>

                {/* Historia aktywności */}
                <div>
                    <Card>
                        <CardHeader title="Historia aktywności" />
                        {activityLogs.length === 0 ? (
                            <p className="text-xs text-[#64748B]">Brak logów aktywności.</p>
                        ) : (
                            <div className="space-y-3">
                                {activityLogs.map((l) => (
                                    <div key={l.id} className="text-xs pb-2.5 border-b border-slate-100 last:border-0">
                                        <p className="font-semibold text-[#0F172A]">{l.description}</p>
                                        <p className="text-[11px] text-[#64748B] mt-0.5">
                                            {l.created_at} {l.ip_address ? `• IP: ${l.ip_address}` : ''}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        )}
                    </Card>
                </div>
            </div>

            <Modal open={banModal} onClose={() => setBanModal(false)} title="Zablokuj konto użytkownika">
                <form onSubmit={submitBan} className="space-y-4">
                    <Textarea
                        label="Powód blokady"
                        value={banForm.data.ban_reason}
                        onChange={(e) => banForm.setData('ban_reason', e.target.value)}
                        placeholder="np. Naruszenie regulaminu lub spam..."
                        required
                    />
                    <div className="flex justify-end gap-2">
                        <Button type="button" variant="ghost" onClick={() => setBanModal(false)}>Anuluj</Button>
                        <Button type="submit" variant="danger" loading={banForm.processing}>Zablokuj konto</Button>
                    </div>
                </form>
            </Modal>
        </AdminLayout>
    );
}
