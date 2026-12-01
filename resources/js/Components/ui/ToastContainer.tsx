import { usePage } from '@inertiajs/react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { PageProps } from '@/types';

interface ToastItem {
    id: number;
    type: 'success' | 'error' | 'warning' | 'info';
    message: string;
}

export function ToastContainer() {
    const { flash } = usePage<PageProps>().props;
    const [toasts, setToasts] = useState<ToastItem[]>([]);

    useEffect(() => {
        const incoming: ToastItem[] = [];
        const now = Date.now();
        if (flash?.success) incoming.push({ id: now + 1, type: 'success', message: flash.success });
        if (flash?.error) incoming.push({ id: now + 2, type: 'error', message: flash.error });
        if (flash?.warning) incoming.push({ id: now + 3, type: 'warning', message: flash.warning });
        if (flash?.info) incoming.push({ id: now + 4, type: 'info', message: flash.info });

        if (incoming.length > 0) {
            setToasts((prev) => [...prev, ...incoming]);
            const timer = setTimeout(() => {
                setToasts((prev) => prev.filter((t) => !incoming.some((i) => i.id === t.id)));
            }, 5000);
            return () => clearTimeout(timer);
        }
    }, [flash?.success, flash?.error, flash?.warning, flash?.info]);

    if (toasts.length === 0) return null;

    const styles = {
        success: 'bg-white border-emerald-200 text-[#0F172A]',
        error: 'bg-white border-rose-200 text-[#0F172A]',
        warning: 'bg-white border-amber-200 text-[#0F172A]',
        info: 'bg-white border-blue-200 text-[#0F172A]',
    };

    const icons = {
        success: <CheckCircle2 className="h-4 w-4 text-[#10B981] shrink-0" />,
        error: <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />,
        warning: <AlertCircle className="h-4 w-4 text-amber-500 shrink-0" />,
        info: <Info className="h-4 w-4 text-[#2563EB] shrink-0" />,
    };

    return (
        <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
            {toasts.map((toast) => (
                <div
                    key={toast.id}
                    className={`pointer-events-auto flex items-start gap-3 p-3.5 rounded-xl border shadow-lg ${styles[toast.type]}`}
                >
                    <div className="mt-0.5">{icons[toast.type]}</div>
                    <p className="text-sm font-medium flex-1">{toast.message}</p>
                    <button
                        type="button"
                        onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
                        className="text-slate-400 hover:text-slate-600"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>
            ))}
        </div>
    );
}
