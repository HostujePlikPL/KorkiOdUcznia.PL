import { InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';

interface FieldMeta {
    label?: string;
    error?: string;
    hint?: string;
}

const baseInputClass =
    'w-full rounded-xl border bg-white dark:bg-[#0D1526] px-3.5 py-2.5 text-sm text-[#0F172A] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-colors focus:outline-none focus:ring-4';

export function Input({
    label,
    error,
    hint,
    className = '',
    id,
    ...props
}: InputHTMLAttributes<HTMLInputElement> & FieldMeta) {
    const inputId = id || props.name;
    return (
        <div className="space-y-1.5">
            {label && (
                <label htmlFor={inputId} className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                    {label}
                </label>
            )}
            <input
                id={inputId}
                className={`${baseInputClass} ${
                    error
                        ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15'
                        : 'border-slate-200 dark:border-slate-700/80 focus:border-[#2563EB] focus:ring-[#2563EB]/15'
                } ${className}`}
                {...props}
            />
            {error && <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">{error}</p>}
            {!error && hint && <p className="text-xs text-[#64748B] dark:text-slate-400">{hint}</p>}
        </div>
    );
}

export function Textarea({
    label,
    error,
    hint,
    className = '',
    id,
    ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & FieldMeta) {
    const inputId = id || props.name;
    return (
        <div className="space-y-1.5">
            {label && (
                <label htmlFor={inputId} className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                    {label}
                </label>
            )}
            <textarea
                id={inputId}
                className={`${baseInputClass} min-h-[96px] ${
                    error
                        ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15'
                        : 'border-slate-200 dark:border-slate-700/80 focus:border-[#2563EB] focus:ring-[#2563EB]/15'
                } ${className}`}
                {...props}
            />
            {error && <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">{error}</p>}
            {!error && hint && <p className="text-xs text-[#64748B] dark:text-slate-400">{hint}</p>}
        </div>
    );
}

export function Select({
    label,
    error,
    hint,
    className = '',
    id,
    children,
    ...props
}: SelectHTMLAttributes<HTMLSelectElement> & FieldMeta) {
    const inputId = id || props.name;
    return (
        <div className="space-y-1.5">
            {label && (
                <label htmlFor={inputId} className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                    {label}
                </label>
            )}
            <select
                id={inputId}
                className={`${baseInputClass} ${
                    error
                        ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15'
                        : 'border-slate-200 dark:border-slate-700/80 focus:border-[#2563EB] focus:ring-[#2563EB]/15'
                } ${className}`}
                {...props}
            >
                {children}
            </select>
            {error && <p className="text-xs text-rose-600 font-medium">{error}</p>}
            {!error && hint && <p className="text-xs text-[#64748B]">{hint}</p>}
        </div>
    );
}
