import { usePage } from '@inertiajs/react';
import { ArrowUpRight, Megaphone } from 'lucide-react';
import { PageProps } from '@/types';

export function AdSlot({
    slotKey,
    compact = false,
    className = '',
}: {
    slotKey: 'home_banner' | 'marketplace_sidebar' | 'community_feed' | 'student_dashboard';
    compact?: boolean;
    className?: string;
}) {
    const { ads } = usePage<PageProps>().props;
    const ad = ads?.[slotKey];

    if (!ad) return null;

    if (ad.ad_type === 'custom_html' && ad.custom_html) {
        return (
            <div className={`rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs animate-fade-up ${className}`}>
                <div className="flex items-center justify-between mb-2">
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                        <Megaphone className="h-3 w-3" /> {ad.badge_text || 'Reklama'}
                    </span>
                </div>
                <div dangerouslySetInnerHTML={{ __html: ad.custom_html }} />
            </div>
        );
    }

    return (
        <div
            className={`group relative overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs transition-all duration-200 hover:shadow-md animate-fade-up ${
                compact ? 'p-4' : 'p-5 sm:p-6'
            } ${className}`}
        >
            <div
                className="absolute inset-y-0 left-0 w-1.5"
                style={{ backgroundColor: ad.accent_color || '#2563EB' }}
            />
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pl-2">
                <div className="flex items-start gap-3.5 min-w-0">
                    {ad.image_url ? (
                        <img
                            src={ad.image_url}
                            alt={ad.title}
                            className="h-14 w-20 rounded-xl object-cover border border-slate-200 shrink-0"
                        />
                    ) : (
                        <div
                            className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0"
                            style={{ backgroundColor: `${ad.accent_color}15`, color: ad.accent_color }}
                        >
                            <Megaphone className="h-5 w-5" />
                        </div>
                    )}
                    <div className="min-w-0">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-[#64748B]">
                            {ad.badge_text}
                        </span>
                        <h4 className="text-sm sm:text-base font-bold text-[#0F172A] mt-1">{ad.title}</h4>
                        {ad.description && (
                            <p className="text-xs text-[#64748B] mt-0.5 line-clamp-2">{ad.description}</p>
                        )}
                    </div>
                </div>

                <a
                    href={ad.click_track_url}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white shrink-0 transition-transform duration-150 group-hover:translate-x-0.5"
                    style={{ backgroundColor: ad.accent_color || '#2563EB' }}
                >
                    {ad.cta_text || 'Sprawdź'}
                    <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
            </div>
        </div>
    );
}
