import { Head, router, useForm } from '@inertiajs/react';
import { Edit2, Plus, Trash2 } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { Badge } from '@/Components/ui/Badge';
import { Button } from '@/Components/ui/Button';
import { Card, CardHeader } from '@/Components/ui/Card';
import { Input, Select } from '@/Components/ui/Input';
import { Modal } from '@/Components/ui/Modal';
import { SubjectIcon } from '@/Components/ui/SubjectIcon';

interface SubjectAdminRow {
    id: number;
    name: string;
    slug: string;
    icon: string;
    color: string;
    description: string;
    sort_order: number;
    is_active: boolean;
    in_use_count: number;
}

const availableIcons = ['Calculator', 'Atom', 'FlaskConical', 'Dna', 'BookOpen', 'Languages', 'Landmark', 'Globe', 'Code2', 'GraduationCap'];

export default function AdminSubjectsIndex({ subjects }: { subjects: SubjectAdminRow[] }) {
    const [editing, setEditing] = useState<SubjectAdminRow | null>(null);

    const createForm = useForm({
        name: '',
        icon: 'BookOpen',
        color: '#2563EB',
        description: '',
        sort_order: subjects.length + 1,
    });

    const editForm = useForm({
        name: '',
        icon: 'BookOpen',
        color: '#2563EB',
        description: '',
        sort_order: 1,
        is_active: true,
    });

    function submitCreate(e: FormEvent) {
        e.preventDefault();
        createForm.post(route('admin.subjects.store'), {
            preserveScroll: true,
            onSuccess: () => createForm.reset('name', 'description'),
        });
    }

    function openEdit(s: SubjectAdminRow) {
        setEditing(s);
        editForm.setData({
            name: s.name,
            icon: s.icon,
            color: s.color,
            description: s.description,
            sort_order: s.sort_order,
            is_active: s.is_active,
        });
    }

    function submitEdit(e: FormEvent) {
        e.preventDefault();
        if (!editing) return;
        editForm.put(route('admin.subjects.update', editing.id), {
            preserveScroll: true,
            onSuccess: () => setEditing(null),
        });
    }

    return (
        <AdminLayout title="Zarządzanie kategoriami i przedmiotami">
            <Head title="Przedmioty — Admin" />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <Card>
                    <CardHeader title="Dodaj nowy przedmiot" />
                    <form onSubmit={submitCreate} className="space-y-4">
                        <Input
                            label="Nazwa przedmiotu"
                            value={createForm.data.name}
                            onChange={(e) => createForm.setData('name', e.target.value)}
                            placeholder="np. Wiedza o społeczeństwie"
                            error={createForm.errors.name}
                            required
                        />
                        <div className="grid grid-cols-2 gap-3">
                            <Select label="Ikona" value={createForm.data.icon} onChange={(e) => createForm.setData('icon', e.target.value)}>
                                {availableIcons.map((ic) => (
                                    <option key={ic} value={ic}>{ic}</option>
                                ))}
                            </Select>
                            <Input
                                label="Kolor (HEX)"
                                type="color"
                                value={createForm.data.color}
                                onChange={(e) => createForm.setData('color', e.target.value)}
                                className="h-[42px] p-1"
                            />
                        </div>
                        <Input
                            label="Kolejność wyświetlania"
                            type="number"
                            value={createForm.data.sort_order}
                            onChange={(e) => createForm.setData('sort_order', Number(e.target.value))}
                        />
                        <Input
                            label="Krótki opis"
                            value={createForm.data.description}
                            onChange={(e) => createForm.setData('description', e.target.value)}
                        />
                        <Button type="submit" className="w-full" loading={createForm.processing} icon={<Plus className="h-4 w-4" />}>
                            Dodaj przedmiot
                        </Button>
                    </form>
                </Card>

                <div className="lg:col-span-2 space-y-3">
                    {subjects.map((s) => (
                        <Card key={s.id} padding="sm">
                            <div className="flex items-center justify-between gap-3">
                                <div className="flex items-center gap-3">
                                    <div
                                        className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0"
                                        style={{ backgroundColor: `${s.color}15`, color: s.color }}
                                    >
                                        <SubjectIcon name={s.icon} />
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <span className="text-xs font-mono text-[#64748B]">#{s.sort_order}</span>
                                            <h3 className="text-sm font-bold text-[#0F172A]">{s.name}</h3>
                                            <Badge variant={s.is_active ? 'success' : 'neutral'}>
                                                {s.is_active ? 'Aktywny' : 'Ukryty'}
                                            </Badge>
                                        </div>
                                        <p className="text-xs text-[#64748B]">{s.description || s.slug} • Powiązań: {s.in_use_count}</p>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                    <Button size="sm" variant="outline" icon={<Edit2 className="h-3.5 w-3.5" />} onClick={() => openEdit(s)}>
                                        Edytuj
                                    </Button>
                                    <Button
                                        size="sm"
                                        variant="danger"
                                        disabled={s.in_use_count > 0}
                                        title={s.in_use_count > 0 ? 'Przedmiot jest używany — nie można usunąć' : 'Usuń przedmiot'}
                                        icon={<Trash2 className="h-3.5 w-3.5" />}
                                        onClick={() => router.delete(route('admin.subjects.destroy', s.id), { preserveScroll: true })}
                                    />
                                </div>
                            </div>
                        </Card>
                    ))}
                </div>
            </div>

            <Modal open={!!editing} onClose={() => setEditing(null)} title={`Edytuj: ${editing?.name ?? ''}`}>
                <form onSubmit={submitEdit} className="space-y-4">
                    <Input label="Nazwa" value={editForm.data.name} onChange={(e) => editForm.setData('name', e.target.value)} required />
                    <div className="grid grid-cols-2 gap-3">
                        <Select label="Ikona" value={editForm.data.icon} onChange={(e) => editForm.setData('icon', e.target.value)}>
                            {availableIcons.map((ic) => (
                                <option key={ic} value={ic}>{ic}</option>
                            ))}
                        </Select>
                        <Input label="Kolor" type="color" value={editForm.data.color} onChange={(e) => editForm.setData('color', e.target.value)} className="h-[42px] p-1" />
                    </div>
                    <Input label="Kolejność" type="number" value={editForm.data.sort_order} onChange={(e) => editForm.setData('sort_order', Number(e.target.value))} />
                    <Input label="Opis" value={editForm.data.description} onChange={(e) => editForm.setData('description', e.target.value)} />
                    <label className="flex items-center gap-2 text-xs font-medium text-[#0F172A]">
                        <input type="checkbox" checked={editForm.data.is_active} onChange={(e) => editForm.setData('is_active', e.target.checked)} />
                        Przedmiot aktywny i widoczny w wyborze
                    </label>
                    <div className="flex justify-end gap-2">
                        <Button type="button" variant="ghost" onClick={() => setEditing(null)}>Anuluj</Button>
                        <Button type="submit" loading={editForm.processing}>Zapisz zmiany</Button>
                    </div>
                </form>
            </Modal>
        </AdminLayout>
    );
}
