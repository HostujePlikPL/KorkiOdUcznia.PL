import { Head, Link } from '@inertiajs/react';
import { Wrench } from 'lucide-react';
import { BrandLogo } from '@/Components/BrandLogo';
import { Button } from '@/Components/ui/Button';

export default function Maintenance({ message }: { message: string }) {
    return (
        <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
            <Head title="Tryb konserwacji" />
            <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-8 text-center shadow-sm">
                <div className="flex justify-center mb-6">
                    <BrandLogo />
                </div>
                <div className="mx-auto h-12 w-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mb-4">
                    <Wrench className="h-6 w-6" />
                </div>
                <h1 className="text-xl font-extrabold text-[#0F172A]">Trwają prace techniczne</h1>
                <p className="text-sm text-[#64748B] mt-2 leading-relaxed">{message}</p>
                <div className="mt-6">
                    <Link href={route('login')}>
                        <Button variant="outline" size="sm">Logowanie dla administratora</Button>
                    </Link>
                </div>
            </div>
        </div>
    );
}
