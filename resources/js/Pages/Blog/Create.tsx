import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, ImagePlus, Plus, Send, X } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { PublicLayout } from '@/Layouts/PublicLayout';
import { SubjectItem } from '@/types';
import { Button } from '@/Components/ui/Button';
import { Card } from '@/Components/ui/Card';
import { Input, Select, Textarea } from '@/Components/ui/Input';

export default function BlogCreate({ subjects }: { subjects: SubjectItem[] }) {
    const [tagInput, setTagInput] = useState('');

    const form = useForm<{
        subject_id: string;
        title: string;
        excerpt: string;
        content: string;
        difficulty_level: string;
        tags: string[];
        cover_image: File | null;
    }>({
        subject_id: subjects[0]?.id ? String(subjects[0].id) : '',
        title: '',
        excerpt: '',
        content: '',
        difficulty_level: 'sredni',
        tags: [],
        cover_image: null,
    });

    function addTag() {
        const t = tagInput.trim();
        if (!t || form.data.tags.includes(t) || form.data.tags.length >= 8) return;
        form.setData('tags', [...form.data.tags, t]);
        setTagInput('');
    }

    function submit(e: FormEvent) {
        e.preventDefault();
        form.post(route('blog.store'), { forceFormData: true });
    }

    return (
        <PublicLayout>
            <Head title="Napisz artykuł lub poradnik" />

            <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
                <Link href={route('blog.index')} className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64748B] hover:text-[#0F172A] mb-6">
                    <ArrowLeft className="h-4 w-4" /> Wróć do blogów i poradników
                </Link>

                <Card padding="lg">
                    <h1 className="text-2xl font-extrabold text-[#0F172A]">Wytłumacz temat na blogu (+30 pkt)</h1>
                    <p className="text-sm text-[#64748B] mt-1 mb-6">
                        Podziel się wiedzą w przystępny sposób. Możesz używać nagłówków (np. <code>## Krok 1</code>) oraz list, aby wpis był czytelny.
                    </p>

                    <form onSubmit={submit} className="space-y-5">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                                label="Poziom trudności"
                                value={form.data.difficulty_level}
                                onChange={(e) => form.setData('difficulty_level', e.target.value)}
                            >
                                <option value="podstawowy">Podstawowy</option>
                                <option value="sredni">Średni</option>
                                <option value="rozszerzony">Rozszerzony / Maturalny</option>
                            </Select>
                        </div>

                        <Input
                            label="Tytuł poradnika"
                            value={form.data.title}
                            onChange={(e) => form.setData('title', e.target.value)}
                            placeholder="np. Funkcja kwadratowa i wzory Viète'a — wyjaśnienie krok po kroku"
                            error={form.errors.title}
                            required
                        />

                        <Input
                            label="Krótkie podsumowanie (opcjonalnie)"
                            value={form.data.excerpt}
                            onChange={(e) => form.setData('excerpt', e.target.value)}
                            placeholder="Jedno-dwa zdania zachęcające do przeczytania..."
                            error={form.errors.excerpt}
                        />

                        <Textarea
                            label="Treść artykułu / wytłumaczenie tematu"
                            value={form.data.content}
                            onChange={(e) => form.setData('content', e.target.value)}
                            placeholder={"## Wstęp\nWyjaśnij definicję prostymi słowami...\n\n## Przykład krok po kroku\nRozwiąż jeden konkretny przykład..."}
                            className="min-h-[260px]"
                            error={form.errors.content}
                            required
                        />

                        <div>
                            <label className="block text-xs font-semibold text-[#0F172A] mb-1.5">Tagi tematyczne</label>
                            <div className="flex gap-2">
                                <input
                                    type="text"
                                    value={tagInput}
                                    onChange={(e) => setTagInput(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                            e.preventDefault();
                                            addTag();
                                        }
                                    }}
                                    placeholder="np. matura, delta, algorytmy"
                                    className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:outline-none focus:border-[#2563EB]"
                                />
                                <Button type="button" variant="outline" size="sm" onClick={addTag} icon={<Plus className="h-4 w-4" />}>
                                    Dodaj
                                </Button>
                            </div>
                            {form.data.tags.length > 0 && (
                                <div className="flex flex-wrap gap-1.5 mt-2">
                                    {form.data.tags.map((tag) => (
                                        <span key={tag} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-xs font-semibold">
                                            #{tag}
                                            <button type="button" onClick={() => form.setData('tags', form.data.tags.filter((x) => x !== tag))}>
                                                <X className="h-3 w-3 text-slate-500" />
                                            </button>
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-[#0F172A] mb-1.5">Okładka artykułu (opcjonalnie, do 4 MB)</label>
                            <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-slate-300 bg-slate-50 text-xs font-semibold text-[#64748B] cursor-pointer hover:border-[#2563EB]">
                                <ImagePlus className="h-4 w-4 text-[#2563EB]" />
                                {form.data.cover_image ? form.data.cover_image.name : 'Wybierz obrazek okładki'}
                                <input
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    className="hidden"
                                    onChange={(e) => form.setData('cover_image', e.target.files?.[0] ?? null)}
                                />
                            </label>
                        </div>

                        <div className="flex justify-end gap-3 pt-2">
                            <Link href={route('blog.index')}>
                                <Button type="button" variant="ghost">Anuluj</Button>
                            </Link>
                            <Button type="submit" loading={form.processing} icon={<Send className="h-4 w-4" />}>
                                Opublikuj poradnik
                            </Button>
                        </div>
                    </form>
                </Card>
            </div>
        </PublicLayout>
    );
}
