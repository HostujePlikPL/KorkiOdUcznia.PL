import { router, useForm } from '@inertiajs/react';
import { Building2, CheckCircle2, ExternalLink, Landmark, ShieldCheck, Unlink } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { Badge } from '@/Components/ui/Badge';
import { Button } from '@/Components/ui/Button';
import { Card, CardHeader } from '@/Components/ui/Card';
import { Input } from '@/Components/ui/Input';

export interface PayoutAccountProps {
    stripe_configured: boolean;
    is_connected: boolean;
    details_submitted: boolean;
    payouts_enabled: boolean;
    bank_last4: string | null;
    bank_name: string | null;
    connected_at: string | null;
}

export function PayoutAccountCard({ payoutAccount }: { payoutAccount: PayoutAccountProps }) {
    const [showForm, setShowForm] = useState(false);

    const form = useForm({
        iban: '',
        bank_name: '',
    });

    function handleStripeOnboarding() {
        router.post(route('tutor.payouts.connect'));
    }

    function submitLocalIban(e: FormEvent) {
        e.preventDefault();
        form.post(route('tutor.payouts.connect'), {
            preserveScroll: true,
            onSuccess: () => {
                setShowForm(false);
                form.reset();
            },
        });
    }

    return (
        <Card className="border-emerald-200/80 dark:border-emerald-500/25">
            <CardHeader
                title="Konto bankowe do wypłat"
                description="Podepnij swój rachunek bankowy jako osoba prywatna — bez zakładania firmy. Środki za opłacone lekcje i napiwki trafiają prosto na konto."
                action={
                    payoutAccount.payouts_enabled ? (
                        <Badge variant="success">
                            <CheckCircle2 className="h-3 w-3" /> Aktywne
                        </Badge>
                    ) : payoutAccount.is_connected ? (
                        <Badge variant="warning">Wymaga dokończenia</Badge>
                    ) : (
                        <Badge variant="neutral">Niepodpięte</Badge>
                    )
                }
            />

            {payoutAccount.is_connected && payoutAccount.payouts_enabled ? (
                <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-emerald-50/60 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30">
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="h-10 w-10 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 flex items-center justify-center shrink-0">
                            <Landmark className="h-5 w-5" />
                        </div>
                        <div className="min-w-0">
                            <p className="text-sm font-bold text-[#0F172A] dark:text-slate-100 truncate">
                                {payoutAccount.bank_name || 'Konto bankowe (IBAN)'} •••• {payoutAccount.bank_last4 || '****'}
                            </p>
                            <p className="text-xs text-[#64748B] dark:text-slate-400">
                                Wypłaty włączone{payoutAccount.connected_at ? ` • podpięto ${payoutAccount.connected_at}` : ''}
                            </p>
                        </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        {payoutAccount.stripe_configured && (
                            <Button
                                size="sm"
                                variant="outline"
                                onClick={() => router.post(route('tutor.payouts.dashboard'))}
                                icon={<ExternalLink className="h-3.5 w-3.5" />}
                            >
                                Panel wypłat
                            </Button>
                        )}
                        <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => router.post(route('tutor.payouts.disconnect'), {}, { preserveScroll: true })}
                            icon={<Unlink className="h-3.5 w-3.5" />}
                        >
                            Odłącz
                        </Button>
                    </div>
                </div>
            ) : (
                <div className="space-y-4">
                    <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 flex items-start gap-3 text-xs text-[#64748B] dark:text-slate-300">
                        <ShieldCheck className="h-4 w-4 text-[#2563EB] shrink-0 mt-0.5" />
                        <p>
                            Wypłaty obsługujemy dla osób prywatnych (bez JDG). Jeśli masz mniej niż 18 lat, możesz podpiąć rachunek bankowy rodzica lub opiekuna prawnego.
                        </p>
                    </div>

                    {payoutAccount.stripe_configured ? (
                        <Button
                            variant="primary"
                            onClick={handleStripeOnboarding}
                            icon={<Building2 className="h-4 w-4" />}
                        >
                            {payoutAccount.is_connected ? 'Dokończ podpinanie konta w Stripe' : 'Podepnij konto bankowe (IBAN)'}
                        </Button>
                    ) : !showForm ? (
                        <Button
                            variant="primary"
                            onClick={() => setShowForm(true)}
                            icon={<Building2 className="h-4 w-4" />}
                        >
                            Podepnij konto bankowe (IBAN)
                        </Button>
                    ) : (
                        <form onSubmit={submitLocalIban} className="space-y-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <Input
                                    label="Numer konta (IBAN)"
                                    placeholder="PL61 1090 1014 0000 0712 1981 2874"
                                    value={form.data.iban}
                                    onChange={(e) => form.setData('iban', e.target.value)}
                                    error={form.errors.iban}
                                    required
                                />
                                <Input
                                    label="Nazwa banku (opcjonalnie)"
                                    placeholder="np. mBank, ING, PKO BP"
                                    value={form.data.bank_name}
                                    onChange={(e) => form.setData('bank_name', e.target.value)}
                                    error={form.errors.bank_name}
                                />
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                                <Button type="submit" size="sm" loading={form.processing} icon={<CheckCircle2 className="h-3.5 w-3.5" />}>
                                    Zapisz konto do wypłat
                                </Button>
                                <Button type="button" size="sm" variant="ghost" onClick={() => setShowForm(false)}>
                                    Anuluj
                                </Button>
                            </div>
                        </form>
                    )}
                </div>
            )}
        </Card>
    );
}
