import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowRight, Lock, Mail } from 'lucide-react';
import { FormEvent } from 'react';
import { BrandLogo } from '@/Components/BrandLogo';
import { Button } from '@/Components/ui/Button';
import { Card } from '@/Components/ui/Card';
import { Input } from '@/Components/ui/Input';

export default function Login() {
    const { data, setData, post, processing, errors } = useForm({
        email: '',
        password: '',
        remember: false,
    });

    function submit(e: FormEvent) {
        e.preventDefault();
        post(route('login.store'));
    }

    return (
        <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
            <Head title="Logowanie" />

            <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
                <Link href={route('home')} className="inline-flex justify-center">
                    <BrandLogo />
                </Link>
                <h1 className="mt-6 text-2xl font-extrabold text-[#0F172A]">Zaloguj się na swoje konto</h1>
                <p className="mt-1.5 text-sm text-[#64748B]">
                    Wróć do swoich lekcji, rozmów i społeczności uczniowskiej.
                </p>
            </div>

            <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
                <Card padding="lg">
                    <form onSubmit={submit} className="space-y-4">
                        <Input
                            label="Adres e-mail"
                            type="email"
                            name="email"
                            value={data.email}
                            onChange={(e) => setData('email', e.target.value)}
                            placeholder="jan.kowalski@uczen.pl"
                            error={errors.email}
                            autoComplete="email"
                            required
                        />

                        <Input
                            label="Hasło"
                            type="password"
                            name="password"
                            value={data.password}
                            onChange={(e) => setData('password', e.target.value)}
                            placeholder="••••••••"
                            error={errors.password}
                            autoComplete="current-password"
                            required
                        />

                        <div className="flex items-center justify-between text-xs">
                            <label className="inline-flex items-center gap-2 text-[#64748B] cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={data.remember}
                                    onChange={(e) => setData('remember', e.target.checked)}
                                    className="rounded border-slate-300 text-[#2563EB] focus:ring-[#2563EB]"
                                />
                                Zapamiętaj mnie
                            </label>
                            <Link href={route('password.request')} className="font-semibold text-[#2563EB] hover:underline">
                                Nie pamiętasz hasła?
                            </Link>
                        </div>

                        <Button type="submit" loading={processing} className="w-full" size="lg" icon={<Lock className="h-4 w-4" />}>
                            Zaloguj się
                        </Button>
                    </form>

                    <div className="mt-6 pt-5 border-t border-slate-100 text-center text-sm text-[#64748B]">
                        Nie masz jeszcze konta?{' '}
                        <Link href={route('register')} className="font-semibold text-[#2563EB] hover:underline inline-flex items-center gap-1">
                            Załóż konto za darmo <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                    </div>
                </Card>

                <div className="mt-5 p-4 rounded-2xl bg-blue-50/70 border border-blue-100 text-xs text-[#64748B] space-y-1">
                    <p className="font-bold text-[#0F172A] flex items-center gap-1.5">
                        <Mail className="h-3.5 w-3.5 text-[#2563EB]" />
                        Konta testowe (środowisko lokalne):
                    </p>
                    <p>Uczeń: <code className="text-[#0F172A] font-semibold">michal.uczen@korkioducznia.pl</code> / <code className="text-[#0F172A] font-semibold">Haslo123!</code></p>
                    <p>Korepetytor: <code className="text-[#0F172A] font-semibold">zuzanna.korepetytor@korkioducznia.pl</code> / <code className="text-[#0F172A] font-semibold">Haslo123!</code></p>
                </div>
            </div>
        </div>
    );
}
