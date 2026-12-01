import { BadgeCheck } from 'lucide-react';

interface AvatarProps {
    name: string;
    src?: string | null;
    size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
    verified?: boolean;
    className?: string;
}

const sizes = {
    xs: 'h-7 w-7 text-[11px]',
    sm: 'h-9 w-9 text-xs',
    md: 'h-11 w-11 text-sm',
    lg: 'h-14 w-14 text-base',
    xl: 'h-20 w-20 text-xl',
};

function getInitials(name: string): string {
    return name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((n) => n[0]?.toUpperCase() ?? '')
        .join('');
}

export function Avatar({ name, src, size = 'md', verified = false, className = '' }: AvatarProps) {
    return (
        <div className={`relative inline-flex shrink-0 ${className}`}>
            {src ? (
                <img
                    src={src}
                    alt={name}
                    className={`${sizes[size]} rounded-full object-cover ring-2 ring-white bg-slate-100`}
                />
            ) : (
                <div
                    className={`${sizes[size]} rounded-full bg-blue-50 text-[#2563EB] font-bold flex items-center justify-center ring-2 ring-white border border-blue-100`}
                >
                    {getInitials(name) || 'U'}
                </div>
            )}
            {verified && (
                <span
                    title="Zweryfikowany korepetytor"
                    className="absolute -bottom-0.5 -right-0.5 bg-white rounded-full p-0.5 shadow-xs"
                >
                    <BadgeCheck className="h-3.5 w-3.5 text-[#2563EB]" />
                </span>
            )}
        </div>
    );
}
