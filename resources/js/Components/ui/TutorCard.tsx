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
                tutor.is_promoted ? 'border-amber-300/90 ring-2 ring-amber-400/15' : ''
            }`}
        >
            <div>
                {/* Wizualny pasek / mini-baner profilu */}
                <div
                    className="h-16 relative px-4 pt-3 flex items-start justify-between"
                    style={{
                        background: tutor.cover_url
                            ? `url(${tutor.cover_url}) center/cover`
                            : `linear-gradient(125deg, ${accent}22 0%, ${accent}08 60%, #F8FAFC 100%)`,
                    }}
                >
                    <div className="flex flex-wrap items-center gap-1.5">
                        {tutor.is_promoted && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50/95 text-amber-800 border border-amber-200 shadow-xs">
                                <Crown className="h-3 w-3 text-amber-500" />
                                Promowany
                            </span>
                        )}
                        {tutor.is_verified && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50/95 text-emerald-700 border border-emerald-200">
                                <ShieldCheck className="h-3 w-3" />
                                Zweryfikowany
                            </span>
                        )}
                    </div>

                    <button
                        type="button"
                        onClick={toggleFavorite}
                        title={tutor.is_favorite ? 'Usuń z ulubionych' : 'Dodaj do ulubionych'}
                        className={`p-1.5 rounded-xl border backdrop-blur-xs transition-colors ${
                            tutor.is_favorite
                                ? 'bg-rose-50/95 border-rose-200 text-rose-600'
                                : 'bg-white/90 border-slate-200 text-slate-400 hover:text-rose-500 hover:border-rose-200'
                        }`}
                    >
                        <Heart className={`h-3.5 w-3.5 ${tutor.is_favorite ? 'fill-rose-500' : ''}`} />
                    </button>
                </div>

                <div className="px-5 pb-4">
                    {/* Avatar + Imię + Lokalizacja */}
                    <div className="flex items-end gap-3.5 -mt-8">
                        <Avatar
                            name={tutor.name}
                            src={tutor.avatar_url}
                            size="lg"
                            verified={tutor.is_verified}
                            className="ring-4 ring-white rounded-full shadow-sm"
                        />
                        <div className="min-w-0 pt-7">
                            <Link
                                href={route('tutors.show', tutor.id)}
                                className="text-base font-extrabold text-[#0F172A] hover:text-[#2563EB] truncate block transition-colors"
                            >
                                {tutor.name}
                            </Link>
                            <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#64748B]">
                                {tutor.city && (
                                    <span className="inline-flex items-center gap-1">
                                        <MapPin className="h-3 w-3" />
                                        {tutor.city}
                                    </span>
                                )}
                                {tutor.grade_level && <span>• {tutor.grade_level}</span>}
                            </div>
                        </div>
                    </div>

                    {/* Odznaki osiągnięć (CEO / Beta Tester / 1 rok / itp.) */}
                    {tutor.badges && tutor.badges.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-3">
                            {tutor.badges.slice(0, 3).map((b) => (
                                <UserBadgePill key={b.id} badge={b} size="xs" />
                            ))}
                        </div>
                    )}

                    {/* Wyróżnik i zwięzły nagłówek */}
                    {tutor.achievements_highlight && (
                        <div className="mt-3 px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-100 text-[11px] font-semibold text-[#0F172A] flex items-center gap-1.5">
                            <Sparkles className="h-3.5 w-3.5 shrink-0" style={{ color: accent }} />
                            <span className="truncate">{tutor.achievements_highlight}</span>
                        </div>
                    )}

                    <p className="text-xs font-bold text-[#0F172A] mt-2.5 line-clamp-1">{tutor.headline}</p>
                    <p className="text-xs text-[#64748B] mt-1 line-clamp-2 leading-relaxed">{tutor.bio}</p>

                    {/* Kolorowe pigułki przedmiotów */}
                    <div className="flex flex-wrap gap-1.5 mt-3">
                        {tutor.subjects.slice(0, 3).map((subj, idx) => (
                            <span
                                key={`${subj.id}-${idx}`}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-slate-200 bg-white text-[#0F172A]"
                            >
                                <span
                                    className="h-2 w-2 rounded-full shrink-0"
                                    style={{ backgroundColor: subj.color || '#2563EB' }}
                                />
                                {subj.name}
                            </span>
                        ))}
                    </div>

                    {/* Wizualny pasek 3 mini-metryk zamiast suchego tekstu */}
                    <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-slate-100 text-center">
                        <div className="p-2 rounded-xl bg-slate-50/90">
                            <div className="flex items-center justify-center gap-1 text-xs font-extrabold text-[#0F172A]">
                                <Star className="h-3.5 w-3.5 text-amber-400 fill-amber-400" />
                                {tutor.rating_avg > 0 ? tutor.rating_avg.toFixed(1) : 'Nowy'}
                            </div>
                            <p className="text-[10px] text-[#64748B] mt-0.5">{tutor.reviews_count} opinii</p>
                        </div>
                        <div className="p-2 rounded-xl bg-slate-50/90">
                            <div className="flex items-center justify-center gap-1 text-xs font-extrabold text-[#0F172A]">
                                <BookOpen className="h-3.5 w-3.5 text-[#2563EB]" />
                                {tutor.lessons_completed_count}
                            </div>
                            <p className="text-[10px] text-[#64748B] mt-0.5">lekcji</p>
                        </div>
                        <div className="p-2 rounded-xl bg-slate-50/90">
                            <div className="flex items-center justify-center gap-1 text-xs font-extrabold text-[#10B981]">
                                <Clock className="h-3.5 w-3.5" />
                                ~{tutor.response_time_minutes ?? 15}m
                            </div>
                            <p className="text-[10px] text-[#64748B] mt-0.5">odpowiedź</p>
                        </div>
                    </div>

                    {tutor.availability_summary.length > 0 && (
                        <div className="mt-2.5 flex items-center gap-1.5 text-[11px] font-medium text-[#64748B]">
                            <Calendar className="h-3.5 w-3.5 text-[#2563EB] shrink-0" />
                            <span className="truncate">Grafik: {tutor.availability_summary.join(', ')}</span>
                        </div>
                    )}
                </div>
            </div>

            <div className="px-5 py-3.5 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between gap-3">
                <div>
                    <div className="text-lg font-extrabold text-[#0F172A] leading-none">
                        {tutor.hourly_rate.toFixed(0)} zł
                        <span className="text-xs font-normal text-[#64748B]"> / 60 min</span>
                    </div>
                </div>

                <div className="flex items-center gap-2">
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
        </Card>
    );
}
