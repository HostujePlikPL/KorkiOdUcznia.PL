import { HTMLAttributes, ReactNode } from 'react';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
    hoverable?: boolean;
    padding?: 'none' | 'sm' | 'md' | 'lg';
}

const paddingClasses = {
    none: '',
    sm: 'p-4',
    md: 'p-5 sm:p-6',
    lg: 'p-6 sm:p-8',
};

export function Card({
    hoverable = false,
    padding = 'md',
    className = '',
    children,
    ...props
}: CardProps) {
    return (
        <div
            className={`bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800/90 shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-[0_2px_10px_rgba(0,0,0,0.28)] animate-fade-up ${
                hoverable ? 'transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(15,23,42,0.07)] dark:hover:shadow-[0_12px_28px_rgba(0,0,0,0.45)] hover:border-slate-300/90 dark:hover:border-slate-700' : ''
            } ${paddingClasses[padding]} ${className}`}
            {...props}
        >
            {children}
        </div>
    );
}

export function CardHeader({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
    return (
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
            <div>
                <h3 className="text-base font-bold text-[#0F172A] dark:text-slate-100 tracking-tight">{title}</h3>
                {description && <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">{description}</p>}
            </div>
            {action && <div className="shrink-0">{action}</div>}
        </div>
    );
}
