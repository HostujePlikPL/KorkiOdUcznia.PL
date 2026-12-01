import { Link, router, usePage } from '@inertiajs/react';
import { BookOpen, Calendar, Clock, Crown, Heart, MapPin, ShieldCheck, Sparkles, Star } from 'lucide-react';
import { PageProps, TutorCardItem } from '@/types';
import { Avatar } from './Avatar';
import { Button } from './Button';
import { Card } from './Card';
import { UserBadgePill } from './UserBadgePill';

export function TutorCard({ tutor }: { tutor: TutorCardItem }) {
    const { auth } = usePage<PageProps>().props;
    const accent = tutor.accent_color || '#2563EB';

    function toggleFavorite() {
        if (!auth.user) {
            router.visit(route('login'));
            return;
        }
        router.post(
            route('student.favorites.toggle', tutor.id),
            {},
            { preserveScroll: true }
        );
    }

    return (
        <Card
            padding="none"
            hoverable
            className={`flex flex-col justify-between h-full overflow-hidden ${
                tutor.is_promoted
                    ? 'border-amber-400/90 dark:border-amber-500/60 ring-2 ring-amber-400/20'
                    : 'border-slate-200 dark:border-slate-800'
            }`}
        >
            <div>
                {/* Wyrazisty górny baner z mocniejszym kontrastem */}
                <div
                    className="h-20 relative px-4 pt-3 flex items-start justify-between"
                    style={{
                        background: tutor.cover_url
                            ? `linear-gradient(to bottom, rgba(15, 23, 42, 0.45), rgba(15, 23, 42, 0.25)), url(${tutor.cover_url}) center/cover`
                            : `linear-gradient(135deg, ${accent} 0%, #0F172A 100%)`,
                    }}
                >
                    <div className="flex flex-wrap items-center gap-1.5">
                        {tutor.is_promoted && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-400 text-slate-950 shadow-xs">
                                <Crown className="h-3 w-3" />
                                Promowany
                            </span>
                        )}
                        {tutor.is_verified && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/95 text-emerald-700 shadow-xs">
                                <ShieldCheck className="h-3 w-3" />
                                Zweryfikowany
                            </span>
                        )}
                    </div>

                    <button
                        type="button"
                        onClick={toggleFavorite}
                        title={tutor.is_favorite ? 'Usuń z ulubionych' : 'Dodaj do ulubionych'}
                        className={`p-1.5 rounded-xl border backdrop-blur-sm transition-colors ${
                            tutor.is_favorite
                                ? 'bg-rose-500 border-rose-400 text-white'
                                : 'bg-slate-950/45 border-white/25 text-white hover:bg-rose-500 hover:border-rose-400'
                        }`}
                    >
                        <Heart className={`h-3.5 w-3.5 ${tutor.is_favorite ? 'fill-current' : ''}`} />
                    </button>
                </div>

                <div className="px-5 pb-5">
                    {/* Wyraźny wiersz tożsamości: Avatar + Imię + Cena po prawej */}
                    <div className="flex items-end justify-between gap-3 -mt-9 mb-3">
                        <Avatar
                            name={tutor.name}
                            src={tutor.avatar_url}
                            size="lg"
                            verified={tutor.is_verified}
                            className="ring-4 ring-white dark:ring-[#111827] rounded-full shadow-md"
                        />

                        <div className="text-right pt-10">
                            <div className="text-xl font-extrabold text-[#0F172A] dark:text-white leading-none">
                                {tutor.hourly_rate.toFixed(0)} zł
                                <span className="text-xs font-medium text-[#64748B] dark:text-slate-400"> / h</span>
                            </div>
                        </div>
                    </div>

                    <div>
                        <Link
                            href={route('tutors.show', tutor.id)}
                            className="text-lg font-extrabold text-[#0F172A] dark:text-white hover:text-[#2563EB] dark:hover:text-blue-400 leading-tight block transition-colors"
                        >
                            {tutor.name}
                        </Link>
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-[#64748B] dark:text-slate-400 mt-1">
                            {tutor.city && (
                                <span className="inline-flex items-center gap-1">
                                    <MapPin className="h-3.5 w-3.5" />
                                    {tutor.city}
                                </span>
                            )}
                            {tutor.grade_level && <span>{tutor.city ? '• ' : ''}{tutor.grade_level}</span>}
                        </div>
                    </div>

                    {/* Wyróżnik osiągnięć jako wyraźna linia akcentu */}
                    {tutor.achievements_highlight && (
                        <div
                            className="mt-3 pl-3 py-1 border-l-2 text-xs font-bold text-[#0F172A] dark:text-slate-100 flex items-center gap-1.5"
                            style={{ borderLeftColor: accent }}
                        >
                            <Sparkles className="h-3.5 w-3.5 shrink-0" style={{ color: accent }} />
                            <span className="truncate">{tutor.achievements_highlight}</span>
                        </div>
                    )}

                    {/* Nagłówek i opis o czytelnym rozmiarze */}
                    <p className="text-sm font-bold text-[#0F172A] dark:text-slate-100 mt-3 line-clamp-1">{tutor.headline}</p>
                    <p className="text-[13px] text-[#64748B] dark:text-slate-300 mt-1 line-clamp-2 leading-relaxed">{tutor.bio}</p>

                    {/* Przedmioty (max 3) */}
                    <div className="flex flex-wrap gap-1.5 mt-3.5">
                        {tutor.subjects.slice(0, 3).map((subj, idx) => (
                            <span
                                key={`${subj.id}-${idx}`}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-[#0F172A] dark:text-slate-100"
                            >
                                <span
                                    className="h-2 w-2 rounded-full shrink-0"
                                    style={{ backgroundColor: subj.color || '#2563EB' }}
                                />
                                {subj.name}
                            </span>
                        ))}
                        {tutor.subjects.length > 3 && (
                            <span className="px-2 py-1 rounded-lg text-xs font-semibold text-[#64748B] dark:text-slate-400">
                                +{tutor.subjects.length - 3}
                            </span>
                        )}
                    </div>

                    {/* Odznaki (max 2, żeby nie przeładować karty) */}
                    {tutor.badges && tutor.badges.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-3">
                            {tutor.badges.slice(0, 2).map((b) => (
                                <UserBadgePill key={b.id} badge={b} size="xs" />
                            ))}
                        </div>
                    )}
                </div>
            </div>

            <div>
                {/* Zwięzły pasek zaufania */}
                <div className="px-5 py-2.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2 text-xs text-[#64748B] dark:text-slate-400">
                    <span className="inline-flex items-center gap-1 font-bold text-[#0F172A] dark:text-slate-100">
                        <Star className="h-3.5 w-3.5 text-amber-400 fill-amber-400" />
                        {tutor.rating_avg > 0 ? tutor.rating_avg.toFixed(1) : 'Nowy'}
                        <span className="font-normal text-[#64748B] dark:text-slate-400">({tutor.reviews_count})</span>
                    </span>
                    <span className="inline-flex items-center gap-1">
                        <BookOpen className="h-3.5 w-3.5 text-[#2563EB] dark:text-blue-400" />
                        {tutor.lessons_completed_count} lekcji
                    </span>
                    <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-[#10B981]" />
                        ~{tutor.response_time_minutes ?? 15}m
                    </span>
                </div>

                <div className="px-5 py-3.5 bg-slate-50/90 dark:bg-slate-900/60 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2.5">
                    {tutor.availability_summary.length > 0 ? (
                        <span className="text-[11px] font-medium text-[#64748B] dark:text-slate-400 inline-flex items-center gap-1 truncate">
                            <Calendar className="h-3.5 w-3.5 text-[#2563EB] dark:text-blue-400 shrink-0" />
                            <span className="truncate">{tutor.availability_summary.slice(0, 2).join(', ')}</span>
                        </span>
                    ) : (
                        <span className="text-[11px] text-[#64748B] dark:text-slate-500">Elastyczne terminy</span>
                    )}

                    <div className="flex items-center gap-2 shrink-0">
                        <Link href={route('tutors.show', tutor.id)}>
                            <Button variant="outline" size="sm">
                                Profil
                            </Button>
                        </Link>
                        <Link href={`${route('tutors.show', tutor.id)}#rezerwacja`}>
                            <Button variant="primary" size="sm">
                                Zarezerwuj
                            </Button>
                        </Link>
                    </div>
                </div>
            </div>
        </Card>
    );
}
