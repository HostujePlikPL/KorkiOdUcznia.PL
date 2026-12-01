import { Head, router, useForm } from '@inertiajs/react';
import {
    Camera,
    CheckCircle2,
    Globe,
    History,
    ImagePlus,
    KeyRound,
    Languages,
    Monitor,
    Moon,
    Palette,
    PlayCircle,
    Plus,
    Save,
    Share2,
    ShieldAlert,
    SlidersHorizontal,
    Sun,
    User,
    X,
} from 'lucide-react';
import { ChangeEvent, FormEvent, useState } from 'react';
import { usePreferences } from '@/hooks/usePreferences';
import { AppLayout } from '@/Layouts/AppLayout';
import { Avatar } from '@/Components/ui/Avatar';
import { Badge } from '@/Components/ui/Badge';
import { Button } from '@/Components/ui/Button';
import { Card, CardHeader } from '@/Components/ui/Card';
import { Input, Select, Textarea } from '@/Components/ui/Input';

interface AccountData {
    id: number;
    name: string;
    email: string;
    avatar_url: string | null;
    cover_url: string | null;
    date_of_birth: string | null;
    is_minor: boolean;
    guardian_consent_status: 'not_required' | 'pending' | 'approved';
    guardian_email: string | null;
    guardian_consented_at: string | null;
    can_learn: boolean;
    can_teach: boolean;
    profile: {
        tagline: string;
        bio: string;
        school_type: string;
        grade_level: string;
        city: string;
        instagram_url: string;
        tiktok_url: string;
        youtube_url: string;
        discord_handle: string;
        website_url: string;
        interests: string[];
        accent_color: string;
        theme: 'light' | 'dark' | 'system';
        ui_scale: number;
        locale: 'pl' | 'en';
        reduced_motion: boolean;
        show_age_publicly: boolean;
        allow_direct_messages: boolean;
        profile_visibility: string;
    };
}

interface ActivityLogItem {
    id: number;
    action: string;
    description: string;
    ip_address: string | null;
    created_at: string;
}

const accentPalette = ['#2563EB', '#7C3AED', '#10B981', '#E11D48', '#D97706', '#0F172A'];

