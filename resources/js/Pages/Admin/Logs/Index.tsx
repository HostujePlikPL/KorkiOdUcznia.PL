import { Head, router } from '@inertiajs/react';
import { Search } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { PaginatedData } from '@/types';
import { Badge } from '@/Components/ui/Badge';
import { Button } from '@/Components/ui/Button';
import { Card } from '@/Components/ui/Card';
import { Input } from '@/Components/ui/Input';
import { Pagination } from '@/Components/ui/Pagination';

interface LogRow {
    id: number;
    actor_name: string;
    actor_email: string;
    action: string;
    description: string;
    ip_address: string | null;
    created_at: string;
}

export default function AdminLogsIndex({
    logs,
    actionFilter,
}: {
    logs: PaginatedData<LogRow>;
    actionFilter: string;
}) {
    const [action, setAction] = useState(actionFilter);

    function filter(e: FormEvent) {
        e.preventDefault();
        router.get(route('admin.logs.index'), action ? { action } : {}, { preserveState: true });
    }

    return (
        <AdminLayout title="Dziennik aktywności administratorów">
            <Head title="Dziennik aktywności — Admin" />

            <Card className="mb-6" padding="sm">
                <form onSubmit={filter} className="flex flex-wrap gap-3 items-end">
                    <div className="flex-1 min-w-[220px]">
                        <Input
                            label="Filtruj po akcji"
                            value={action}
                            onChange={(e) => setAction(e.target.value)}
                            placeholder="np. admin.login, user.banned, settings.updated..."
                        />
                    </div>
                    <Button type="submit" icon={<Search className="h-4 w-4" />}>Filtruj</Button>
                </form>
            </Card>

            <Card padding="none">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 border-b border-slate-200 text-[#64748B]">
                            <tr>
                                <th className="py-3 px-4 font-semibold">Kiedy</th>
                                <th className="py-3 px-4 font-semibold">Kto</th>
                                <th className="py-3 px-4 font-semibold">Akcja</th>
                                <th className="py-3 px-4 font-semibold">Opis operacji</th>
                                <th className="py-3 px-4 font-semibold">IP</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {logs.data.map((l) => (
                                <tr key={l.id}>
                                    <td className="py-3 px-4 text-[#64748B] whitespace-nowrap">{l.created_at}</td>
                                    <td className="py-3 px-4">
                                        <p className="font-bold text-[#0F172A]">{l.actor_name}</p>
                                        <p className="text-[#64748B]">{l.actor_email}</p>
                                    </td>
                                    <td className="py-3 px-4"><Badge variant="neutral">{l.action}</Badge></td>
                                    <td className="py-3 px-4 text-[#0F172A]">{l.description}</td>
                                    <td className="py-3 px-4 font-mono text-[#64748B]">{l.ip_address || '—'}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </Card>
            <Pagination links={logs.links} />
        </AdminLayout>
    );
}
