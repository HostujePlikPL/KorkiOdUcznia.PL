import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, Mail } from 'lucide-react';
import { FormEvent } from 'react';
import { BrandLogo } from '@/Components/BrandLogo';
import { Button } from '@/Components/ui/Button';
import { Card } from '@/Components/ui/Card';
import { Input } from '@/Components/ui/Input';

export default function ForgotPassword() {
    const { data, setData, post, processing, errors } = useForm({
        email: '',
    });

    function submit(e: FormEvent) {
        e.preventDefault();
        post(route('password.email'));
    }

    return (
        <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center py-12 px-4 sm:px-6">
            <Head title="Reset hasła" />

            <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
                <Link href={route('home')} className="inline-flex justify-center">
                    <BrandLogo />
                </Link>
                <h1 className="mt-6 text-2xl font-extrabold text-[#0F172A]">Odzyskaj dostęp do konta</h1>
                <p className="mt-1.5 text-sm text-[#64748B]">
                    Podaj adres e-mail powiązany z Twoim kontem.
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
                            error={errors.email}
                            required
                        />
                        <Button type="submit" loading={processing} className="w-full" icon={<Mail className="h-4 w-4" />}>
                            Wyślij instrukcję resetu
                        </Button>
                    </form>

                    <div className="mt-5 text-center">
                        <Link href={route('login')} className="text-xs font-semibold text-[#64748B] hover:text-[#0F172A] inline-flex items-center gap-1">
                            <ArrowLeft className="h-3.5 w-3.5" /> Wróć do logowania
                        </Link>
                    </div>
                </Card>
            </div>
        </div>
    );
}
