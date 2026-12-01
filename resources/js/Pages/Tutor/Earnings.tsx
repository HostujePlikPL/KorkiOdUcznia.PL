import { Head } from '@inertiajs/react';
import { Gift, Info, Wallet } from 'lucide-react';
import { AppLayout } from '@/Layouts/AppLayout';
import { PayoutAccountCard, PayoutAccountProps } from '@/Components/tutor/PayoutAccountCard';
import { Badge } from '@/Components/ui/Badge';
import { Card, CardHeader } from '@/Components/ui/Card';
import { EmptyState } from '@/Components/ui/EmptyState';

interface EarningLesson {
    id: number;
    booking_code: string;
    student_name: string;
    subject_name: string;
    duration_minutes: number;
    gross_amount: number;
    net_amount: number;
    payment_status: 'unpaid' | 'paid';
    tip_amount: number;
    completed_at: string;
}

interface TipRow {
    id: number;
    payment_code: string;
    payer_name: string;
    subject_name: string;
    amount_pln: number;
    note: string | null;
    paid_at: string | null;
}

export default function TutorEarnings({
    summary,
    lessons,
    tips,
    payoutAccount,
}: {
    summary: {
        gross_total: number;
        commission_percent: number;
        commission_total: number;
        net_total: number;
        paid_total: number;
        tips_total: number;
        completed_lessons: number;
    };
    lessons: EarningLesson[];
    tips: TipRow[];
    payoutAccount: PayoutAccountProps;
}) {
    return (
        <AppLayout mode="tutor" title="Podgląd zarobków i napiwków">
            <Head title="Zarobki i napiwki" />

            <div className="mb-6">
                <PayoutAccountCard payoutAccount={payoutAccount} />
            </div>

            <div className="mb-6 p-4 rounded-2xl bg-blue-50 border border-blue-200 flex items-start gap-3 text-xs text-blue-900">
                <Info className="h-4 w-4 text-[#2563EB] shrink-0 mt-0.5" />
                <p>
                    <strong>Przejrzyste rozliczenia:</strong> 100% każdego napiwku od uczniów trafia bezpośrednio do Ciebie bez żadnej prowizji platformy.
                </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <Card padding="sm">
                    <p className="text-xs text-[#64748B]">Wartość brutto ({summary.completed_lessons} lekcji)</p>
                    <p className="text-2xl font-extrabold text-[#0F172A] mt-1">{summary.gross_total.toFixed(2)} zł</p>
                </Card>
                <Card padding="sm">
                    <p className="text-xs text-[#64748B]">Szacowane netto ({100 - summary.commission_percent}%)</p>
                    <p className="text-2xl font-extrabold text-[#2563EB] mt-1">{summary.net_total.toFixed(2)} zł</p>
                </Card>
                <Card padding="sm">
                    <p className="text-xs text-[#64748B]">Opłacone przez uczniów (netto)</p>
                    <p className="text-2xl font-extrabold text-[#10B981] mt-1">{summary.paid_total.toFixed(2)} zł</p>
                </Card>
                <Card padding="sm">
                    <p className="text-xs text-[#64748B] flex items-center gap-1">
                        <Gift className="h-3.5 w-3.5 text-[#7C3AED]" /> Otrzymane napiwki (0% prowizji)
                    </p>
                    <p className="text-2xl font-extrabold text-[#7C3AED] mt-1">{summary.tips_total.toFixed(2)} zł</p>
                </Card>
            </div>

            <div className="space-y-6">
                <Card>
                    <CardHeader title="Historia zakończonych lekcji" />
                    {lessons.length === 0 ? (
                        <EmptyState
                            icon={<Wallet className="h-6 w-6" />}
                            title="Brak zakończonych lekcji"
                            description="Gdy oznaczysz lekcje jako zakończone, pojawią się tutaj wyliczenia wartości."
                        />
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                                <thead>
                                    <tr className="border-b border-slate-200 text-[#64748B]">
                                        <th className="py-2.5 pr-4 font-semibold">Kod</th>
                                        <th className="py-2.5 pr-4 font-semibold">Uczeń</th>
                                        <th className="py-2.5 pr-4 font-semibold">Przedmiot</th>
                                        <th className="py-2.5 pr-4 font-semibold">Płatność</th>
                                        <th className="py-2.5 pr-4 font-semibold text-right">Napiwek</th>
                                        <th className="py-2.5 font-semibold text-right">Netto</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {lessons.map((l) => (
                                        <tr key={l.id}>
                                            <td className="py-3 pr-4 font-mono text-[#64748B]">{l.booking_code}</td>
                                            <td className="py-3 pr-4 font-semibold text-[#0F172A]">{l.student_name}</td>
                                            <td className="py-3 pr-4 text-[#64748B]">{l.subject_name} ({l.duration_minutes} min)</td>
                                            <td className="py-3 pr-4">
                                                <Badge variant={l.payment_status === 'paid' ? 'success' : 'warning'}>
                                                    {l.payment_status === 'paid' ? 'Opłacona' : 'Oczekuje'}
                                                </Badge>
                                            </td>
                                            <td className="py-3 pr-4 text-right font-semibold text-[#7C3AED]">
                                                {l.tip_amount > 0 ? `+${l.tip_amount.toFixed(2)} zł` : '—'}
                                            </td>
                                            <td className="py-3 text-right font-bold text-[#10B981]">{l.net_amount.toFixed(2)} zł</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </Card>

                <Card>
                    <CardHeader title="Otrzymane napiwki od uczniów" />
                    {tips.length === 0 ? (
                        <p className="text-xs text-[#64748B]">Nie otrzymałeś jeszcze żadnych napiwków.</p>
                    ) : (
                        <div className="space-y-3">
                            {tips.map((tip) => (
                                <div key={tip.id} className="p-3.5 rounded-xl border border-violet-100 bg-violet-50/40 flex flex-wrap items-center justify-between gap-3">
                                    <div>
                                        <p className="text-xs font-bold text-[#0F172A]">
                                            {tip.payer_name} • <span className="text-[#64748B] font-normal">{tip.subject_name}</span>
                                        </p>
                                        {tip.note && <p className="text-xs text-[#64748B] mt-0.5 italic">„{tip.note}”</p>}
                                        <span className="text-[11px] text-slate-400">{tip.paid_at}</span>
                                    </div>
                                    <span className="text-base font-extrabold text-[#7C3AED]">+{tip.amount_pln.toFixed(2)} zł</span>
                                </div>
                            ))}
                        </div>
                    )}
                </Card>
            </div>
        </AppLayout>
    );
}
