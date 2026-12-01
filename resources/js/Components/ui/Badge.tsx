import { ReactNode } from 'react';

type BadgeVariant = 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'neutral';

const variants: Record<BadgeVariant, string> = {
    primary: 'bg-blue-50 text-[#2563EB] border-blue-200/70 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30',
    secondary: 'bg-violet-50 text-[#7C3AED] border-violet-200/70 dark:bg-violet-500/15 dark:text-violet-300 dark:border-violet-500/30',
    success: 'bg-emerald-50 text-[#059669] border-emerald-200/70 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
    warning: 'bg-amber-50 text-amber-700 border-amber-200/70 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
    danger: 'bg-rose-50 text-rose-700 border-rose-200/70 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30',
    neutral: 'bg-slate-100 text-[#64748B] border-slate-200/70 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
};

export function Badge({
    variant = 'neutral',
    className = '',
    children,
}: {
    variant?: BadgeVariant;
    className?: string;
    children: ReactNode;
}) {
    return (
        <span
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-medium rounded-full border ${variants[variant]} ${className}`}
        >
            {children}
        </span>
    );
}