export default function Account({
    account,
    activityLogs,
}: {
    account: AccountData;
    activityLogs: ActivityLogItem[];
}) {
    const [interestInput, setInterestInput] = useState('');
    const { updatePreferences, t } = usePreferences();

    const displayForm = useForm({
        theme: account.profile.theme ?? 'light',
        ui_scale: account.profile.ui_scale ?? 108,
        locale: account.profile.locale ?? 'pl',
        reduced_motion: account.profile.reduced_motion ?? false,
    });

    function submitDisplayPreferences(e: FormEvent) {
        e.preventDefault();
        updatePreferences(displayForm.data, false);
        displayForm.put(route('account.preferences.update'), { preserveScroll: true });
    }

    const profileForm = useForm({
        name: account.name,
        tagline: account.profile.tagline,
        bio: account.profile.bio,
        school_type: account.profile.school_type,
        grade_level: account.profile.grade_level,
        city: account.profile.city,
        instagram_url: account.profile.instagram_url,
        tiktok_url: account.profile.tiktok_url,
        youtube_url: account.profile.youtube_url,
        discord_handle: account.profile.discord_handle,
        website_url: account.profile.website_url,
        interests: account.profile.interests,
        accent_color: account.profile.accent_color || '#2563EB',
        show_age_publicly: account.profile.show_age_publicly,
        allow_direct_messages: account.profile.allow_direct_messages,
        profile_visibility: account.profile.profile_visibility,
        can_learn: account.can_learn,
        can_teach: account.can_teach,
    });

    const passwordForm = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    const consentForm = useForm({
        guardian_email: account.guardian_email ?? '',
        guardian_confirmation: false,
    });

    function handleAvatarChange(e: ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
        if (!file) return;

        router.post(
            route('account.avatar'),
            { avatar: file },
            { forceFormData: true, preserveScroll: true }
        );
    }

    function handleCoverChange(e: ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
        if (!file) return;

        router.post(
            route('account.cover'),
            { cover: file },
            { forceFormData: true, preserveScroll: true }
        );
    }

    function addInterest() {
        const tag = interestInput.trim();
        if (!tag || profileForm.data.interests.includes(tag) || profileForm.data.interests.length >= 10) return;
        profileForm.setData('interests', [...profileForm.data.interests, tag]);
        setInterestInput('');
    }

    function removeInterest(tag: string) {
        profileForm.setData('interests', profileForm.data.interests.filter((t) => t !== tag));
    }

    function submitProfile(e: FormEvent) {
        e.preventDefault();
        profileForm.put(route('account.profile.update'), { preserveScroll: true });
    }

    function submitPassword(e: FormEvent) {
        e.preventDefault();
        passwordForm.put(route('account.password.update'), {
            preserveScroll: true,
            onSuccess: () => passwordForm.reset(),
        });
    }

    function submitConsent(e: FormEvent) {
        e.preventDefault();
        consentForm.post(route('account.guardian-consent'), { preserveScroll: true });
    }

    return (
        <AppLayout title={t('settings.title')}>
            <Head title={t('settings.title')} />

            {/* Mobilna szybka nawigacja po sekcjach ustawień */}
            <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-5 lg:hidden">
                {[
                    { href: '#wyglad', label: 'Motyw, skala & język' },
                    { href: '#profil', label: 'Zdjęcie & Profil' },
                    { href: '#bezpieczenstwo', label: 'Bezpieczeństwo' },
                    { href: '#historia', label: 'Historia' },
                ].map((pill) => (
                    <a
                        key={pill.href}
                        href={pill.href}
                        className="px-3.5 py-2 rounded-full border border-slate-200 bg-white text-xs font-semibold text-[#0F172A] shrink-0 whitespace-nowrap"
                    >
                        {pill.label}
                    </a>
                ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-6">
                    {/* Wygląd, skala interfejsu, motyw ciemny i język */}
                    <Card id="wyglad">
                        <CardHeader
                            title={t('settings.displayTitle')}
                            description={t('settings.displayDesc')}
                            action={<SlidersHorizontal className="h-5 w-5 text-[#2563EB]" />}
                        />

                        <form onSubmit={submitDisplayPreferences} className="space-y-5">
                            {/* Wybór motywu */}
                            <div>
                                <label className="block text-xs font-semibold text-[#0F172A] mb-2">
                                    {t('settings.themeLabel')}
                                </label>
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                    {[
                                        {
                                            id: 'light' as const,
                                            label: t('settings.themeLight'),
                                            desc: 'Jasne karty i wyraźny kontrast w dzień',
                                            icon: Sun,
                                            frameClass: 'bg-[#F8FAFC] border-slate-200',
                                            cardClass: 'bg-white border-slate-200',
                                            lineClass: 'bg-slate-200',
                                        },
                                        {
                                            id: 'dark' as const,
                                            label: t('settings.themeDark'),
                                            desc: 'Głęboki odcień komfortowy wieczorem',
                                            icon: Moon,
                                            frameClass: 'bg-[#090E1A] border-slate-700',
                                            cardClass: 'bg-[#111827] border-slate-700/80',
                                            lineClass: 'bg-slate-700',
                                        },
                                        {
                                            id: 'system' as const,
                                            label: t('settings.themeSystem'),
                                            desc: 'Dopasowuje się do systemu urządzenia',
                                            icon: Monitor,
                                            frameClass: 'bg-gradient-to-r from-[#F8FAFC] via-slate-300 to-[#090E1A] border-slate-400/50',
                                            cardClass: 'bg-white/80 dark:bg-slate-800/80 border-slate-400/40',
                                            lineClass: 'bg-slate-400/60',
                                        },
                                    ].map((opt) => {
                                        const Icon = opt.icon;
                                        const active = displayForm.data.theme === opt.id;
                                        return (
                                            <button
                                                key={opt.id}
                                                type="button"
                                                onClick={() => {
                                                    displayForm.setData('theme', opt.id);
                                                    updatePreferences({ theme: opt.id }, false);
                                                }}
                                                className={`p-3.5 rounded-2xl border text-left transition-all ${
                                                    active
                                                        ? 'border-[#2563EB] ring-2 ring-[#2563EB]/25 bg-blue-50/40 dark:bg-blue-950/30'
                                                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                                                }`}
                                            >
                                                <div className={`h-14 w-full rounded-xl border p-2 mb-3 flex flex-col justify-between ${opt.frameClass}`}>
                                                    <div className="flex items-center justify-between">
                                                        <span className="h-2 w-6 rounded-full bg-[#2563EB]" />
                                                        <span className="h-2 w-2 rounded-full bg-[#10B981]" />
                                                    </div>
                                                    <div className={`rounded-md border p-1.5 space-y-1 ${opt.cardClass}`}>
                                                        <div className={`h-1.5 w-3/4 rounded ${opt.lineClass}`} />
                                                        <div className={`h-1.5 w-1/2 rounded ${opt.lineClass}`} />
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F172A] dark:text-slate-100">
                                                    <Icon className="h-3.5 w-3.5 text-[#2563EB]" />
                                                    <span>{opt.label}</span>
                                                </div>
                                                <p className="text-[11px] text-[#64748B] dark:text-slate-400 mt-0.5 leading-snug">{opt.desc}</p>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Skala strony */}
                            <div>
                                <label className="block text-xs font-semibold text-[#0F172A] mb-2">
                                    {t('settings.scaleLabel')}
                                </label>
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                                    {[
                                        { value: 100, label: '100%', hint: 'Kompaktowa' },
                                        { value: 108, label: '108%', hint: 'Domyślna (powiększona)' },
                                        { value: 115, label: '115%', hint: 'Duża' },
                                        { value: 122, label: '122%', hint: 'Bardzo duża' },
                                    ].map((sc) => {
                                        const active = Number(displayForm.data.ui_scale) === sc.value;
                                        return (
                                            <button
                                                key={sc.value}
                                                type="button"
                                                onClick={() => {
                                                    displayForm.setData('ui_scale', sc.value);
                                                    updatePreferences({ ui_scale: sc.value }, false);
                                                }}
                                                className={`p-3 rounded-xl border text-center transition-all ${
                                                    active
                                                        ? 'border-[#7C3AED] bg-violet-50/60 dark:bg-violet-950/30 ring-2 ring-[#7C3AED]/25'
                                                        : 'border-slate-200 hover:border-slate-300'
                                                }`}
                                            >
                                                <p className="text-sm font-extrabold text-[#0F172A]">{sc.label}</p>
                                                <p className="text-[11px] text-[#64748B] mt-0.5">{sc.hint}</p>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Język strony */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                                <div>
                                    <label className="block text-xs font-semibold text-[#0F172A] mb-2 flex items-center gap-1.5">
                                        <Languages className="h-3.5 w-3.5 text-[#2563EB]" />
                                        {t('settings.localeLabel')}
                                    </label>
                                    <div className="grid grid-cols-2 gap-2">
                                        {[
                                            { code: 'pl' as const, flag: '🇵🇱', name: 'Polski' },
                                            { code: 'en' as const, flag: '🇬🇧', name: 'English' },
                                        ].map((lang) => {
                                            const active = displayForm.data.locale === lang.code;
                                            return (
                                                <button
                                                    key={lang.code}
                                                    type="button"
                                                    onClick={() => {
                                                        displayForm.setData('locale', lang.code);
                                                        updatePreferences({ locale: lang.code }, false);
                                                    }}
                                                    className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                                                        active
                                                            ? 'border-[#2563EB] bg-blue-50/70 dark:bg-blue-950/30 text-[#2563EB]'
                                                            : 'border-slate-200 text-[#0F172A] hover:border-slate-300'
                                                    }`}
                                                >
                                                    <span>{lang.flag}</span>
                                                    <span>{lang.name}</span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>

                                <div className="pt-1 sm:pt-6">
                                    <label className="flex items-start gap-2.5 text-xs font-medium text-[#0F172A] cursor-pointer p-3 rounded-xl border border-slate-200">
                                        <input
                                            type="checkbox"
                                            checked={displayForm.data.reduced_motion}
                                            onChange={(e) => {
                                                displayForm.setData('reduced_motion', e.target.checked);
                                                updatePreferences({ reduced_motion: e.target.checked }, false);
                                            }}
                                            className="mt-0.5 rounded border-slate-300 text-[#2563EB]"
                                        />
                                        <span>{t('settings.reducedMotion')}</span>
                                    </label>
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                                <span className="text-[11px] text-[#64748B]">
                                    Podgląd działa natychmiast — kliknij zapisz, aby utrwalić w bazie konta.
                                </span>
                                <Button type="submit" size="sm" variant="primary" loading={displayForm.processing} icon={<Save className="h-3.5 w-3.5" />}>
                                    {t('settings.saveDisplay')}
                                </Button>
                            </div>
                        </form>
                    </Card>

                    {/* Baner + Avatar + Personalizacja */}
                    <Card id="profil" padding="none" className="overflow-hidden border-slate-200/90 dark:border-slate-800">
                        {/* Okładka / Baner */}
                        <div
                            className="relative h-40 sm:h-48 flex items-end justify-end p-4 overflow-hidden"
                            style={{
                                background: account.cover_url
                                    ? undefined
                                    : `linear-gradient(135deg, ${profileForm.data.accent_color} 0%, #0F172A 100%)`,
                                backgroundImage: account.cover_url
                                    ? `linear-gradient(to top, rgba(15,23,42,0.55) 0%, rgba(15,23,42,0.12) 60%, transparent 100%), url(${account.cover_url})`
                                    : undefined,
                                backgroundSize: 'cover',
                                backgroundPosition: 'center',
                            }}
                        >
                            <label className="relative z-10 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-950/70 hover:bg-slate-950/85 backdrop-blur-md border border-white/20 text-xs font-semibold text-white shadow-sm cursor-pointer transition-colors">
                                <ImagePlus className="h-3.5 w-3.5 text-sky-300" />
                                Zmień zdjęcie w tle
                                <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleCoverChange} className="hidden" />
                            </label>
                        </div>

                        <div className="p-5 sm:p-6">
                            <div className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-6 border-b border-slate-200/80 dark:border-slate-800">
                                <div className="flex items-center gap-4 min-w-0">
                                    <Avatar
                                        name={account.name}
                                        src={account.avatar_url}
                                        size="xl"
                                        className="-mt-12 sm:-mt-14 shrink-0 ring-4 ring-white dark:ring-[#111827] rounded-full shadow-md"
                                    />
                                    <div className="min-w-0">
                                        <p className="text-lg font-extrabold text-[#0F172A] dark:text-white truncate">{account.name}</p>
                                        <p className="text-sm text-[#64748B] dark:text-slate-400 truncate">{account.email}</p>
                                    </div>
                                </div>

                                <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-xs font-semibold text-[#0F172A] dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors">
                                    <Camera className="h-3.5 w-3.5 text-[#2563EB] dark:text-sky-400" />
                                    Zmień zdjęcie profilowe
                                    <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleAvatarChange} className="hidden" />
                                </label>
                            </div>

                            <form onSubmit={submitProfile} className="space-y-5">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <Input
                                        label="Imię i nazwisko"
                                        value={profileForm.data.name}
                                        onChange={(e) => profileForm.setData('name', e.target.value)}
                                        error={profileForm.errors.name}
                                        required
                                    />
                                    <Input
                                        label="Krótkie motto / podpis profilu"
                                        value={profileForm.data.tagline}
                                        onChange={(e) => profileForm.setData('tagline', e.target.value)}
                                        placeholder="np. Pasjonat matmy i programowania 🚀"
                                        error={profileForm.errors.tagline}
                                    />
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                    <Input
                                        label="Miasto"
                                        value={profileForm.data.city}
                                        onChange={(e) => profileForm.setData('city', e.target.value)}
                                        placeholder="np. Warszawa"
                                        error={profileForm.errors.city}
                                    />
                                    <Select
                                        label="Szkoła / Uczelnia"
                                        value={profileForm.data.school_type}
                                        onChange={(e) => profileForm.setData('school_type', e.target.value)}
                                    >
                                        <option value="">Wybierz...</option>
                                        <option value="Szkoła podstawowa">Szkoła podstawowa</option>
                                        <option value="Liceum ogólnokształcące">Liceum ogólnokształcące</option>
                                        <option value="Technikum">Technikum</option>
                                        <option value="Uczelnia wyższa">Uczelnia wyższa</option>
                                    </Select>
                                    <Input
                                        label="Klasa / Rok nauki"
                                        value={profileForm.data.grade_level}
                                        onChange={(e) => profileForm.setData('grade_level', e.target.value)}
                                        placeholder="np. Klasa 3 LO"
                                    />
                                </div>

                                <Textarea
                                    label="Szczegółowy opis (O mnie)"
                                    value={profileForm.data.bio}
                                    onChange={(e) => profileForm.setData('bio', e.target.value)}
                                    placeholder="Opisz swoje zainteresowania, osiągnięcia, styl nauki lub czego uczysz..."
                                    error={profileForm.errors.bio}
                                />

                                {/* Kolor akcentu profilu */}
                                <div>
                                    <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-100 mb-2 flex items-center gap-1.5">
                                        <Palette className="h-3.5 w-3.5 text-[#64748B] dark:text-slate-400" /> Kolor przewodni Twojego profilu
                                    </label>
                                    <div className="flex flex-wrap items-center gap-3">
                                        {accentPalette.map((color) => {
                                            const active = profileForm.data.accent_color === color;
                                            return (
                                                <button
                                                    key={color}
                                                    type="button"
                                                    onClick={() => profileForm.setData('accent_color', color)}
                                                    aria-label={`Wybierz kolor ${color}`}
                                                    className={`h-8 w-8 rounded-full border-2 transition-transform ${
                                                        active
                                                            ? 'border-white dark:border-slate-900 ring-2 ring-[#0F172A] dark:ring-white scale-110 shadow-md'
                                                            : 'border-white/90 dark:border-slate-800 shadow-xs hover:scale-105'
                                                    }`}
                                                    style={{ backgroundColor: color }}
                                                />
                                            );
                                        })}
                                    </div>
                                </div>

                                {/* Social media i linki */}
                                <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800 space-y-3">
                                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#64748B] dark:text-slate-400">
                                        Media społecznościowe i kontakt
                                    </h4>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <Input
                                            label="Instagram (link https://...)"
                                            value={profileForm.data.instagram_url}
                                            onChange={(e) => profileForm.setData('instagram_url', e.target.value)}
                                            placeholder="https://instagram.com/twoj_profil"
                                            error={profileForm.errors.instagram_url}
                                        />
                                        <Input
                                            label="TikTok (link https://...)"
                                            value={profileForm.data.tiktok_url}
                                            onChange={(e) => profileForm.setData('tiktok_url', e.target.value)}
                                            placeholder="https://tiktok.com/@twoj_profil"
                                            error={profileForm.errors.tiktok_url}
                                        />
                                        <Input
                                            label="YouTube (link https://...)"
                                            value={profileForm.data.youtube_url}
                                            onChange={(e) => profileForm.setData('youtube_url', e.target.value)}
                                            placeholder="https://youtube.com/@kanal"
                                            error={profileForm.errors.youtube_url}
                                        />
                                        <Input
                                            label="Discord (nick / tag)"
                                            value={profileForm.data.discord_handle}
                                            onChange={(e) => profileForm.setData('discord_handle', e.target.value)}
                                            placeholder="np. michal_matma"
                                            error={profileForm.errors.discord_handle}
                                        />
                                    </div>
                                    <Input
                                        label="Własna strona / portfolio / GitHub (link https://...)"
                                        value={profileForm.data.website_url}
                                        onChange={(e) => profileForm.setData('website_url', e.target.value)}
                                        placeholder="https://github.com/twojprofil"
                                        error={profileForm.errors.website_url}
                                    />
                                </div>

                                {/* Zainteresowania / Tagi */}
                                <div className="pt-3 border-t border-slate-100 space-y-2.5">
                                    <label className="block text-xs font-semibold text-[#0F172A]">
                                        Zainteresowania i tagi na profilu (maks. 10)
                                    </label>
                                    <div className="flex gap-2">
                                        <input
                                            type="text"
                                            value={interestInput}
                                            onChange={(e) => setInterestInput(e.target.value)}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') {
                                                    e.preventDefault();
                                                    addInterest();
                                                }
                                            }}
                                            placeholder="np. Olimpiada Fizyczna, Python, Szachy..."
                                            className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:outline-none focus:border-[#2563EB]"
                                        />
                                        <Button type="button" variant="outline" size="sm" onClick={addInterest} icon={<Plus className="h-4 w-4" />}>
                                            Dodaj tag
                                        </Button>
                                    </div>
                                    {profileForm.data.interests.length > 0 && (
                                        <div className="flex flex-wrap gap-1.5">
                                            {profileForm.data.interests.map((tag) => (
                                                <span
                                                    key={tag}
                                                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-xs font-semibold text-[#0F172A]"
                                                >
                                                    {tag}
                                                    <button type="button" onClick={() => removeInterest(tag)} className="text-slate-400 hover:text-rose-600">
                                                        <X className="h-3 w-3" />
                                                    </button>
                                                </span>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                {/* Tryby i widoczność */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                                    <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-50">
                                        <input
                                            type="checkbox"
                                            checked={profileForm.data.can_learn}
                                            onChange={(e) => profileForm.setData('can_learn', e.target.checked)}
                                            className="rounded border-slate-300 text-[#2563EB]"
                                        />
                                        <div>
                                            <p className="text-xs font-bold text-[#0F172A]">Tryb Ucznia</p>
                                            <p className="text-[11px] text-[#64748B]">Rezerwowanie lekcji i zadawanie pytań</p>
                                        </div>
                                    </label>
                                    <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-50">
                                        <input
                                            type="checkbox"
                                            checked={profileForm.data.can_teach}
                                            onChange={(e) => profileForm.setData('can_teach', e.target.checked)}
                                            className="rounded border-slate-300 text-[#7C3AED]"
                                        />
                                        <div>
                                            <p className="text-xs font-bold text-[#0F172A]">Tryb Korepetytora</p>
                                            <p className="text-[11px] text-[#64748B]">Prowadzenie lekcji i własny grafik</p>
                                        </div>
                                    </label>
                                </div>
                                {profileForm.errors.can_learn && (
                                    <p className="text-xs text-rose-600 font-medium">{profileForm.errors.can_learn}</p>
                                )}

                                <Select
                                    label="Widoczność profilu (RODO)"
                                    value={profileForm.data.profile_visibility}
                                    onChange={(e) => profileForm.setData('profile_visibility', e.target.value)}
                                >
                                    <option value="public">Publiczny</option>
                                    <option value="students_only">Tylko zalogowani uczniowie</option>
                                    <option value="private">Ukryty</option>
                                </Select>

                                <div className="flex flex-wrap gap-4 pt-1 text-xs text-[#64748B]">
                                    <label className="inline-flex items-center gap-2 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={profileForm.data.allow_direct_messages}
                                            onChange={(e) => profileForm.setData('allow_direct_messages', e.target.checked)}
                                            className="rounded border-slate-300 text-[#2563EB]"
                                        />
                                        Zezwalaj na prywatne wiadomości
                                    </label>
                                    <label className="inline-flex items-center gap-2 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={profileForm.data.show_age_publicly}
                                            onChange={(e) => profileForm.setData('show_age_publicly', e.target.checked)}
                                            className="rounded border-slate-300 text-[#2563EB]"
                                        />
                                        Pokazuj wiek na profilu
                                    </label>
                                </div>

                                <div className="pt-2">
                                    <Button type="submit" loading={profileForm.processing} icon={<User className="h-4 w-4" />}>
                                        Zapisz personalizację profilu
                                    </Button>
                                </div>
                            </form>
                        </div>
                    </Card>

                    {/* Zgoda opiekuna (ochrona niepełnoletnich) */}
                    {account.is_minor && (
                        <Card>
                            <CardHeader
                                title="Bezpieczeństwo niepełnoletnich i zgoda opiekuna"
                                description="Ochrona danych zgodnie z RODO dla uczniów poniżej 18 roku życia."
                                action={
                                    account.guardian_consent_status === 'approved' ? (
                                        <Badge variant="success">
                                            <CheckCircle2 className="h-3 w-3" /> Zgoda zatwierdzona
                                        </Badge>
                                    ) : (
                                        <Badge variant="warning">Oczekuje na potwierdzenie</Badge>
                                    )
                                }
                            />

                            {account.guardian_consent_status === 'approved' ? (
                                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                                    Zgoda opiekuna prawnego ({account.guardian_email}) została zarejestrowana {account.guardian_consented_at}.
                                </div>
                            ) : (
                                <form onSubmit={submitConsent} className="space-y-4">
                                    <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-xs text-amber-900">
                                        <ShieldAlert className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                                        <p>
                                            W środowisku lokalnym opiekun może potwierdzić zgodę bezpośrednio poniżej. W wersji produkcyjnej weryfikacja odbywa się linkiem e-mail.
                                        </p>
                                    </div>
                                    <Input
                                        label="E-mail rodzica lub opiekuna prawnego"
                                        type="email"
                                        value={consentForm.data.guardian_email}
                                        onChange={(e) => consentForm.setData('guardian_email', e.target.value)}
                                        error={consentForm.errors.guardian_email}
                                        required
                                    />
                                    <label className="flex items-start gap-2 text-xs text-[#64748B] cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={consentForm.data.guardian_confirmation}
                                            onChange={(e) => consentForm.setData('guardian_confirmation', e.target.checked)}
                                            className="mt-0.5 rounded border-slate-300 text-[#2563EB]"
                                        />
                                        <span>Jako rodzic/opiekun prawny wyrażam zgodę na korzystanie przez osobę niepełnoletnią z platformy KorkiOdUcznia.pl.</span>
                                    </label>
                                    {consentForm.errors.guardian_confirmation && (
                                        <p className="text-xs text-rose-600 font-medium">{consentForm.errors.guardian_confirmation}</p>
                                    )}
                                    <Button type="submit" variant="success" loading={consentForm.processing}>
                                        Zatwierdź zgodę opiekuna
                                    </Button>
                                </form>
                            )}
                        </Card>
                    )}

                    {/* Zmiana hasła */}
                    <Card id="bezpieczenstwo">
                        <CardHeader title="Bezpieczeństwo i zmiana hasła" />
                        <form onSubmit={submitPassword} className="space-y-4">
                            <Input
                                label="Obecne hasło"
                                type="password"
                                value={passwordForm.data.current_password}
                                onChange={(e) => passwordForm.setData('current_password', e.target.value)}
                                error={passwordForm.errors.current_password}
                                required
                            />
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <Input
                                    label="Nowe hasło"
                                    type="password"
                                    value={passwordForm.data.password}
                                    onChange={(e) => passwordForm.setData('password', e.target.value)}
                                    error={passwordForm.errors.password}
                                    required
                                />
                                <Input
                                    label="Powtórz nowe hasło"
                                    type="password"
                                    value={passwordForm.data.password_confirmation}
                                    onChange={(e) => passwordForm.setData('password_confirmation', e.target.value)}
                                    required
                                />
                            </div>
                            <Button type="submit" variant="outline" loading={passwordForm.processing} icon={<KeyRound className="h-4 w-4" />}>
                                Zmień hasło
                            </Button>
                        </form>
                    </Card>
                </div>

                {/* Podgląd social + Historia aktywności konta */}
                <div className="space-y-6">
                    <Card>
                        <CardHeader title="Podgląd linków społecznościowych" />
                        <div className="space-y-2 text-xs text-[#64748B]">
                            <p className="flex items-center gap-2">
                                <Share2 className="h-4 w-4 text-pink-600" />
                                {profileForm.data.instagram_url || 'Nie dodano Instagrama'}
                            </p>
                            <p className="flex items-center gap-2">
                                <PlayCircle className="h-4 w-4 text-red-600" />
                                {profileForm.data.youtube_url || 'Nie dodano YouTube'}
                            </p>
                            <p className="flex items-center gap-2">
                                <Globe className="h-4 w-4 text-[#2563EB]" />
                                {profileForm.data.website_url || 'Nie dodano strony WWW'}
                            </p>
                        </div>
                    </Card>

                    <Card id="historia">
                        <CardHeader
                            title="Historia aktywności"
                            description="Ostatnie zdarzenia bezpieczeństwa i zmiany na koncie."
                            action={<History className="h-4 w-4 text-[#64748B]" />}
                        />
                        {activityLogs.length === 0 ? (
                            <p className="text-xs text-[#64748B]">Brak zapisanych zdarzeń.</p>
                        ) : (
                            <div className="space-y-3">
                                {activityLogs.map((log) => (
                                    <div key={log.id} className="pb-3 border-b border-slate-100 last:border-0 last:pb-0">
                                        <p className="text-xs font-semibold text-[#0F172A]">{log.description}</p>
                                        <div className="flex items-center justify-between text-[11px] text-[#64748B] mt-1">
                                            <span>{log.created_at}</span>
                                            {log.ip_address && <span>IP: {log.ip_address}</span>}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </Card>
                </div>
            </div>
        </AppLayout>
    );
}
