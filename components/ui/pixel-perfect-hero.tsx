import { useEffect, useState } from 'react';
import { ArrowRight, Home } from 'lucide-react';

/* -----------------------------------------------------------------------------
 * Hero: a big two-word title, a line of text, two buttons and a moving row of links.
 * It has no background of its own: the site's black and gold background (AuroraBackground)
 * shows through, so the hero looks the same as every other section.
 * -------------------------------------------------------------------------- */

const GOLD = '#f2b63c';

export type HeroLink = { label: string; href: string };

type PixelHeroProps = {
  word1: string;
  word2: string;
  description: string;
  primaryCta: string;
  onPrimaryClick: () => void;
  secondaryCta: string;
  secondaryHref: string;
  contactLabel: string;
  contactHref: string;
  links: HeroLink[];
};

export function PixelHero({ word1, word2, description, primaryCta, onPrimaryClick, secondaryCta, secondaryHref, contactLabel, contactHref, links }: PixelHeroProps) {
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setLoaded(true), 50);
    return () => clearTimeout(t);
  }, []);

  const fade = `transition-all duration-1000 ${loaded ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'}`;

  return (
    <div className="relative isolate flex min-h-[100dvh] w-full select-none flex-col items-center justify-center gap-6 overflow-hidden px-6">
      <style>{`
        @keyframes pxh-marquee { 0% { transform: translateX(0%); } 100% { transform: translateX(-50%); } }
        .pxh-marquee { animation: pxh-marquee 32s linear infinite; }
        .pxh-marquee:hover { animation-play-state: paused; }
        .pxh-title {
          color: transparent;
          background: linear-gradient(135deg, #fff 0%, rgba(255,236,190,0.45) 25%, rgba(242,182,60,0.2) 45%, #ffe9b0 55%, rgba(242,182,60,0.35) 75%, #fff 100%);
          background-size: 200% auto;
          -webkit-background-clip: text;
          background-clip: text;
          -webkit-text-stroke: 1.5px rgba(242,182,60,0.35);
          filter: drop-shadow(0 12px 30px rgba(0,0,0,0.5));
          animation: pxh-shimmer 8s linear infinite;
        }
        @keyframes pxh-shimmer { 0% { background-position: 200% center; } 100% { background-position: 0% center; } }
        .pxh-link { color: rgba(255,255,255,0.7); transition: color 0.2s, border-color 0.2s; }
        .pxh-link:hover { color: ${GOLD}; border-color: ${GOLD}; }
        @media (prefers-reduced-motion: reduce) { .pxh-marquee, .pxh-title { animation: none; } }
      `}</style>

      {/* Title, with the description under it starting below the first letter and as wide as the title */}
      <div className="pointer-events-none flex w-fit max-w-full flex-col items-stretch">
        <h1 className="pxh-title flex flex-row flex-wrap items-center justify-center gap-4 px-1 pb-[0.12em] text-6xl leading-[1.2] md:text-8xl lg:gap-6 lg:text-9xl">
          <span className="font-serif font-medium italic">{word1}</span>
          <span className="font-sans font-extrabold tracking-tighter">{word2}</span>
        </h1>
        <p className="mt-2 w-0 min-w-full px-1 text-center text-xl font-light leading-relaxed text-white/85">{description}</p>
      </div>

      {/* Buttons */}
      <div className={`flex items-center justify-center gap-3 md:mt-4 ${fade}`} style={{ transitionDelay: '450ms' }}>
        <button
          type="button"
          onClick={onPrimaryClick}
          className="inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-xl px-8 text-sm font-semibold transition-transform duration-200 hover:scale-[1.02] active:scale-[0.98]"
          style={{ background: 'linear-gradient(100deg, #c2933a 0%, #ecca7c 42%, #e3bb63 62%, #c79a3f 100%)', color: '#1e1e1e' }}
        >
          {primaryCta}
          <ArrowRight className="h-4 w-4" />
        </button>
        <a
          href={secondaryHref}
          className="inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border border-gold/60 bg-black/50 px-8 text-sm font-semibold text-white backdrop-blur-md transition-transform duration-200 hover:scale-[1.02] hover:border-gold active:scale-[0.98]"
        >
          <Home className="h-4 w-4 text-gold" />
          {secondaryCta}
        </a>
      </div>

      {/* Bottom: Contact Our Team, then the moving row of links */}
      <div className={`absolute inset-x-0 bottom-8 z-10 flex flex-col items-center justify-center gap-4 ${fade}`} style={{ transitionDelay: '600ms' }}>
        <a href={contactHref} className="text-xs font-medium uppercase tracking-[0.2em] text-gold underline-offset-4 transition-colors hover:text-gold-soft hover:underline">
          {contactLabel}
        </a>
        <div className="relative w-full max-w-5xl overflow-hidden [mask-image:linear-gradient(to_right,transparent,white_15%,white_85%,transparent)]">
          <div className="pxh-marquee flex w-max gap-4 py-3">
            {[false, true].map((copy) => (
              <div key={String(copy)} className="flex items-center gap-4" aria-hidden={copy || undefined}>
                {links.map((l) => (
                  <a key={l.label} href={l.href} tabIndex={copy ? -1 : undefined} className="pxh-link whitespace-nowrap rounded-full border border-gold/40 bg-black/40 px-5 py-2 text-sm font-medium">
                    {l.label}
                  </a>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
