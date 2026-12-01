import { usePage } from '@inertiajs/react';
import { GraduationCap } from 'lucide-react';
import { PageProps } from '@/types';

export function BrandLogo({ dark = false }: { dark?: boolean }) {
    const { platform } = usePage<PageProps>().props;

    return (
        <span className="inline-flex items-center gap-2.5 select-none">
            {platform.logo_url ? (
                <img
                    src={platform.logo_url}
                    alt={platform.name}
                    className="h-9 w-9 rounded-xl object-cover border border-slate-200"
                />
            ) : (
                <span className="h-9 w-9 rounded-xl bg-[#2563EB] text-white flex items-center justify-center shadow-xs">
                    <GraduationCap className="h-5 w-5" />
                </span>
            )}
            <span className="flex flex-col leading-none">
                <span className={`font-display font-extrabold text-base tracking-tight ${dark ? 'text-white' : 'text-[#0F172A]'}`}>
                    Korki<span className="text-[#2563EB]">OdUcznia</span>
                    <span className={`text-xs font-semibold ${dark ? 'text-slate-400' : 'text-[#64748B]'}`}>.pl</span>
                </span>
            </span>
        </span>
    );
}
