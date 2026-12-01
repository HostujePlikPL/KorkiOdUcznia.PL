import {
    Award,
    BookOpen,
    CalendarCheck,
    Crown,
    FlaskConical,
    GraduationCap,
    HeartHandshake,
    Shield,
    ShieldCheck,
    Sparkles,
    Trophy,
} from 'lucide-react';
import { UserBadgeItem } from '@/types';

const iconMap: Record<string, typeof Award> = {
    Crown,
    FlaskConical,
    CalendarCheck,
    Sparkles,
    Shield,
    ShieldCheck,
    Trophy,
    GraduationCap,
    Award,
    HeartHandshake,
    BookOpen,
};

const rarityLabel: Record<string, string> = {
    legendary: 'Legendarna',
    epic: 'Epicka',
    rare: 'Rzadka',
    common: 'Podstawowa',
};

export function UserBadgePill({
    badge,
    size = 'sm',
}: {
    badge: UserBadgeItem;
    size?: 'xs' | 'sm';
}) {
    const Icon = iconMap[badge.icon] ?? Award;
    const isLegendary = badge.rarity === 'legendary';
    const isEpic = badge.rarity === 'epic';

    return (
        <span
            title={`${badge.name} — ${badge.description}${badge.awarded_at ? ` (przyznano ${badge.awarded_at})` : ''}`}
            className={`inline-flex items-center gap-1 rounded-full font-bold border transition-transform hover:scale-[1.03] select-none ${
                size === 'xs' ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px]'
            } ${
                isLegendary
                    ? 'shadow-xs ring-1 ring-amber-400/40'
                    : isEpic
                      ? 'shadow-xs'
                      : ''
            }`}
            style={{
                backgroundColor: `${badge.color}14`,
                borderColor: `${badge.color}40`,
                color: badge.color,
            }}
        >
            <Icon className={size === 'xs' ? 'h-3 w-3 shrink-0' : 'h-3.5 w-3.5 shrink-0'} />
            <span>{badge.name}</span>
        </span>
    );
}

export function UserBadgeShowcaseCard({ badge }: { badge: UserBadgeItem }) {
    const Icon = iconMap[badge.icon] ?? Award;

    return (
        <div
            className="p-4 rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900/90 flex items-start gap-3.5 transition-all hover:shadow-md border-l-4"
            style={{
                borderLeftColor: badge.color,
            }}
        >
            <div
                className="h-11 w-11 rounded-xl flex items-center justify-center shrink-0 border"
                style={{
                    backgroundColor: `${badge.color}1F`,
                    borderColor: `${badge.color}40`,
                    color: badge.color,
                }}
            >
                <Icon className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-extrabold text-[#0F172A] dark:text-slate-100 truncate">{badge.name}</p>
                    <span
                        className="text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0"
                        style={{
                            backgroundColor: `${badge.color}22`,
                            color: badge.color,
                        }}
                    >
                        {rarityLabel[badge.rarity] ?? 'Odznaka'}
                    </span>
                </div>
                <p className="text-xs text-[#64748B] dark:text-slate-300 mt-1 leading-relaxed">{badge.description}</p>
                {badge.awarded_at && (
                    <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1.5">Zdobyto: {badge.awarded_at}</p>
                )}
            </div>
        </div>
    );
}
