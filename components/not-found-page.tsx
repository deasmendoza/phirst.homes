// Page Not Found (404): a glitching "Ay, walang ganitong page, bes.", a short line, and "Take me home"
// back to phirst.homes. (The glitching "404" is still in components/ui/glitchy-404-1.tsx if wanted.)
// Shown for any address the site does not know (Netlify serves dist/404.html, a copy of the app).

import { useEffect } from 'react';
import { GlitchyText } from '@/components/ui/glitchy-text';

export function NotFoundPage() {
  useEffect(() => {
    document.title = 'Page Not Found | PHIRST.HOMES';
    let meta = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'robots';
      document.head.appendChild(meta);
    }
    meta.content = 'noindex, nofollow';
  }, []);

  return (
    <section className="flex min-h-svh flex-col items-center justify-center px-4 pb-16 pt-28 text-center">
      <p className="text-[13px] font-semibold uppercase tracking-[0.22em] text-gold">404 · Page not found</p>
      <h1 className="mt-4 w-[min(900px,100%)]">
        <GlitchyText lines={['Ay, walang ganitong', 'page, bes.']} size={68} />
      </h1>
      <p className="mt-4 max-w-md text-[15px] leading-relaxed text-white/70">
        Baka mali ang link, o lumipat na ang page. Balik ka na lang sa home!
      </p>
      <a
        href="/"
        className="mt-8 inline-flex items-center gap-2 rounded-full bg-gold px-7 py-3 text-[15px] font-semibold text-[#171c3a] no-underline transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-soft"
      >
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 10.5 12 3l9 7.5" />
          <path d="M5 9.5V21h14V9.5" />
        </svg>
        Take me home
      </a>
    </section>
  );
}
