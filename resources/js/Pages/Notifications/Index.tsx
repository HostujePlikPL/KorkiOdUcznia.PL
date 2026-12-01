import { Head, Link, router } from '@inertiajs/react';
import { Bell, Check, CheckCheck } from 'lucide-react';
import { AppLayout } from '@/Layouts/AppLayout';
import { PaginatedData } from '@/types';
import { Button } from '@/Components/ui/Button';
import { Card } from '@/Components/ui/Card';
import { EmptyState } from '@/Components/ui/EmptyState';
import { Pagination } from '@/Components/ui/Pagination';

interface NotificationRow {
    id: number;
    type: string;
    title: string;
    body: string;
    action_url: string | null;
    is_read: boolean;
    created_at: string;
}

export default function NotificationsIndex({ notifications }: { notifications: PaginatedData<NotificationRow> }) {
    return (
        <AppLayout title="Powiadomienia">
            <Head title="Powiadomienia" />

            <div className="flex items-center justify-between mb-6">
                <p className="text-sm text-[#64748B]">Wszystkie powiadomienia dotyczące rezerwacji, wiadomości i społeczności.</p>
                <Button
                    size="sm"
                    variant="outline"
                    icon={<CheckCheck className="h-4 w-4" />}
                    onClick={() => router.post(route('notifications.read-all'), {}, { preserveScroll: true })}
                >
                    Oznacz wszystkie jako przeczytane
                </Button>
            </div>

            {notifications.data.length === 0 ? (
                <EmptyState
                    icon={<Bell className="h-6 w-6" />}
                    title="Brak powiadomień"
                    description="Tutaj pojawią się informacje o nowych rezerwacjach, opiniach i odpowiedziach na Twoje pytania."
                />
            ) : (
                <div className="space-y-3">
                    {notifications.data.map((n) => (
                        <Card
                            key={n.id}
                            padding="sm"
                            className={!n.is_read ? 'border-[#2563EB]/40 bg-blue-50/30' : ''}
                        >
                            <div className="flex items-start justify-between gap-4">
                                <div>
                                    <div className="flex items-center gap-2">
                                        {!n.is_read && <span className="h-2 w-2 rounded-full bg-[#2563EB]" />}
                                        <p className="text-sm font-bold text-[#0F172A]">{n.title}</p>
                                    </div>
                                    <p className="text-xs text-[#64748B] mt-1">{n.body}</p>
                                    <div className="flex items-center gap-3 mt-2 text-[11px] text-slate-400">
                                        <span>{n.created_at}</span>
                                        {n.action_url && (
                                            <Link href={n.action_url} className="font-semibold text-[#2563EB] hover:underline">
                                                Przejdź →
                                            </Link>
                                        )}
                                    </div>
                                </div>
                                {!n.is_read && (
                                    <Button
                                        size="sm"
                                        variant="ghost"
                                        icon={<Check className="h-3.5 w-3.5" />}
                                        onClick={() => router.post(route('notifications.read', n.id), {}, { preserveScroll: true })}
                                    >
                                        Przeczytane
                                    </Button>
                                )}
                            </div>
                        </Card>
                    ))}
                    <Pagination links={notifications.links} />
                </div>
            )}
        </AppLayout>
    );
}
