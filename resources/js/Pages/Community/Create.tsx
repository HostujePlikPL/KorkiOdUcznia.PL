import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, ImagePlus, Send } from 'lucide-react';
import { FormEvent } from 'react';
import { PublicLayout } from '@/Layouts/PublicLayout';
import { SubjectItem } from '@/types';
import { Button } from '@/Components/ui/Button';
import { Card } from '@/Components/ui/Card';
import { Input, Select, Textarea } from '@/Components/ui/Input';

export default function CommunityCreate({ subjects }: { subjects: SubjectItem[] }) {
    const form = useForm<{
        subject_id: string;
        title: string;
        body: string;
        grade_level: string;
        difficulty: string;
        is_urgent: boolean;
        attachments: File[];
    }>({
        subject_id: subjects[0]?.id ? String(subjects[0].id) : '',
        title: '',
        body: '',
        grade_level: 'Liceum / Technikum',
        difficulty: 'srednie',
        is_urgent: false,
        attachments: [],
    });

    function submit(e: FormEvent) {
        e.preventDefault();
        form.post(route('community.store'), { forceFormData: true });
    }

    return (
        <PublicLayout>
            <Head title="Zadaj pytanie społeczności" />

            <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
                <Link href={route('community.index')} className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64748B] hover:text-[#0F172A] mb-6">
                    <ArrowLeft className="h-4 w-4" /> Wróć do społeczności
                </Link>

                <Card padding="lg">
                    <h1 className="text-2xl font-extrabold text-[#0F172A]">Zadaj pytanie lub dodaj zadanie</h1>
                    <p className="text-sm text-[#64748B] mt-1 mb-6">
                        Opisz dokładnie problem i dodaj zdjęcie treści zadania, aby szybciej otrzymać rozwiązanie.
                    </p>

                    <form onSubmit={submit} className="space-y-5">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            <Select
                                label="Przedmiot"
                                value={form.data.subject_id}
                                onChange={(e) => form.setData('subject_id', e.target.value)}
                                error={form.errors.subject_id}
                                required
                            >
                                {subjects.map((s) => (
                                    <option key={s.id} value={s.id}>{s.name}</option>
                                ))}
                            </Select>

                            <Select
                                label="Poziom"
                                value={form.data.grade_level}
                                onChange={(e) => form.setData('grade_level', e.target.value)}
                            >
                                <option value="Szkoła podstawowa">Szkoła podstawowa</option>
                                <option value="Liceum / Technikum">Liceum / Technikum</option>
                                <option value="Matura podstawowa">Matura podstawowa</option>
                                <option value="Matura rozszerzona">Matura rozszerzona</option>
                                <option value="Studia">Studia</option>
                            </Select>

                            <Select
                                label="Trudność zadania"
                                value={form.data.difficulty}
                                onChange={(e) => form.setData('difficulty', e.target.value)}
                            >
                                <option value="latwe">Łatwe</option>
                                <option value="srednie">Średnie</option>
                                <option value="trudne">Trudne / Olimpijskie</option>
                            </Select>
                        </div>

                        <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#0F172A] cursor-pointer">
                            <input
                                type="checkbox"
                                checked={form.data.is_urgent}
                                onChange={(e) => form.setData('is_urgent', e.target.checked)}
                                className="rounded border-slate-300 text-rose-600"
                            />
                            Pilne zadanie (np. sprawdzian jutro!)
                        </label>

                        <Input
                            label="Tytuł pytania"
                            value={form.data.title}
                            onChange={(e) => form.setData('title', e.target.value)}
                            placeholder="np. Jak wyznaczyć zbiór wartości funkcji kwadratowej w przedziale?"
                            error={form.errors.title}
                            required
                        />

                        <Textarea
                            label="Treść zadania i opis czego już próbowałeś"
                            value={form.data.body}
                            onChange={(e) => form.setData('body', e.target.value)}
                            placeholder="Przepisz treść zadania i napisz w którym momencie się zatrzymałeś..."
                            className="min-h-[160px]"
                            error={form.errors.body}
                            required
                        />

                        <div>
                            <label className="block text-xs font-semibold text-[#0F172A] mb-2">
                                Zdjęcia zadania (opcjonalnie, maks. 3 pliki JPG/PNG/WebP do 4 MB)
                            </label>
                            <label className="flex items-center justify-center gap-2 p-5 rounded-xl border-2 border-dashed border-slate-200 hover:border-[#2563EB] bg-slate-50/70 cursor-pointer transition-colors text-xs font-semibold text-[#64748B]">
                                <ImagePlus className="h-5 w-5 text-[#2563EB]" />
                                {form.data.attachments.length > 0
                                    ? `Wybrano plików: ${form.data.attachments.length}`
                                    : 'Kliknij, aby dodać zdjęcia zadania'}
                                <input
                                    type="file"
                                    multiple
                                    accept="image/jpeg,image/png,image/webp"
                                    onChange={(e) => form.setData('attachments', Array.from(e.target.files ?? []).slice(0, 3))}
                                    className="hidden"
                                />
                            </label>
                            {form.errors.attachments && <p className="text-xs text-rose-600 mt-1">{form.errors.attachments}</p>}
                        </div>

                        <div className="flex justify-end gap-3 pt-2">
                            <Link href={route('community.index')}>
                                <Button type="button" variant="ghost">Anuluj</Button>
                            </Link>
                            <Button type="submit" loading={form.processing} icon={<Send className="h-4 w-4" />}>
                                Opublikuj pytanie
                            </Button>
                        </div>
                    </form>
                </Card>
            </div>
        </PublicLayout>
    );
}
