import { Head, router } from '@inertiajs/react';
import { MessageSquare, Users } from 'lucide-react';
import { AppLayout } from '@/Layouts/AppLayout';
import { Avatar } from '@/Components/ui/Avatar';
import { Badge } from '@/Components/ui/Badge';
import { Button } from '@/Components/ui/Button';
import { Card } from '@/Components/ui/Card';
import { EmptyState } from '@/Components/ui/EmptyState';

interface StudentSummary {
    id: number;
    name: string;
    avatar_url: string | null;
    city: string | null;
    grade_level: string | null;
    lessons_count: number;
    completed_count: number;
    subjects: string[];
    last_lesson_at: string | null;
}

export default function TutorStudents({ students }: { students: StudentSummary[] }) {
    return (
        <AppLayout mode="tutor" title="Moi uczniowie">
            <Head title="Moi uczniowie" />

            {students.length === 0 ? (
                <EmptyState
                    icon={<Users className="h-6 w-6" />}
                    title="Brak uczniów w bazie"
                    description="Gdy uczniowie zarezerwują u Ciebie lekcje, zobaczysz tutaj ich listę i postępy."
                />
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {students.map((st) => (
                        <Card key={st.id} className="flex flex-col justify-between">
                            <div>
                                <div className="flex items-center gap-3">
                                    <Avatar name={st.name} src={st.avatar_url} size="md" />
                                    <div>
                                        <h3 className="text-sm font-bold text-[#0F172A]">{st.name}</h3>
                                        <p className="text-xs text-[#64748B]">
                                            {st.grade_level || 'Uczeń'} {st.city ? `• ${st.city}` : ''}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex flex-wrap gap-1.5 mt-3">
                                    {st.subjects.map((sub) => (
                                        <Badge key={sub} variant="primary">{sub}</Badge>
                                    ))}
                                </div>
                                <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-[#64748B] space-y-1">
                                    <p>Wszystkich lekcji: <strong className="text-[#0F172A]">{st.lessons_count}</strong> (ukończonych: {st.completed_count})</p>
                                    <p>Ostatnia lekcja: {st.last_lesson_at || '—'}</p>
                                </div>
                            </div>
                            <Button
                                className="w-full mt-4"
                                variant="outline"
                                size="sm"
                                icon={<MessageSquare className="h-4 w-4" />}
                                onClick={() => router.post(route('messages.start'), { recipient_id: st.id })}
                            >
                                Napisz wiadomość
                            </Button>
                        </Card>
                    ))}
                </div>
            )}
        </AppLayout>
    );
}
