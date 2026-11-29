// Page Not Found (404): the glitching "404", a short line, and "Take me home" back to phirst.homes.
// Shown for any address the site does not know (Netlify serves dist/404.html, a copy of the app).

import { useEffect } from 'react';
import { Glitchy404 } from '@/components/ui/glitchy-404-1';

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
      <h1 className="sr-only">Page not found</h1>
      <Glitchy404 width={800} height={232} color="#ffffff" className="w-[min(800px,92vw)]" />
      <p className="mt-2 text-[13px] font-semibold uppercase tracking-[0.22em] text-gold">Page not found</p>
      <p className="mt-3 max-w-md text-[15px] leading-relaxed text-white/70">
        The page you are looking for does not exist or may have moved.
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
