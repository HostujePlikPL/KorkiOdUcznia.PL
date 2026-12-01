import {
    Atom,
    BookOpen,
    Calculator,
    Code2,
    Dna,
    FlaskConical,
    Globe,
    GraduationCap,
    Landmark,
    Languages,
} from 'lucide-react';

const iconMap: Record<string, typeof BookOpen> = {
    Calculator,
    Atom,
    FlaskConical,
    Dna,
    BookOpen,
    Languages,
    Landmark,
    Globe,
    Code2,
    GraduationCap,
};

export function SubjectIcon({ name, className = 'h-5 w-5' }: { name: string; className?: string }) {
    const Icon = iconMap[name] ?? BookOpen;
    return <Icon className={className} />;
}
