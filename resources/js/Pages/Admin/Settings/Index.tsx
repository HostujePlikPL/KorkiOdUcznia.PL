import { Head, useForm } from '@inertiajs/react';
import { AlertTriangle, Save, Upload } from 'lucide-react';
import { FormEvent } from 'react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { Button } from '@/Components/ui/Button';
import { Card, CardHeader } from '@/Components/ui/Card';
import { Input, Textarea } from '@/Components/ui/Input';

interface PlatformSettingsData {
    platform_name: string;
    platform_tagline: string;
    platform_description: string;
    platform_commission_percent: string;
    min_lesson_price: string;
    max_lesson_price: string;
    terms_content: string;
    contact_email: string;
    contact_phone: string;
    maintenance_mode: boolean;
    maintenance_message: string;
    logo_url: string | null;
}

export default function AdminSettingsIndex({ settings }: { settings: PlatformSettingsData }) {
    const form = useForm<{
        platform_name: string;
        platform_tagline: string;
        platform_description: string;
        platform_commission_percent: string;
        min_lesson_price: string;
        max_lesson_price: string;
        terms_content: string;
        contact_email: string;
        contact_phone: string;
        maintenance_mode: boolean;
        maintenance_message: string;
        logo: File | null;
    }>({
        ...settings,
        logo: null,
    });

    function submit(e: FormEvent) {
        e.preventDefault();
        form.post(route('admin.settings.update'), {
            forceFormData: true,
            preserveScroll: true,
        });
    }

    return (
        <AdminLayout title="Ustawienia platformy">
            <Head title="Ustawienia — Admin" />

            <form onSubmit={submit} className="space-y-6 max-w-4xl">
                <Card>
                    <CardHeader title="Tożsamość i wygląd platformy" />
                    <div className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <Input
                                label="Nazwa platformy"
                                value={form.data.platform_name}
                                onChange={(e) => form.setData('platform_name', e.target.value)}
                                error={form.errors.platform_name}
                                required
                            />
                            <div>
                                <label className="block text-xs font-semibold text-[#0F172A] mb-1.5">Logo platformy (opcjonalnie)</label>
                                <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold cursor-pointer hover:bg-slate-50">
                                    <Upload className="h-4 w-4 text-[#2563EB]" />
                                    {form.data.logo ? form.data.logo.name : 'Wgraj nowe logo'}
                                    <input
                                        type="file"
                                        accept="image/png,image/jpeg,image/webp"
                                        className="hidden"
                                        onChange={(e) => form.setData('logo', e.target.files?.[0] ?? null)}
                                    />
                                </label>
                            </div>
                        </div>
                        <Input
                            label="Hasło przewodnie"
                            value={form.data.platform_tagline}
                            onChange={(e) => form.setData('platform_tagline', e.target.value)}
                            required
                        />
                        <Textarea
                            label="Opis platformy"
                            value={form.data.platform_description}
                            onChange={(e) => form.setData('platform_description', e.target.value)}
                        />
                    </div>
                </Card>

                <Card>
                    <CardHeader
                        title="Parametry cenowe i prowizja"
                        description="Ustawiona stawka prowizji jest uwzględniana w podsumowaniach rezerwacji i rozliczeń."
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <Input
                            label="Prowizja platformy (%)"
                            type="number"
                            step="0.5"
                            value={form.data.platform_commission_percent}
                            onChange={(e) => form.setData('platform_commission_percent', e.target.value)}
                            error={form.errors.platform_commission_percent}
                        />
                        <Input
                            label="Minimalna cena lekcji (PLN)"
                            type="number"
                            value={form.data.min_lesson_price}
                            onChange={(e) => form.setData('min_lesson_price', e.target.value)}
                            error={form.errors.min_lesson_price}
                        />
                        <Input
                            label="Maksymalna cena lekcji (PLN)"
                            type="number"
                            value={form.data.max_lesson_price}
                            onChange={(e) => form.setData('max_lesson_price', e.target.value)}
                            error={form.errors.max_lesson_price}
                        />
                    </div>
                </Card>

                <Card>
                    <CardHeader title="Kontakt i regulamin" />
                    <div className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <Input
                                label="E-mail kontaktowy"
                                type="email"
                                value={form.data.contact_email}
                                onChange={(e) => form.setData('contact_email', e.target.value)}
                            />
                            <Input
                                label="Telefon kontaktowy"
                                value={form.data.contact_phone}
                                onChange={(e) => form.setData('contact_phone', e.target.value)}
                            />
                        </div>
                        <Textarea
                            label="Regulamin platformy"
                            value={form.data.terms_content}
                            onChange={(e) => form.setData('terms_content', e.target.value)}
                            className="min-h-[140px]"
                        />
                    </div>
                </Card>

                <Card className="border-amber-200 bg-amber-50/40">
                    <CardHeader
                        title="Tryb konserwacji"
                        action={<AlertTriangle className="h-5 w-5 text-amber-600" />}
                    />
                    <div className="space-y-3">
                        <label className="flex items-center gap-2.5 text-sm font-semibold text-[#0F172A] cursor-pointer">
                            <input
                                type="checkbox"
                                checked={form.data.maintenance_mode}
                                onChange={(e) => form.setData('maintenance_mode', e.target.checked)}
                                className="rounded border-slate-300 text-amber-600"
                            />
                            Włącz tryb konserwacji (blokuje dostęp dla zwykłych użytkowników)
                        </label>
                        <Input
                            label="Komunikat dla użytkowników"
                            value={form.data.maintenance_message}
                            onChange={(e) => form.setData('maintenance_message', e.target.value)}
                        />
                    </div>
                </Card>

                <Button type="submit" size="lg" loading={form.processing} icon={<Save className="h-4 w-4" />}>
                    Zapisz ustawienia platformy
                </Button>
            </form>
        </AdminLayout>
    );
}
