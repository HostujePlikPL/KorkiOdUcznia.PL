import { Link, usePage } from '@inertiajs/react';
import { Compass, Home, Menu, MessagesSquare, Moon, Search, Shield, Sun, User, X } from 'lucide-react';
import { ReactNode, useState } from 'react';
import { usePreferences } from '@/hooks/usePreferences';
import { PageProps } from '@/types';
import { BrandLogo } from '@/Components/BrandLogo';
import { Avatar } from '@/Components/ui/Avatar';
import { Button } from '@/Components/ui/Button';
import { ToastContainer } from '@/Components/ui/ToastContainer';

export function PublicLayout({ children }: { children: ReactNode }) {
    const { auth, platform } = usePage<PageProps>().props;
    const currentUrl = usePage().url;
    const [mobileOpen, setMobileOpen] = useState(false);
    const { preferences, isDark, updatePreferences, t } = usePreferences();

    const dashboardRoute = auth.user?.is_admin_panel
        ? route('admin.dashboard')
        : auth.user?.can_teach && !auth.user?.can_learn
          ? route('tutor.dashboard')
          : route('student.dashboard');

    const toggleTheme = () => updatePreferences({ theme: isDark ? 'light' : 'dark' });
    const toggleLocale = () => updatePreferences({ locale: preferences.locale === 'pl' ? 'en' : 'pl' });

    const mobileTabs = [
        { label: t('nav.home'), href: route('home'), icon: Home, active: currentUrl === '/' },
        { label: t('nav.search'), href: route('tutors.index'), icon: Search, active: currentUrl.startsWith('/tutors') },
        { label: t('nav.community'), href: route('community.index'), icon: Compass, active: currentUrl.startsWith('/community') },
        { label: t('nav.forum'), href: route('forum.index'), icon: MessagesSquare, active: currentUrl.startsWith('/forum') || currentUrl.startsWith('/blog') },
        {
            label: auth.user ? t('nav.myPanel') : t('nav.account'),
            href: auth.user ? dashboardRoute : route('login'),
            icon: User,
            active: currentUrl.startsWith('/login') || currentUrl.startsWith('/register'),
        },
    ];

    return (
        <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A] pb-18 md:pb-0">
            <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
                    <Link href={route('home')} className="shrink-0">
                        <BrandLogo dark={isDark} />
                    </Link>

                    <nav className="hidden md:flex items-center gap-5 text-sm font-medium text-[#64748B]">
                        <Link href={route('tutors.index')} className="hover:text-[#0F172A] transition-colors">
                            {t('nav.tutors')}
                        </Link>
                        <Link href={route('community.index')} className="hover:text-[#0F172A] transition-colors">
                            {t('nav.community')}
                        </Link>
                        <Link href={route('forum.index')} className="hover:text-[#0F172A] transition-colors">
                            {t('nav.forum')}
                        </Link>
                        <Link href={route('blog.index')} className="hover:text-[#0F172A] transition-colors">
                            {t('nav.blog')}
                        </Link>
                        <a href="/#jak-to-dziala" className="hover:text-[#0F172A] transition-colors">
                            {t('nav.howItWorks')}
                        </a>
                    </nav>

                    <div className="hidden md:flex items-center gap-2">
                        <button
                            type="button"
                            onClick={toggleLocale}
                            className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-[#64748B] hover:text-[#0F172A] transition-colors uppercase"
                            title={preferences.locale === 'pl' ? 'Switch to English' : 'Przełącz na Polski'}
                        >
                            {preferences.locale.toUpperCase()}
                        </button>
                        <button
                            type="button"
                            onClick={toggleTheme}
                            className="p-2 rounded-xl border border-slate-200 bg-white text-[#64748B] hover:text-[#0F172A] transition-colors"
                            title={isDark ? t('settings.themeLight') : t('settings.themeDark')}
                            aria-label="Zmień motyw"
                        >
                            {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
                        </button>

                        {auth.user ? (
                            <>
                                {auth.user.is_admin_panel && (
                                    <Link href={route('admin.dashboard')}>
                                        <Button variant="outline" size="sm" icon={<Shield className="h-3.5 w-3.5 text-[#7C3AED]" />}>
                                            {t('nav.admin')}
                                        </Button>
                                    </Link>
                                )}
                                <Link href={dashboardRoute} className="inline-flex items-center gap-2.5 pl-1 pr-3 py-1 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition-colors">
                                    <Avatar name={auth.user.name} src={auth.user.avatar_url} size="xs" />
                                    <span className="text-sm font-semibold text-[#0F172A]">{t('nav.myPanel')}</span>
                                </Link>
                            </>
                        ) : (
                            <>
                                <Link href={route('login')}>
                                    <Button variant="ghost" size="md">
                                        {t('nav.login')}
                                    </Button>
                                </Link>
                                <Link href={route('register')}>
                                    <Button variant="primary" size="md">
                                        {t('nav.register')}
                                    </Button>
                                </Link>
                            </>
                        )}
                    </div>

                    <div className="flex md:hidden items-center gap-1.5">
                        <button
                            type="button"
                            onClick={toggleLocale}
                            className="px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-[#0F172A] uppercase"
                            aria-label="Language"
                        >
                            {preferences.locale.toUpperCase()}
                        </button>
                        <button
                            type="button"
                            onClick={toggleTheme}
                            className="p-2 rounded-xl border border-slate-200 bg-white text-[#0F172A]"
                            aria-label="Theme"
                        >
                            {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
                        </button>
                        <button
                            type="button"
                            onClick={() => setMobileOpen(!mobileOpen)}
                            className="p-2 rounded-xl border border-slate-200 bg-white text-[#0F172A]"
                            aria-label="Menu"
                        >
                            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                        </button>
                    </div>
                </div>

                {mobileOpen && (
                    <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3 animate-fade-in">
                        <div className="flex flex-col gap-1.5 text-sm font-medium text-[#0F172A]">
                            <Link href={route('tutors.index')} className="py-2.5 px-3 rounded-xl hover:bg-slate-50" onClick={() => setMobileOpen(false)}>
                                {t('nav.tutors')}
                            </Link>
                            <Link href={route('community.index')} className="py-2.5 px-3 rounded-xl hover:bg-slate-50" onClick={() => setMobileOpen(false)}>
                                {t('nav.community')}
                            </Link>
                            <Link href={route('forum.index')} className="py-2.5 px-3 rounded-xl hover:bg-slate-50" onClick={() => setMobileOpen(false)}>
                                {t('nav.forum')}
                            </Link>
                            <Link href={route('blog.index')} className="py-2.5 px-3 rounded-xl hover:bg-slate-50" onClick={() => setMobileOpen(false)}>
                                {t('nav.blog')}
                            </Link>
                            <a href="/#jak-to-dziala" className="py-2.5 px-3 rounded-xl hover:bg-slate-50" onClick={() => setMobileOpen(false)}>
                                {t('nav.howItWorks')}
                            </a>
                            <a href="/#faq" className="py-2.5 px-3 rounded-xl hover:bg-slate-50" onClick={() => setMobileOpen(false)}>
                                FAQ
                            </a>
                        </div>
                        <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
                            {auth.user ? (
                                <Link href={dashboardRoute} onClick={() => setMobileOpen(false)}>
                                    <Button className="w-full" variant="primary">{t('nav.goToPanel')}</Button>
                                </Link>
                            ) : (
                                <>
                                    <Link href={route('login')} onClick={() => setMobileOpen(false)}>
                                        <Button className="w-full" variant="outline">{t('nav.login')}</Button>
                                    </Link>
                                    <Link href={route('register')} onClick={() => setMobileOpen(false)}>
                                        <Button className="w-full" variant="primary">{t('nav.register')}</Button>
                                    </Link>
                                </>
                            )}
                        </div>
                    </div>
                )}
            </header>

            <main className="flex-1">{children}</main>

            <footer className="bg-white border-t border-slate-200 mt-16">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                        <div className="md:col-span-2 space-y-3">
                            <BrandLogo dark={isDark} />
                            <p className="text-sm text-[#64748B] max-w-md leading-relaxed">
                                {platform.tagline} Bezpieczna przestrzeń rówieśniczej edukacji dla uczniów szkół podstawowych, liceów, techników oraz studentów.
                            </p>
                            <p className="text-xs text-[#64748B]">
                                Kontakt: <span className="font-medium text-[#0F172A]">{platform.contact_email}</span>
                            </p>
                        </div>

                        <div>
                            <h4 className="text-xs font-bold uppercase tracking-wider text-[#0F172A] mb-3">Platforma</h4>
                            <ul className="space-y-2 text-sm text-[#64748B]">
                                <li><Link href={route('tutors.index')} className="hover:text-[#2563EB]">{t('app.findTutor')}</Link></li>
                                <li><Link href={route('community.index')} className="hover:text-[#2563EB]">{t('nav.community')}</Link></li>
                                <li><Link href={route('forum.index')} className="hover:text-[#2563EB]">{t('nav.forum')}</Link></li>
                                <li><Link href={route('blog.index')} className="hover:text-[#2563EB]">{t('nav.blog')}</Link></li>
                            </ul>
                        </div>

                        <div>
                            <h4 className="text-xs font-bold uppercase tracking-wider text-[#0F172A] mb-3">Bezpieczeństwo &amp; RODO</h4>
                            <ul className="space-y-2 text-sm text-[#64748B]">
                                <li><a href="/#faq" className="hover:text-[#2563EB]">Zgody opiekunów (niepełnoletni)</a></li>
                                <li><a href="/#jak-to-dziala" className="hover:text-[#2563EB]">Weryfikacja korepetytorów</a></li>
                                <li><a href="/#faq" className="hover:text-[#2563EB]">Zasady społeczności</a></li>
                            </ul>
                        </div>
                    </div>

                    <div className="mt-10 pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#64748B]">
                        <span>© {new Date().getFullYear()} {platform.name}. Wersja lokalna (localhost).</span>
                        <span>Płatności online wyłączone w wersji developerskiej • RODO &amp; ochrona niepełnoletnich</span>
                    </div>
                </div>
            </footer>

            {/* Dolna nawigacja mobilna dla wygodnej obsługi kciukiem na telefonie */}
            <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-1 pt-1.5 pb-[calc(0.45rem+env(safe-area-inset-bottom))] grid grid-cols-5">
                {mobileTabs.map((tab) => {
                    const Icon = tab.icon;
                    return (
                        <Link
                            key={tab.label}
                            href={tab.href}
                            className={`flex flex-col items-center justify-center gap-0.5 py-1 rounded-xl text-[10px] font-semibold transition-colors ${
                                tab.active ? 'text-[#2563EB]' : 'text-[#64748B]'
                            }`}
                        >
                            <Icon className="h-4.5 w-4.5" />
                            <span className="truncate max-w-[64px]">{tab.label}</span>
                        </Link>
                    );
                })}
            </nav>

            <ToastContainer />
        </div>
    );
}
