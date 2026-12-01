import { Link } from '@inertiajs/react';
import { PaginationLink } from '@/types';

export function Pagination({ links }: { links: PaginationLink[] }) {
    if (!links || links.length <= 3) return null;

    return (
        <nav className="flex flex-wrap items-center justify-center gap-1.5 mt-6" aria-label="Paginacja">
            {links.map((link, idx) => {
                const label = link.label
                    .replace('&laquo; Previous', '← Poprzednia')
                    .replace('Next &raquo;', 'Następna →')
                    .replace('&laquo;', '«')
                    .replace('&raquo;', '»');

                if (!link.url) {
                    return (
                        <span
                            key={idx}
                            className="px-3 py-1.5 text-xs font-medium text-slate-400 rounded-lg border border-transparent"
                        >
                            {label}
                        </span>
                    );
                }

                return (
                    <Link
                        key={idx}
                        href={link.url}
                        preserveScroll
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                            link.active
                                ? 'bg-[#2563EB] text-white border-[#2563EB]'
                                : 'bg-white text-[#0F172A] border-slate-200 hover:bg-slate-50'
                        }`}
                    >
                        {label}
                    </Link>
                );
            })}
        </nav>
    );
}
