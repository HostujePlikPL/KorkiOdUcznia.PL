import { Head, Link } from '@inertiajs/react';
import { Heart } from 'lucide-react';
import { AppLayout } from '@/Layouts/AppLayout';
import { TutorCardItem } from '@/types';
import { Button } from '@/Components/ui/Button';
import { EmptyState } from '@/Components/ui/EmptyState';
import { TutorCard } from '@/Components/ui/TutorCard';

export default function StudentFavorites({ tutors }: { tutors: TutorCardItem[] }) {
    return (
        <AppLayout mode="student" title="Ulubieni korepetytorzy">
            <Head title="Ulubieni korepetytorzy" />

            {tutors.length === 0 ? (
                <EmptyState
                    icon={<Heart className="h-6 w-6" />}
                    title="Lista ulubionych jest pusta"
                    description="Kliknij ikonę serca przy wybranym korepetytorze w marketplace, aby łatwo do niego wrócić."
                    action={
                        <Link href={route('tutors.index')}>
                            <Button>Przeglądaj korepetytorów</Button>
                        </Link>
                    }
                />
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {tutors.map((t) => (
                        <TutorCard key={t.id} tutor={t} />
                    ))}
                </div>
            )}
        </AppLayout>
    );
}
