import { Head, Link, useForm } from '@inertiajs/react';
import { GraduationCap, ShieldAlert, UserCheck, Users } from 'lucide-react';
import { FormEvent, useMemo } from 'react';
import { BrandLogo } from '@/Components/BrandLogo';
import { Button } from '@/Components/ui/Button';
import { Card } from '@/Components/ui/Card';
import { Input, Select } from '@/Components/ui/Input';

export default function Register({ defaultMode = 'student' }: { defaultMode?: 'student' | 'tutor' }) {
    const { data, setData, post, processing, errors } = useForm({
        name: '',
        email: '',
        password: '',
        password_confirmation: '',
        account_mode: defaultMode as 'student' | 'tutor' | 'both',
        date_of_birth: '',
        guardian_email: '',
        school_type: 'Liceum ogólnokształcące',
        grade_level: '',
        accept_terms: false,
    });

    const isMinor = useMemo(() => {
        if (!data.date_of_birth) return false;
        const birth = new Date(data.date_of_birth);
        const today = new Date();
        let age = today.getFullYear() - birth.getFullYear();
        const m = today.getMonth() - birth.getMonth();
        if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
            age--;
        }
        return age < 18 && age >= 0;
    }, [data.date_of_birth]);

    function submit(e: FormEvent) {
        e.preventDefault();
        post(route('register.store'));
    }

    const modes = [
        { id: 'student' as const, label: 'Chcę się uczyć', desc: 'Szukam korepetytora i pomocy w zadaniach', icon: GraduationCap },
        { id: 'tutor' as const, label: 'Chcę uczyć', desc: 'Chcę prowadzić korepetycje i zarabiać', icon: UserCheck },
        { id: 'both' as const, label: 'Oba tryby', desc: 'Jedno konto do nauki i udzielania lekcji', icon: Users },
    ];

    return (
        <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8">
            <Head title="Rejestracja" />

            <div className="sm:mx-auto sm:w-full sm:max-w-xl text-center">
                <Link href={route('home')} className="inline-flex justify-center">
                    <BrandLogo />
                </Link>
                <h1 className="mt-5 text-2xl font-extrabold text-[#0F172A]">Dołącz do KorkiOdUcznia.pl</h1>
                <p className="mt-1.5 text-sm text-[#64748B]">
                    Uczniowie pomagają uczniom. Ucz się i zarabiaj na swojej wiedzy.
                </p>
            </div>

            <div className="mt-7 sm:mx-auto sm:w-full sm:max-w-xl">
                <Card padding="lg">
                    <form onSubmit={submit} className="space-y-5">
                        <div>
                            <label className="block text-xs font-semibold text-[#0F172A] mb-2">Jak chcesz korzystać z konta?</label>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                {modes.map((m) => {
                                    const Icon = m.icon;
                                    const active = data.account_mode === m.id;
                                    return (
                                        <button
                                            key={m.id}
                                            type="button"
                                            onClick={() => setData('account_mode', m.id)}
                                            className={`text-left p-3 rounded-xl border transition-all ${
                                                active
                                                    ? 'border-[#2563EB] bg-blue-50/70 ring-2 ring-[#2563EB]/15'
                                                    : 'border-slate-200 hover:border-slate-300 bg-white'
                                            }`}
                                        >
                                            <Icon className={`h-4 w-4 mb-1.5 ${active ? 'text-[#2563EB]' : 'text-[#64748B]'}`} />
                                            <p className="text-xs font-bold text-[#0F172A]">{m.label}</p>
                                            <p className="text-[11px] text-[#64748B] mt-0.5 leading-snug">{m.desc}</p>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <Input
                                label="Imię i nazwisko"
                                name="name"
                                value={data.name}
                                onChange={(e) => setData('name', e.target.value)}
                                placeholder="np. Kacper Nowak"
                                error={errors.name}
                                required
                            />
                            <Input
                                label="Adres e-mail"
                                type="email"
                                name="email"
                                value={data.email}
                                onChange={(e) => setData('email', e.target.value)}
                                placeholder="kacper@example.pl"
                                error={errors.email}
                                required
                            />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            <Input
                                label="Data urodzenia"
                                type="date"
                                name="date_of_birth"
                                value={data.date_of_birth}
                                onChange={(e) => setData('date_of_birth', e.target.value)}
                                error={errors.date_of_birth}
                                required
                            />
                            <Select
                                label="Typ szkoły"
                                name="school_type"
                                value={data.school_type}
                                onChange={(e) => setData('school_type', e.target.value)}
                                error={errors.school_type}
                            >
                                <option value="Szkoła podstawowa">Szkoła podstawowa</option>
                                <option value="Liceum ogólnokształcące">Liceum ogólnokształcące</option>
                                <option value="Technikum">Technikum</option>
                                <option value="Uczelnia wyższa">Uczelnia wyższa</option>
                            </Select>
                            <Input
                                label="Klasa / Rok"
                                name="grade_level"
                                value={data.grade_level}
                                onChange={(e) => setData('grade_level', e.target.value)}
                                placeholder="np. Klasa 3 LO"
                                error={errors.grade_level}
                            />
                        </div>

                        {isMinor && (
                            <div className="p-4 rounded-xl bg-amber-50/80 border border-amber-200 space-y-3">
                                <div className="flex items-start gap-2.5">
                                    <ShieldAlert className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                                    <div className="text-xs text-amber-900">
                                        <p className="font-bold">Ochrona osób niepełnoletnich</p>
                                        <p className="mt-0.5">
                                            Masz mniej niż 18 lat — zgodnie z RODO i zasadami bezpieczeństwa wymagamy adresu e-mail rodzica lub opiekuna prawnego do potwierdzenia zgody.
                                        </p>
                                    </div>
                                </div>
                                <Input
                                    label="Adres e-mail rodzica / opiekuna"
                                    type="email"
                                    name="guardian_email"
                                    value={data.guardian_email}
                                    onChange={(e) => setData('guardian_email', e.target.value)}
                                    placeholder="rodzic@example.pl"
                                    error={errors.guardian_email}
                                    required={isMinor}
                                />
                            </div>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <Input
                                label="Hasło (min. 8 znaków, litery i cyfry)"
                                type="password"
                                name="password"
                                value={data.password}
                                onChange={(e) => setData('password', e.target.value)}
                                error={errors.password}
                                required
                            />
                            <Input
                                label="Powtórz hasło"
                                type="password"
                                name="password_confirmation"
                                value={data.password_confirmation}
                                onChange={(e) => setData('password_confirmation', e.target.value)}
                                required
                            />
                        </div>

                        <label className="flex items-start gap-2.5 text-xs text-[#64748B] cursor-pointer">
                            <input
                                type="checkbox"
                                checked={data.accept_terms}
                                onChange={(e) => setData('accept_terms', e.target.checked)}
                                className="mt-0.5 rounded border-slate-300 text-[#2563EB] focus:ring-[#2563EB]"
                            />
                            <span>
                                Akceptuję regulamin platformy KorkiOdUcznia.pl oraz zasady ochrony danych osobowych (RODO) i bezpiecznej komunikacji między uczniami.
                            </span>
                        </label>
                        {errors.accept_terms && <p className="text-xs text-rose-600 font-medium">{errors.accept_terms}</p>}

                        <Button type="submit" loading={processing} className="w-full" size="lg">
                            Utwórz darmowe konto
                        </Button>
                    </form>

                    <div className="mt-6 pt-5 border-t border-slate-100 text-center text-sm text-[#64748B]">
                        Masz już konto?{' '}
                        <Link href={route('login')} className="font-semibold text-[#2563EB] hover:underline">
                            Zaloguj się
                        </Link>
                    </div>
                </Card>
            </div>
        </div>
    );
}
