import { Head, Link } from '@inertiajs/react';
import { HelpCircle, Plus } from 'lucide-react';
import { AppLayout } from '@/Layouts/AppLayout';
import { PaginatedData } from '@/types';
import { Badge } from '@/Components/ui/Badge';
import { Button } from '@/Components/ui/Button';
import { Card } from '@/Components/ui/Card';
import { EmptyState } from '@/Components/ui/EmptyState';
import { Pagination } from '@/Components/ui/Pagination';

interface QuestionRow {
    id: number;
    title: string;
    slug: string;
    status: string;
    subject_name: string;
    answers_count: number;
    views_count: number;
    created_at: string;
}

export default function StudentQuestions({ questions }: { questions: PaginatedData<QuestionRow> }) {
    return (
        <AppLayout mode="student" title="Moje pytania">
            <Head title="Moje pytania" />

            <div className="flex items-center justify-between mb-6">
                <p className="text-sm text-[#64748B]">Lista zadań i pytań opublikowanych przez Ciebie w społeczności.</p>
                <Link href={route('community.create')}>
                    <Button size="sm" icon={<Plus className="h-4 w-4" />}>Nowe pytanie</Button>
                </Link>
            </div>

            {questions.data.length === 0 ? (
                <EmptyState
                    icon={<HelpCircle className="h-6 w-6" />}
                    title="Nie zadałeś jeszcze żadnego pytania"
                    description="Utknąłeś na zadaniu z matematyki lub fizyki? Dodaj zdjęcie lub opis i otrzymaj pomoc od rówieśników."
                    action={
                        <Link href={route('community.create')}>
                            <Button>Zadaj pierwsze pytanie</Button>
                        </Link>
                    }
                />
            ) : (
                <div className="space-y-3">
                    {questions.data.map((q) => (
                        <Card key={q.id} padding="sm" hoverable>
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div>
                                    <div className="flex items-center gap-2 mb-1">
                                        <Badge variant="primary">{q.subject_name}</Badge>
                                        <Badge variant={q.status === 'solved' ? 'success' : 'neutral'}>
                                            {q.status === 'solved' ? 'Rozwiązane' : 'Otwarte'}
                                        </Badge>
                                    </div>
                                    <Link href={route('community.show', q.slug)} className="text-sm font-bold text-[#0F172A] hover:text-[#2563EB]">
                                        {q.title}
                                    </Link>
                                    <p className="text-xs text-[#64748B] mt-1">
                                        {q.answers_count} odpowiedzi • {q.views_count} wyświetleń • {q.created_at}
                                    </p>
                                </div>
                                <Link href={route('community.show', q.slug)}>
                                    <Button size="sm" variant="outline">Otwórz wątek</Button>
                                </Link>
                            </div>
                        </Card>
                    ))}
                    <Pagination links={questions.links} />
                </div>
            )}
        </AppLayout>
    );
}
