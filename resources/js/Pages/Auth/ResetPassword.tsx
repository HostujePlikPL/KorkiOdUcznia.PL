import { Head, Link, useForm } from '@inertiajs/react';
import { FormEvent } from 'react';
import { BrandLogo } from '@/Components/BrandLogo';
import { Button } from '@/Components/ui/Button';
import { Card } from '@/Components/ui/Card';
import { Input } from '@/Components/ui/Input';

export default function ResetPassword({ token, email }: { token: string; email: string }) {
    const { data, setData, post, processing, errors } = useForm({
        token,
        email,
        password: '',
        password_confirmation: '',
    });

    function submit(e: FormEvent) {
        e.preventDefault();
        post(route('password.update'));
    }

    return (
        <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center py-12 px-4 sm:px-6">
            <Head title="Ustaw nowe hasło" />

            <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
                <Link href={route('home')} className="inline-flex justify-center">
                    <BrandLogo />
                </Link>
                <h1 className="mt-6 text-2xl font-extrabold text-[#0F172A]">Ustaw nowe hasło</h1>
            </div>

            <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
                <Card padding="lg">
                    <form onSubmit={submit} className="space-y-4">
                        <Input
                            label="Adres e-mail"
                            type="email"
                            value={data.email}
                            onChange={(e) => setData('email', e.target.value)}
                            error={errors.email}
                            required
                        />
                        <Input
                            label="Nowe hasło"
                            type="password"
                            value={data.password}
                            onChange={(e) => setData('password', e.target.value)}
                            error={errors.password}
                            required
                        />
                        <Input
                            label="Powtórz nowe hasło"
                            type="password"
                            value={data.password_confirmation}
                            onChange={(e) => setData('password_confirmation', e.target.value)}
                            required
                        />
                        <Button type="submit" loading={processing} className="w-full">
                            Zapisz nowe hasło
                        </Button>
                    </form>
                </Card>
            </div>
        </div>
    );
}
