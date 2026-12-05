import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, Home } from 'lucide-react';

/* -----------------------------------------------------------------------------
 * Pixel hero: a canvas of small gold pixels that grow outward from the centre and
 * then shimmer, behind a big two-word title, two buttons and a moving row of links.
 * Colours are the site's own black and gold (no theme tokens needed).
 * -------------------------------------------------------------------------- */

const GOLD = '#f2b63c';
const NIGHT = '#070707';
// Mostly dim gold pixels, with a bright gold one now and then.
const PIXEL_COLORS = ['rgba(242,182,60,0.30)', 'rgba(242,182,60,0.30)', 'rgba(242,182,60,0.30)', 'rgba(255,255,255,0.22)', GOLD];

type Pixel = {
  x: number;
  y: number;
  color: string;
  speed: number;
  size: number;
  sizeStep: number;
  minSize: number;
  maxSizeInt: number;
  maxSize: number;
  delay: number;
  counter: number;
  counterStep: number;
  isIdle: boolean;
  isReverse: boolean;
  isShimmer: boolean;
  draw: () => void;
  appear: () => void;
  shimmer: () => void;
};

function createPixel(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, x: number, y: number, color: string, baseSpeed: number, delay: number): Pixel {
  const rand = (min: number, max: number) => Math.random() * (max - min) + min;
  const p: Pixel = {
    x,
    y,
    color,
    speed: rand(0.08, 0.4) * baseSpeed,
    size: 0,
    sizeStep: rand(0.12, 0.28),
    minSize: 0.5,
    maxSizeInt: 2,
    maxSize: rand(0.5, 2),
    delay,
    counter: 0,
    counterStep: rand(1.8, 3.2) + (canvas.width + canvas.height) * 0.008,
    isIdle: false,
    isReverse: false,
    isShimmer: false,
    draw() {
      const offset = p.maxSizeInt * 0.5 - p.size * 0.5;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x + offset, p.y + offset, p.size, p.size);
    },
    appear() {
      p.isIdle = false;
      if (p.counter <= p.delay) {
        p.counter += p.counterStep;
        return;
      }
      if (p.size >= p.maxSize) p.isShimmer = true;
      if (p.isShimmer) p.shimmer();
      else p.size += p.sizeStep;
      p.draw();
    },
    shimmer() {
      if (p.size >= p.maxSize) p.isReverse = true;
      else if (p.size <= p.minSize) p.isReverse = false;
      if (p.isReverse) p.size -= p.speed;
      else p.size += p.speed;
    },
  };
  return p;
}

function PixelCanvas({ colors, gap = 6, speed = 30 }: { colors: string[]; gap?: number; speed?: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const pixelsRef = useRef<Pixel[]>([]);
  const animationRef = useRef(0);
  const lastFrameRef = useRef(performance.now());
  const reducedRef = useRef(false);

  const init = useCallback(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !wrap || !ctx) return;
    const { width, height } = wrap.getBoundingClientRect();
    const w = Math.floor(width);
    const h = Math.floor(height);
    canvas.width = w;
    canvas.height = h;
    const effectiveSpeed = reducedRef.current ? 0 : Math.min(speed, 100) * 0.001;
    const pixels: Pixel[] = [];
    for (let x = 0; x < w; x += gap) {
      for (let y = 0; y < h; y += gap) {
        const color = colors[Math.floor(Math.random() * colors.length)];
        const dx = x - w / 2;
        const dy = y - h / 2;
        const delay = reducedRef.current ? 0 : Math.sqrt(dx * dx + dy * dy) * 0.65;
        pixels.push(createPixel(ctx, canvas, x, y, color, effectiveSpeed, delay));
      }
    }
    pixelsRef.current = pixels;
  }, [colors, gap, speed]);

  const animate = useCallback(() => {
    cancelAnimationFrame(animationRef.current);
    const frameInterval = 1000 / 60;
    const loop = () => {
      animationRef.current = requestAnimationFrame(loop);
      const now = performance.now();
      const elapsed = now - lastFrameRef.current;
      if (elapsed < frameInterval) return;
      lastFrameRef.current = now - (elapsed % frameInterval);
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (!canvas || !ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const pixel of pixelsRef.current) pixel.appear();
    };
    animationRef.current = requestAnimationFrame(loop);
  }, []);

  useEffect(() => {
    reducedRef.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    init();
    const ro = new ResizeObserver(() => init());
    if (wrapRef.current) ro.observe(wrapRef.current);
    animate();
    return () => {
      ro.disconnect();
      cancelAnimationFrame(animationRef.current);
    };
  }, [init, animate]);

  return (
    <div ref={wrapRef} className="absolute inset-0 overflow-hidden">
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
}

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
    <div className="relative isolate flex min-h-[100dvh] w-full select-none flex-col items-center justify-center gap-6 overflow-hidden px-6" style={{ background: NIGHT }}>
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

      <div className="pointer-events-none absolute inset-0 z-0">
        <PixelCanvas colors={PIXEL_COLORS} gap={6} speed={30} />
        <div className="absolute inset-0 opacity-90" style={{ background: `radial-gradient(circle at center, transparent 0%, ${NIGHT} 100%)` }} />
      </div>

      {/* Title, with the description under it starting below the first letter and as wide as the title */}
      <div className="pointer-events-none flex w-fit max-w-full flex-col items-stretch">
        <h1 className="pxh-title flex flex-row flex-wrap items-center justify-center gap-4 px-1 pb-[0.12em] text-6xl leading-[1.2] md:text-8xl lg:gap-6 lg:text-9xl">
          <span className="font-serif font-medium italic">{word1}</span>
          <span className="font-sans font-extrabold tracking-tighter">{word2}</span>
        </h1>
        <p className="mt-2 w-0 min-w-full px-1 text-left text-xl font-light leading-relaxed text-white/85">{description}</p>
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
