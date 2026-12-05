import { useId, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, FormEvent, PropsWithChildren, ReactNode } from 'react';

/* -----------------------------------------------------------------------------
 * Glass sign-in card (adapted from the "Vesper" glass auth component) in the PHirst
 * black and gold. One mode only: sign in with a username and a password.
 * The caller decides what happens on submit: throw an Error to show a message.
 * -------------------------------------------------------------------------- */

export interface GlassSignInProps {
  /** Pointer tilt from 0 (flat) to 1 (full travel). */
  tiltStrength?: number;
  /** Pointer-driven glass highlights, from 0 to 1. */
  glareStrength?: number;
  /** The logo picture shown at the top. */
  logoSrc: string;
  logoName: string;
  /** Starting value of the username box (a remembered one). */
  initialUsername?: string;
  /** Throw an Error to show its message under the form. */
  onSubmit: (request: { username: string; password: string; remember: boolean }) => Promise<void>;
}

/* ---------- Pointer tilt ---------- */

const poseProperties = ['--vg-pitch', '--vg-yaw', '--vg-light-x', '--vg-light-y', '--vg-light-pitch', '--vg-light-yaw'];
const clamp01 = (v: number) => (Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0);

function TiltStage({ children, tiltStrength = 0.7, glareStrength = 0.75 }: PropsWithChildren<{ tiltStrength?: number; glareStrength?: number }>) {
  const ref = useRef<HTMLDivElement>(null);
  const lastPoint = useRef<{ x: number; y: number } | null>(null);
  const tilt = clamp01(tiltStrength);
  const glare = clamp01(glareStrength);

  useLayoutEffect(() => {
    const stage = ref.current!;
    let frame = 0;
    const reset = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      lastPoint.current = null;
      for (const name of poseProperties) stage.style.removeProperty(name);
    };
    const canFollow = window.matchMedia('(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)');
    const draw = () => {
      frame = 0;
      const point = lastPoint.current;
      if (!point) return;
      const rect = stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const u = Math.max(0, Math.min(1, (point.x - rect.left) / rect.width));
      const v = Math.max(0, Math.min(1, (point.y - rect.top) / rect.height));
      const pitch = (0.5 - v) * 18;
      const yaw = (u - 0.5) * 26;
      stage.style.setProperty('--vg-pitch', (pitch * tilt).toFixed(2) + 'deg');
      stage.style.setProperty('--vg-yaw', (yaw * tilt).toFixed(2) + 'deg');
      stage.style.setProperty('--vg-light-pitch', (pitch * glare).toFixed(2) + 'deg');
      stage.style.setProperty('--vg-light-yaw', (yaw * glare).toFixed(2) + 'deg');
      stage.style.setProperty('--vg-light-x', (27 + (u * 100 - 27) * glare).toFixed(1) + '%');
      stage.style.setProperty('--vg-light-y', (33 + (v * 100 - 33) * glare).toFixed(1) + '%');
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType === 'touch' || !canFollow.matches) return reset();
      lastPoint.current = { x: event.clientX, y: event.clientY };
      if (!frame) frame = requestAnimationFrame(draw);
    };
    stage.addEventListener('pointermove', move);
    stage.addEventListener('pointerleave', reset);
    stage.addEventListener('pointercancel', reset);
    window.addEventListener('blur', reset);
    return () => {
      cancelAnimationFrame(frame);
      stage.removeEventListener('pointermove', move);
      stage.removeEventListener('pointerleave', reset);
      stage.removeEventListener('pointercancel', reset);
      window.removeEventListener('blur', reset);
    };
  }, [tilt, glare]);

  return <div className="vg-stage" ref={ref} style={{ '--vg-glare-strength': glare } as CSSProperties}>{children}</div>;
}

/* ---------- Glass shape: a rounded card with two cut corners ---------- */

function lensPath(w: number, h: number, cut: number, inset = 1) {
  const x = w - inset, y = h - inset;
  const radius = Math.max(4, 25 - inset);
  const bevel = 7;
  const notch = cut + inset * (Math.SQRT2 - 1);
  return [
    `M ${notch + bevel} ${inset}`, `H ${x - radius}`, `Q ${x} ${inset} ${x} ${inset + radius}`,
    `V ${h - notch - bevel}`, `Q ${x} ${h - notch} ${x - bevel} ${h - notch + bevel}`,
    `L ${w - notch + bevel} ${y - bevel}`, `Q ${w - notch} ${y} ${w - notch - bevel} ${y}`,
    `H ${inset + radius}`, `Q ${inset} ${y} ${inset} ${y - radius}`,
    `V ${notch + bevel}`, `Q ${inset} ${notch} ${inset + bevel} ${notch - bevel}`,
    `L ${notch - bevel} ${inset + bevel}`, `Q ${notch} ${inset} ${notch + bevel} ${inset} Z`,
  ].join(' ');
}

