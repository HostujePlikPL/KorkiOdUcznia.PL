<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}" data-ui-scale="108">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
        <meta name="theme-color" content="#2563EB">
        <meta name="csrf-token" content="{{ csrf_token() }}">
        <meta name="google-adsense-account" content="ca-pub-3189491990668774">

        <title inertia>{{ config('app.name', 'KorkiOdUcznia.pl') }}</title>

        <!-- Google AdSense -->
        <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-3189491990668774"
             crossorigin="anonymous"></script>

        <!-- Natychmiastowe zastosowanie motywu, skali strony i języka przed renderem Reacta (bez migotania) -->
        <script>
            (function () {
                try {
                    var raw = localStorage.getItem('korki_display_preferences_v1');
                    var prefs = raw ? JSON.parse(raw) : {};
                    var scale = [100, 108, 115, 122].indexOf(Number(prefs.ui_scale)) !== -1 ? Number(prefs.ui_scale) : 108;
                    var theme = prefs.theme || 'light';
                    var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
                    var isDark = theme === 'dark' || (theme === 'system' && prefersDark);
                    document.documentElement.classList.toggle('dark', isDark);
                    document.documentElement.dataset.theme = isDark ? 'dark' : 'light';
                    document.documentElement.dataset.uiScale = String(scale);
                    if (prefs.reduced_motion) document.documentElement.classList.add('reduced-motion');
                    if (prefs.locale === 'en' || prefs.locale === 'pl') document.documentElement.lang = prefs.locale;
                } catch (e) {
                    document.documentElement.dataset.uiScale = '108';
                }
            })();
        </script>

        <!-- Google Fonts: Inter & Manrope (nieblokujące ładowanie stylów) -->
        <link rel="preconnect" href="https://fonts.googleapis.com">
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Manrope:wght@600;700;800&display=swap" rel="stylesheet" media="print" onload="this.media='all'">
        <noscript>
            <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Manrope:wght@600;700;800&display=swap" rel="stylesheet">
        </noscript>

        @routes
        @viteReactRefresh
        @vite(['resources/css/app.css', 'resources/js/app.tsx'])
        @inertiaHead
    </head>
    <body class="bg-[#F8FAFC] text-[#0F172A] antialiased overflow-x-hidden selection:bg-[#2563EB]/15 selection:text-[#2563EB]">
        @inertia
    </body>
</html>
