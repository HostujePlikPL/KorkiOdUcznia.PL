import { ReactNode } from 'react';

interface EmptyStateProps {
    icon: ReactNode;
    title: string;
    description: string;
    action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
    return (
        <div className="flex flex-col items-center justify-center text-center py-12 px-6 bg-white rounded-2xl border border-dashed border-slate-200">
            <div className="h-12 w-12 rounded-2xl bg-slate-100 text-[#64748B] flex items-center justify-center mb-4">
                {icon}
            </div>
            <h4 className="text-base font-bold text-[#0F172A]">{title}</h4>
            <p className="text-sm text-[#64748B] max-w-md mt-1.5">{description}</p>
            {action && <div className="mt-5">{action}</div>}
        </div>
    );
}