const fragment = 'M 17 2 H 47 Q 56 2 49 9 L 10 48 Q 2 56 2 46 V 18 Q 2 2 17 2 Z';

function GlassOptics() {
  const ref = useRef<HTMLDivElement>(null);
  const id = 'vesper-' + useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const [[width, height], setSize] = useState([450, 540]);
  useLayoutEffect(() => {
    const element = ref.current!;
    const measure = () => {
      const w = element.clientWidth, h = element.clientHeight;
      setSize((previous) => (previous[0] === w && previous[1] === h ? previous : [w, h]));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const cut = Math.min(69, width * 0.155);
  const perimeter = lensPath(width, height, cut);
  const bevel = Math.min(14, width * 0.029);
  const innerEdge = lensPath(width, height, cut, bevel);
  const lensEdge = perimeter + ' ' + innerEdge;
  return (
    <div className="vg-optics" ref={ref} aria-hidden="true" style={{ '--vg-shard-size': cut - 6 + 'px' } as CSSProperties}>
      <svg className="vg-defs" width="0" height="0" focusable="false">
        <defs>
          <clipPath id={id + '-shape'}><path d={perimeter} /></clipPath>
          <clipPath id={id + '-core'}><path d={innerEdge} /></clipPath>
          <clipPath id={id + '-edge'}><path d={lensEdge} clipRule="evenodd" /></clipPath>
          <filter id={id + '-bend'} x="-12%" y="-12%" width="124%" height="124%" colorInterpolationFilters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency=".011 .016" numOctaves="2" seed="7" result="surface" />
            <feDisplacementMap in="SourceGraphic" in2="surface" scale="46" xChannelSelector="R" yChannelSelector="G" />
          </filter>
          <linearGradient id={id + '-rim'} x1="0" y1="0" x2="1" y2="1" gradientUnits="objectBoundingBox">
            <stop stopColor="#ffeebf" stopOpacity=".95" /><stop offset=".15" stopColor="#e9c46d" stopOpacity=".64" />
            <stop offset=".37" stopColor="#8a6a2a" stopOpacity=".24" /><stop offset=".52" stopColor="#ffe3a0" stopOpacity=".74" />
            <stop offset=".68" stopColor="#6b5120" stopOpacity=".14" /><stop offset=".87" stopColor="#f2b63c" stopOpacity=".65" />
            <stop offset="1" stopColor="#ffeebf" stopOpacity=".95" />
          </linearGradient>
          <linearGradient id={id + '-gem'} x1=".08" y1="0" x2=".86" y2="1" gradientUnits="objectBoundingBox">
            <stop stopColor="#ffeebf" stopOpacity=".42" /><stop offset=".17" stopColor="#f2c566" stopOpacity=".29" />
            <stop offset=".41" stopColor="#4a3510" stopOpacity=".45" /><stop offset=".70" stopColor="#c2933a" stopOpacity=".22" />
            <stop offset=".84" stopColor="#ffe3a0" stopOpacity=".80" /><stop offset="1" stopColor="#ffeebf" stopOpacity=".36" />
          </linearGradient>
        </defs>
      </svg>
      <svg className="vg-back-rim" width="100%" height="100%" focusable="false">
        <path d={perimeter} fill="none" stroke="#050505" strokeWidth="3.2" />
        <path d={perimeter} fill="none" stroke={`url(#${id}-rim)`} strokeWidth="1" opacity=".65" />
      </svg>
      <div className="vg-shell" style={{ clipPath: `url(#${id}-core)` }} />
      <div className="vg-bent-light" style={{ clipPath: `url(#${id}-edge)`, backdropFilter: `url(#${id}-bend)` }} />
      <svg className="vg-glaze" width="100%" height="100%" focusable="false">
        <path d={perimeter} fill={`url(#${id}-gem)`} opacity=".21" />
        <path d={lensEdge} fillRule="evenodd" fill={`url(#${id}-gem)`} opacity=".48" />
        <path className="vg-bevel-glint" d={lensPath(width, height, cut, bevel * 0.34)} fill="none" stroke={`url(#${id}-rim)`} strokeWidth={bevel * 0.28} opacity=".48" />
      </svg>
      <div className="vg-face" style={{ clipPath: `url(#${id}-shape)` }}>
        <div className="vg-reflections" />
      </div>
      <div className="vg-refraction" style={{ clipPath: `url(#${id}-edge)` }} />
      <svg className="vg-rim" width="100%" height="100%" focusable="false">
        <path d={perimeter} fill="none" stroke={`url(#${id}-rim)`} strokeWidth="1.45" />
        <path d={innerEdge} fill="none" stroke={`url(#${id}-rim)`} strokeOpacity=".34" strokeWidth=".8" />
      </svg>
      {(['tl', 'br'] as const).map((corner) => (
        <div key={corner} className={`vg-shard vg-shard--${corner}`}>
          <svg viewBox="0 0 56 56" focusable="false">
            <path d={fragment} fill={`url(#${id}-gem)`} stroke={`url(#${id}-rim)`} strokeWidth="1.25" />
            <path d="M 6 35 V 18 Q 6 6 18 6 H 34" fill="none" stroke="#fff3d1" strokeOpacity=".37" strokeWidth=".75" />
          </svg>
        </div>
      ))}
    </div>
  );
}

/* ---------- Form pieces ---------- */

const icons = {
  person: <><circle cx="12" cy="8" r="3.5" /><path d="M4.5 20v-1.3c0-3 3.4-5.4 7.5-5.4s7.5 2.4 7.5 5.4V20" /></>,
  lock: <><rect x="4.5" y="10" width="15" height="11" rx="3" /><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 4v3" /></>,
  eye: <><path d="M2 12s3.4-6.4 10-6.4S22 12 22 12s-3.4 6.4-10 6.4S2 12 2 12Z" /><circle cx="12" cy="12" r="2.5" /></>,
  eyeOff: <><path d="m3 3 18 18M9.6 5.9A12 12 0 0 1 12 5.6c6.6 0 10 6.4 10 6.4a16 16 0 0 1-3.1 3.8M6.1 7A17.4 17.4 0 0 0 2 12s3.4 6.4 10 6.4a11.6 11.6 0 0 0 5.1-1.3" /></>,
  arrow: <path d="M4 12h15m-6-6 6 6-6 6" />,
} satisfies Record<string, ReactNode>;

function Icon({ name }: { name: keyof typeof icons }) {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
      {icons[name]}
    </svg>
  );
}

type FieldProps = {
  label: string;
  icon: 'person' | 'lock';
  name: string;
  type?: 'text' | 'password';
  autoComplete: string;
  placeholder: string;
  disabled: boolean;
  value: string;
  onChange: (value: string) => void;
};

function Field({ label, icon, type = 'text', value, onChange, ...input }: FieldProps) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const secret = type === 'password';
  return (
    <div className="vg-field">
      <label className="vg-label" htmlFor={id}>{label}</label>
      <span className="vg-input-wrap">
        <Icon name={icon} />
        <input
          id={id}
          {...input}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          required
          autoCapitalize="off"
          spellCheck={false}
          type={secret && visible ? 'text' : type}
        />
        {secret && (
          <button type="button" className="vg-eye" aria-label={`${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`} aria-controls={id} disabled={input.disabled} onClick={() => setVisible(!visible)}>
            <Icon name={visible ? 'eyeOff' : 'eye'} />
          </button>
        )}
      </span>
    </div>
  );
}

type Notice = { text: string; isError: boolean } | null;

export function GlassSignIn({ tiltStrength, glareStrength, logoSrc, logoName, initialUsername = '', onSubmit }: GlassSignInProps) {
  const [username, setUsername] = useState(initialUsername);
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const titleId = useId();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setNotice(null);
    try {
      await onSubmit({ username: username.trim(), password, remember });
    } catch (error) {
      setNotice({ text: error instanceof Error && error.message ? error.message : 'Something went wrong. Please try again.', isError: true });
      setPassword('');
    } finally {
      setBusy(false);
    }
  }

  return (
    <TiltStage tiltStrength={tiltStrength} glareStrength={glareStrength}>
      <style>{glassStyles}</style>
      <section className="vg-card" aria-labelledby={titleId}>
        <GlassOptics />
        <div className="vg-viewport">
          <div className="vg-content">
            <header className="vg-head">
              <div className="vg-emblem"><img src={logoSrc} alt="" width={30} height={30} /><span>{logoName}</span></div>
              <h1 className="vg-title" id={titleId}>Welcome <em>back</em></h1>
              <p className="vg-subtitle">Sign in to your workspace.</p>
            </header>
            <form className="vg-form" aria-label="Sign in" aria-busy={busy} onSubmit={submit} onInput={() => notice && setNotice(null)}>
              <Field label="Username" icon="person" name="username" autoComplete="username" placeholder="Your username" disabled={busy} value={username} onChange={setUsername} />
              <Field label="Password" icon="lock" name="password" type="password" autoComplete="current-password" placeholder="Enter your password" disabled={busy} value={password} onChange={setPassword} />
              <div className="vg-options">
                <label className="vg-check">
                  <input type="checkbox" name="remember" checked={remember} onChange={(e) => setRemember(e.target.checked)} disabled={busy} />
                  <span>Remember me</span>
                </label>
                <button
                  type="button"
                  className="vg-text-button"
                  disabled={busy}
                  onClick={() => setNotice({ text: 'To reset your password, please contact the admin.', isError: false })}
                >
                  Forgot password?
                </button>
              </div>
              <button type="submit" className="vg-submit" disabled={busy}>
                <span>{busy ? 'One moment…' : 'Sign in'}</span><Icon name="arrow" />
              </button>
            </form>
            {notice && <p className="vg-status" role={notice.isError ? 'alert' : 'status'} data-error={notice.isError}>{notice.text}</p>}
            <div className="vg-divider"><span>or contact admin to sign up</span></div>
          </div>
        </div>
      </section>
    </TiltStage>
  );
}

