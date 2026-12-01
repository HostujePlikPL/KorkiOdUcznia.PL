import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, Send } from 'lucide-react';
import { FormEvent } from 'react';
import { PublicLayout } from '@/Layouts/PublicLayout';
import { SubjectItem } from '@/types';
import { Button } from '@/Components/ui/Button';
import { Card } from '@/Components/ui/Card';
import { Input, Select, Textarea } from '@/Components/ui/Input';

export default function ForumCreate({
    subjects,
    categories,
}: {
    subjects: SubjectItem[];
    categories: Record<string, string>;
}) {
    const form = useForm({
        category: 'dyskusja',
        subject_id: '',
        title: '',
        body: '',
    });

    function submit(e: FormEvent) {
        e.preventDefault();
        form.post(route('forum.store'));
    }

    return (
        <PublicLayout>
            <Head title="Nowy wątek na forum" />

            <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
                <Link href={route('forum.index')} className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64748B] hover:text-[#0F172A] mb-6">
                    <ArrowLeft className="h-4 w-4" /> Wróć do forum
                </Link>

                <Card padding="lg">
                    <h1 className="text-2xl font-extrabold text-[#0F172A]">Załóż nowy wątek na forum (+10 pkt)</h1>
                    <p className="text-sm text-[#64748B] mt-1 mb-6">
                        Podziel się wskazówkami, zapytaj o metody nauki lub podyskutuj o nadchodzących egzaminach.
                    </p>

                    <form onSubmit={submit} className="space-y-5">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <Select
                                label="Dział forum"
                                value={form.data.category}
                                onChange={(e) => form.setData('category', e.target.value)}
                            >
                                {Object.entries(categories).map(([slug, label]) => (
                                    <option key={slug} value={slug}>{label}</option>
                                ))}
                            </Select>

                            <Select
                                label="Powiązany przedmiot (opcjonalnie)"
                                value={form.data.subject_id}
                                onChange={(e) => form.setData('subject_id', e.target.value)}
                            >
                                <option value="">Temat ogólny</option>
                                {subjects.map((s) => (
                                    <option key={s.id} value={s.id}>{s.name}</option>
                                ))}
                            </Select>
                        </div>

                        <Input
                            label="Tytuł wątku"
                            value={form.data.title}
                            onChange={(e) => form.setData('title', e.target.value)}
                            placeholder="np. Jak skutecznie powtarzać wzory z fizyki przed maturą?"
                            error={form.errors.title}
                            required
                        />

                        <Textarea
                            label="Treść wypowiedzi"
                            value={form.data.body}
                            onChange={(e) => form.setData('body', e.target.value)}
                            placeholder="Rozwiń swój temat lub podziel się swoimi sposobami na naukę..."
                            className="min-h-[180px]"
                            error={form.errors.body}
                            required
                        />

                        <div className="flex justify-end gap-3">
                            <Link href={route('forum.index')}>
                                <Button type="button" variant="ghost">Anuluj</Button>
                            </Link>
                            <Button type="submit" loading={form.processing} icon={<Send className="h-4 w-4" />}>
                                Opublikuj wątek
                            </Button>
                        </div>
                    </form>
                </Card>
            </div>
        </PublicLayout>
    );
}
