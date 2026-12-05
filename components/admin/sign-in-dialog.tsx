import { useEffect, useRef, useState } from 'react';
import { login } from '@/components/admin/api';
import { GlassSignIn } from '@/components/ui/vesper-glass-auth';

// The staff sign-in box (glass card, black and gold). It pops up when the PHirst logo or the hero Sign In button is clicked, and opens by itself on /login. A wrong password never says which half was wrong.

const REMEMBER_KEY = 'phirst-staff-username';

function rememberedUsername() {
  try {
    return localStorage.getItem(REMEMBER_KEY) ?? '';
  } catch {
    return '';
  }
}

function remember(username: string, on: boolean) {
  try {
    if (on) localStorage.setItem(REMEMBER_KEY, username);
    else localStorage.removeItem(REMEMBER_KEY);
  } catch {
    /* private window: nothing to remember */
  }
}

export function SignInDialog({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current?.close()}
      className="m-auto w-[min(94vw,480px)] overflow-visible border-0 bg-transparent p-0 text-white backdrop:bg-black/60 backdrop:backdrop-blur-sm"
    >
      <div className="flex flex-col items-center gap-3 p-3">
        <GlassSignIn
          logoSrc="/assets/img/mph-logo.webp"
          logoName="PHIRST.HOMES"
          initialUsername={rememberedUsername()}
          onSubmit={async ({ username, password, remember: keep }) => {
            await login(username, password);
            remember(username, keep);
            location.href = '/admin';
          }}
        />
        <button type="button" onClick={() => ref.current?.close()} className="cursor-pointer text-[13px] text-white/70 underline hover:text-gold-soft">Close</button>
      </div>
    </dialog>
  );
}

/** A see-through button laid over the PHirst logo painted into the hero picture. */
export function HeroLogoSignIn() {
  const [open, setOpen] = useState(false);
  const [box, setBox] = useState<{ left: number; top: number; size: number } | null>(null);
  useEffect(() => {
    // The picture is 1920x1080, shown with object-fit: cover anchored 0% 90% (see scroll-expansion-hero.tsx).
    // The logo circle sits at about (158, 905) with a radius of 120 in picture pixels.
    const place = () => {
      const w = window.innerWidth, h = window.innerHeight;
      const s = Math.max(w / 1920, h / 1080);
      const top = (h - 1080 * s) * 0.9;
      setBox({ left: (158 - 120) * s, top: (905 - 120) * s + top, size: 240 * s });
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, []);
  return (
    <>
      {box && (
        <button
          type="button"
          aria-label="Staff sign-in"
          onClick={() => setOpen(true)}
          style={{ left: box.left, top: box.top, width: box.size, height: box.size }}
          className="absolute z-30 cursor-pointer rounded-full bg-transparent outline-none focus-visible:ring-2 focus-visible:ring-gold-soft"
        />
      )}
      {open && <SignInDialog onClose={() => setOpen(false)} />}
    </>
  );
}