export default GlassSignIn;

/* ---------- Styles: the PHirst black and gold ---------- */

const glassStyles = `
.vg-stage {
  width: min(100%, 456px);
  min-width: 0;
  color-scheme: dark;
  perspective: 920px;
  perspective-origin: center;
}
.vg-card {
  --vg-pearl: #f7f0de;
  --vg-gold: #f2b63c;
  --vg-gold-soft: #ffd77a;
  --vg-muted: #cfc3a6;
  --vg-focus: #ffd77a;
  --vg-icon: #d9b35f;
  --vg-line: #d9b35f66;
  position: relative;
  width: 100%;
  transform: rotateX(var(--vg-pitch, 0deg)) rotateY(var(--vg-yaw, 0deg));
  transform-style: preserve-3d;
  transition: transform 240ms cubic-bezier(.2,.72,.25,1);
  color: var(--vg-pearl);
  font: 400 14px/1.45 var(--font-sans, "Montserrat", "Segoe UI", sans-serif);
  -webkit-font-smoothing: antialiased;
}
.vg-card, .vg-card *, .vg-card *::before, .vg-card *::after { box-sizing: border-box; }
:where(.vg-card) :where(button, input) { font: inherit; }
.vg-card button, .vg-card label, .vg-card input { -webkit-tap-highlight-color: transparent; }
.vg-card button { cursor: pointer; }
.vg-card button:disabled { cursor: wait; }
.vg-card ::selection { color: #1e1e1e; background: #ffd77a; }

.vg-optics, .vg-back-rim, .vg-bent-light, .vg-shell, .vg-glaze, .vg-face, .vg-refraction, .vg-rim { position: absolute; inset: 0; pointer-events: none; }
.vg-optics { transform-style: preserve-3d; }
.vg-back-rim { transform: translateZ(-9px); overflow: visible; }
.vg-bevel-glint { filter: blur(1.4px); }
.vg-defs { position: absolute; }
.vg-shell {
  background:
    radial-gradient(ellipse at 51% 48%, #0a0a0acc, transparent 79%),
    linear-gradient(125deg, #3a2c1038, #14100a8c 44%, #0a0a0a88 72%, #3a2c1030);
  -webkit-backdrop-filter: blur(6px) saturate(115%);
  backdrop-filter: blur(6px) saturate(115%);
}
.vg-face { overflow: hidden; }
.vg-reflections {
  position: absolute; inset: 0;
  opacity: var(--vg-glare-strength, 1);
  mask-image: radial-gradient(ellipse 55% 65% at 50% 49%, #0006 12%, #000a 61%, #000 99%);
}
.vg-reflections::before, .vg-reflections::after {
  content: ""; position: absolute; inset: -27%;
  transition: transform 240ms cubic-bezier(.2,.72,.25,1);
}
.vg-reflections::before {
  background:
    radial-gradient(ellipse 92% 113% at 3% -10%, transparent 55%, #c2933a22 58%, #f2c56647 61.2%, #fff0c880 62.3%, #e9c46d39 62.8%, #2a200c28 63.8%, transparent 68%),
    linear-gradient(118deg, transparent 24%, #d9b35f21 30%, #fff0c83b 34.3%, #4a351010 34.8%, transparent 42%);
  transform: translate(calc((50% - var(--vg-light-x, 27%)) * .41), calc((50% - var(--vg-light-y, 33%)) * .23)) rotate(calc(var(--vg-light-yaw, 0deg) * -.34));
}
.vg-reflections::after {
  background: radial-gradient(ellipse 94% 77% at 103% 110%, transparent 54%, #1a120638 58.5%, #d9a94a3d 60.2%, #ffe8aa62 60.8%, #b8943c21 62.3%, transparent 65.5%);
  transform: translate(calc((var(--vg-light-x, 27%) - 50%) * .28), calc((var(--vg-light-y, 33%) - 50%) * .18)) rotate(calc(var(--vg-light-pitch, 0deg) * .45));
}
.vg-refraction {
  opacity: var(--vg-glare-strength, 1);
  background:
    radial-gradient(ellipse 47% 34% at var(--vg-light-x, 27%) var(--vg-light-y, 33%), #fff1c855, #e9c46d22 47%, transparent 100%),
    radial-gradient(ellipse 40% 29% at calc(100% - var(--vg-light-x, 27%)) calc(100% - var(--vg-light-y, 33%)), #f2c5662e, transparent),
    linear-gradient(125deg, #ffeebf10, #1a120629 43%, #ffeebf10 83%, transparent);
}
.vg-shard {
  position: absolute;
  translate: 0 0 8px;
  width: var(--vg-shard-size);
  height: var(--vg-shard-size);
  filter: drop-shadow(0 3px 7px #00000080);
}
.vg-shard svg { display: block; width: 100%; height: 100%; }
.vg-shard--tl { left: 0; top: 0; }
.vg-shard--br { right: 0; bottom: 0; }
.vg-shard--br svg { transform: rotate(180deg); }

.vg-viewport { position: relative; isolation: isolate; transform: translateZ(.02px); }
.vg-content { padding: 33px 39px 32px; }
.vg-head { text-align: center; margin: 0 0 24px; }
.vg-emblem { display: inline-flex; align-items: center; justify-content: center; gap: 9px; color: var(--vg-gold-soft); margin: 0 0 15px; }
.vg-emblem img { width: 30px; height: 30px; border-radius: 9999px; }
.vg-emblem span { font-size: 11px; font-weight: 700; letter-spacing: .27em; text-transform: uppercase; }
.vg-title {
  margin: 0;
  font: 500 clamp(40px, 6vw, 52px)/1.05 var(--font-serif, "Playfair Display", Georgia, serif);
  letter-spacing: -.02em;
  text-wrap: balance;
}
.vg-title em { font-weight: 500; font-style: italic; color: var(--vg-gold); }
.vg-subtitle { margin: 8px 0 0; color: var(--vg-muted); font-size: 13px; }
.vg-form { display: grid; gap: 14px; }
.vg-field { display: grid; min-width: 0; gap: 6px; }
.vg-label { color: var(--vg-pearl); font-size: 12px; font-weight: 600; }
.vg-input-wrap {
  min-width: 0; display: flex; align-items: center; position: relative;
  color: var(--vg-icon);
  border: 1px solid var(--vg-line);
  border-top-color: #d9b35f88;
  border-radius: 10px;
  background: #0b0b0b99;
  box-shadow: inset 0 1px 3px #00000066, 0 1px #ffe3a010;
  transition: border-color 160ms, background-color 160ms, box-shadow 160ms;
}
.vg-input-wrap:focus-within { border-color: var(--vg-focus); background-color: #15110abb; box-shadow: 0 0 0 3px #f2b63c33; }
.vg-input-wrap > svg { flex: none; width: 16px; height: 16px; margin-left: 13px; }
.vg-input-wrap input {
  width: 100%; min-width: 0; height: 42px;
  border: 0; border-radius: inherit; outline: none;
  color: var(--vg-pearl); background: transparent;
  padding: 0 11px 0 10px; caret-color: var(--vg-gold);
  font-size: 14px;
}
.vg-card input::placeholder { color: #a3987f; opacity: 1; }
.vg-card input::-ms-reveal { display: none; }
.vg-card input:-webkit-autofill { -webkit-text-fill-color: var(--vg-pearl); box-shadow: 0 0 0 60px #17130b inset; }
.vg-eye { flex-shrink: 0; align-self: stretch; display: grid; place-items: center; width: 38px; padding: 0; border: none; border-radius: 7px; color: var(--vg-icon); background: transparent; }
.vg-eye svg { width: 16px; height: 16px; }
.vg-eye:hover { color: var(--vg-gold-soft); }
.vg-options { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 2px 8px; margin: -5px 0 -4px; font-size: 12px; }
.vg-check { min-height: 30px; display: inline-flex; align-items: center; gap: 8px; color: var(--vg-pearl); cursor: pointer; }
.vg-check input { flex-shrink: 0; appearance: none; width: 15px; height: 15px; margin: 0; border: 1px solid #d9b35fa8; border-radius: 4px; background-color: #0b0b0b; cursor: pointer; }
.vg-check input:checked {
  background: #f2b63c url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='m3.8 8 2.6 2.6 5.8-5.8' fill='none' stroke='%231e1e1e' stroke-width='1.7' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center / 14px;
}
.vg-text-button { padding: 5px 0; border: none; border-radius: 2px; font-size: inherit; font-weight: 600; color: var(--vg-gold-soft); background: transparent; text-underline-offset: 3px; }
.vg-text-button:hover { color: #fff1c8; text-decoration: underline; }
.vg-submit {
  position: relative; display: flex; align-items: center; justify-content: center; gap: 10px;
  min-height: 46px; padding: 9px 18px; overflow: hidden;
  border: 1px solid #f6d58a; border-radius: 11px;
  color: #1e1e1e; font-weight: 700;
  background: linear-gradient(100deg, #c2933a 0%, #ecca7c 42%, #e3bb63 62%, #c79a3f 100%);
  box-shadow: inset 0 1px 1px #fff3d1b0, inset 0 -2px 3px #7a5a1a55, 0 3px 14px #f2b63c33, 0 6px 17px #00000066;
  transition: transform 120ms ease-out, filter 150ms ease-out;
}
.vg-submit:disabled { opacity: .7; }
.vg-submit svg { width: 16px; height: 16px; transition: transform 180ms; }
.vg-submit::before { content: ""; position: absolute; pointer-events: none; inset: 0; background: linear-gradient(109deg, transparent 22%, #ffffff55 45%, transparent 66%); transform: translateX(-80%); transition: transform 500ms ease-out; }
.vg-submit:hover::before { transform: translateX(80%); }
.vg-submit:hover svg { transform: translateX(2px); }
.vg-submit:active, .vg-text-button:active { transform: scale(.98); }
.vg-divider { display: flex; align-items: center; gap: 12px; margin: 20px 0 0; color: var(--vg-muted); }
.vg-divider span { font-size: 10px; text-transform: uppercase; letter-spacing: .12em; white-space: nowrap; }
.vg-divider::before, .vg-divider::after { content: ""; flex: 1; height: 1px; background: linear-gradient(90deg, transparent, var(--vg-line)); }
.vg-divider::after { transform: rotate(180deg); }
.vg-card :is(button, input[type=checkbox]):focus-visible { outline: 2px solid var(--vg-focus); outline-offset: 3px; }
.vg-status { padding: 9px 12px; margin: 12px 0 0; border-left: 2px solid var(--vg-gold); color: var(--vg-pearl); font-size: 12px; background: #f2b63c12; }
.vg-status[data-error=true] { border-color: #ff9c8f; color: #ffb4aa; }

@media (max-width: 520px) {
  .vg-content { padding: 30px clamp(20px, 6.1vw, 30px) 27px; }
  .vg-input-wrap input { font-size: 16px; }
}
@media (hover: none) { .vg-card { transform: none; } }
@media (prefers-reduced-motion: reduce) {
  .vg-card { transform: none; transition: none; }
  .vg-shard { translate: none; }
  .vg-back-rim { transform: none; }
  .vg-card *, .vg-card *::before, .vg-card *::after { animation: none !important; transition: none !important; }
}
@media (forced-colors: active) {
  .vg-card { transform: none; border: 1px solid CanvasText; background: Canvas; color: CanvasText; }
  .vg-optics { display: none; }
  .vg-card .vg-check input { appearance: auto; }
  .vg-card :is(.vg-input-wrap, .vg-submit) { border: 1px solid ButtonText; }
}
`;
