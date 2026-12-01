import { Head, router, useForm } from '@inertiajs/react';
import { Megaphone, MousePointerClick, Plus, Power, Trash2 } from 'lucide-react';
import { FormEvent } from 'react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { Badge } from '@/Components/ui/Badge';
import { Button } from '@/Components/ui/Button';
import { Card, CardHeader } from '@/Components/ui/Card';
import { Input, Select, Textarea } from '@/Components/ui/Input';

interface AdAdminRow {
    id: number;
    title: string;
    slot_key: string;
    ad_type: 'internal_promo' | 'custom_html';
    badge_text: string;
    description: string;
    cta_text: string;
    target_url: string;
    image_url: string | null;
    custom_html: string;
    accent_color: string;
    impressions_count: number;
    clicks_count: number;
    ctr: number;
    sort_order: number;
    is_active: boolean;
}

const slotLabels: Record<string, string> = {
    home_banner: 'Strona główna (baner)',
    marketplace_sidebar: 'Marketplace korepetytorów',
    community_feed: 'Społeczność Q&A',
    student_dashboard: 'Panel Ucznia',
};

export default function AdminAdsIndex({ ads }: { ads: AdAdminRow[] }) {
    const form = useForm<{
        title: string;
        slot_key: string;
        ad_type: 'internal_promo' | 'custom_html';
        badge_text: string;
        description: string;
        cta_text: string;
        target_url: string;
        custom_html: string;
        accent_color: string;
        sort_order: number;
        image: File | null;
    }>({
        title: '',
        slot_key: 'home_banner',
        ad_type: 'internal_promo',
        badge_text: 'Reklama',
        description: '',
        cta_text: 'Sprawdź ofertę',
        target_url: '/tutors',
        custom_html: '',
        accent_color: '#2563EB',
        sort_order: 1,
        image: null,
    });

    function submit(e: FormEvent) {
        e.preventDefault();
        form.post(route('admin.ads.store'), {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => form.reset('title', 'description', 'custom_html', 'image'),
        });
    }

    return (
        <AdminLayout title="Reklamy i banery">
            <Head title="Reklamy — Admin" />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <Card>
                    <CardHeader
                        title="Podepnij nową reklamę"
                        description="Dodaj własny baner promocyjny lub kod HTML/AdSense dla wybranego slotu."
                    />

                    <form onSubmit={submit} className="space-y-4">
                        <Input
                            label="Tytuł kampanii / banera"
                            value={form.data.title}
                            onChange={(e) => form.setData('title', e.target.value)}
                            placeholder="np. Kurs maturalny z fizyki"
                            error={form.errors.title}
                            required
                        />

                        <div className="grid grid-cols-2 gap-3">
                            <Select
                                label="Miejsce (slot)"
                                value={form.data.slot_key}
                                onChange={(e) => form.setData('slot_key', e.target.value)}
                            >
                                <option value="home_banner">Strona główna</option>
                                <option value="marketplace_sidebar">Marketplace</option>
                                <option value="community_feed">Społeczność Q&amp;A</option>
                                <option value="student_dashboard">Panel Ucznia</option>
                            </Select>

                            <Select
                                label="Typ reklamy"
                                value={form.data.ad_type}
                                onChange={(e) => form.setData('ad_type', e.target.value as 'internal_promo' | 'custom_html')}
                            >
                                <option value="internal_promo">Baner natywny</option>
                                <option value="custom_html">Kod HTML / Sieć</option>
                            </Select>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <Input
                                label="Etykieta (badge)"
                                value={form.data.badge_text}
                                onChange={(e) => form.setData('badge_text', e.target.value)}
                                required
                            />
                            <Input
                                label="Kolor akcentu"
                                type="color"
                                value={form.data.accent_color}
                                onChange={(e) => form.setData('accent_color', e.target.value)}
                                className="h-[42px] p-1"
                            />
                        </div>

                        {form.data.ad_type === 'internal_promo' ? (
                            <>
                                <Textarea
                                    label="Opis reklamy"
                                    value={form.data.description}
                                    onChange={(e) => form.setData('description', e.target.value)}
                                    className="min-h-[72px]"
                                />
                                <div className="grid grid-cols-2 gap-3">
                                    <Input
                                        label="Tekst przycisku (CTA)"
                                        value={form.data.cta_text}
                                        onChange={(e) => form.setData('cta_text', e.target.value)}
                                    />
                                    <Input
                                        label="Link docelowy"
                                        value={form.data.target_url}
                                        onChange={(e) => form.setData('target_url', e.target.value)}
                                        placeholder="/tutors lub https://..."
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[#0F172A] mb-1">Grafika banera (opcjonalnie)</label>
                                    <input
                                        type="file"
                                        accept="image/png,image/jpeg,image/webp"
                                        onChange={(e) => form.setData('image', e.target.files?.[0] ?? null)}
                                        className="text-xs text-[#64748B]"
                                    />
                                </div>
                            </>
                        ) : (
                            <Textarea
                                label="Kod HTML / Embed sieci reklamowej"
                                value={form.data.custom_html}
                                onChange={(e) => form.setData('custom_html', e.target.value)}
                                placeholder="<div class='...'>Twój kod reklamy...</div>"
                                className="font-mono text-xs min-h-[120px]"
                                required
                            />
                        )}

                        <Input
                            label="Kolejność (sort_order)"
                            type="number"
                            value={form.data.sort_order}
                            onChange={(e) => form.setData('sort_order', Number(e.target.value))}
                        />

                        <Button type="submit" className="w-full" loading={form.processing} icon={<Plus className="h-4 w-4" />}>
                            Dodaj reklamę
                        </Button>
                    </form>
                </Card>

                <div className="lg:col-span-2 space-y-4">
                    {ads.map((ad) => (
                        <Card key={ad.id}>
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                <div className="space-y-1.5">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <Badge variant="primary">{slotLabels[ad.slot_key] ?? ad.slot_key}</Badge>
                                        <Badge variant={ad.is_active ? 'success' : 'neutral'}>
                                            {ad.is_active ? 'Aktywna' : 'Wstrzymana'}
                                        </Badge>
                                        <Badge variant="secondary">{ad.ad_type === 'custom_html' ? 'Kod HTML' : 'Baner natywny'}</Badge>
                                    </div>
                                    <h3 className="text-base font-bold text-[#0F172A] flex items-center gap-2">
                                        <Megaphone className="h-4 w-4" style={{ color: ad.accent_color }} />
                                        {ad.title}
                                    </h3>
                                    {ad.description && <p className="text-xs text-[#64748B]">{ad.description}</p>}
                                    <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-[#64748B]">
                                        <span>Wyświetlenia: <strong className="text-[#0F172A]">{ad.impressions_count}</strong></span>
                                        <span className="inline-flex items-center gap-1">
                                            <MousePointerClick className="h-3.5 w-3.5 text-[#2563EB]" />
                                            Kliknięcia: <strong className="text-[#0F172A]">{ad.clicks_count}</strong> (CTR {ad.ctr}%)
                                        </span>
                                        {ad.target_url && <span>Cel: <code className="text-[#0F172A]">{ad.target_url}</code></span>}
                                    </div>
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        icon={<Power className="h-3.5 w-3.5" />}
                                        onClick={() => router.post(route('admin.ads.toggle', ad.id), {}, { preserveScroll: true })}
                                    >
                                        {ad.is_active ? 'Wstrzymaj' : 'Aktywuj'}
                                    </Button>
                                    <Button
                                        size="sm"
                                        variant="danger"
                                        icon={<Trash2 className="h-3.5 w-3.5" />}
                                        onClick={() => router.delete(route('admin.ads.destroy', ad.id), { preserveScroll: true })}
                                    />
                                </div>
                            </div>
                        </Card>
                    ))}
                </div>
            </div>
        </AdminLayout>
    );
}
