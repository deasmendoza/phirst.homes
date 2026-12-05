import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { toBlob } from 'html-to-image';
import type { Line, Loan, Schedule } from '@/lib/compute';

// The Sample Computation Sheet: one landscape A4 page (1754 x 1240 px, 150 dpi), the design the
// owner approved on 29 Nov 2026. It is drawn as a page at full size, shown scaled to fit, and also
// turned into a PNG: the PNG is laid invisibly over the page so right-click Save / Copy image works,
// and the Copy image / Save PNG buttons use the same picture. All figures come from lib/compute.ts.

export const SHEET_W = 1754;
export const SHEET_H = 1240;
const LOGO = '/assets/img/ph-badge-512.png';

// The pictures on the sheet are handed to it as data (PNG / JPEG), already decoded. Without this
// some browsers take the PNG before the pictures are in and leave blank boxes (owner, 29 Nov 2026).
const inlined = new Map<string, Promise<string>>();
function inline(src: string, type: 'image/png' | 'image/jpeg'): Promise<string> {
  let p = inlined.get(src);
  if (!p) {
    p = new Promise<string>((resolve) => {
      const img = new Image();
      img.onload = () => {
        try {
          const c = document.createElement('canvas');
          c.width = img.naturalWidth;
          c.height = img.naturalHeight;
          const ctx = c.getContext('2d')!;
          if (type === 'image/jpeg') {
            ctx.fillStyle = '#141414';
            ctx.fillRect(0, 0, c.width, c.height);
          }
          ctx.drawImage(img, 0, 0);
          resolve(c.toDataURL(type, 0.9));
        } catch {
          resolve(src);
        }
      };
      img.onerror = () => resolve(src);
      img.src = src;
    });
    inlined.set(src, p);
  }
  return p;
}

export interface SheetData {
  project: string;
  phase: string;
  block: string;
  lot: string;
  lotArea: number | null;
  floorArea: number | null;
  model: string;
  turnover: string | null;
  picture: string | null;
  /** Single detached houses: a portrait picture, so the whole house shows (not just the roof). */
  pictureTall?: boolean;
  termLabel: string;
  financingLabel: string;
  asOf: string | null;
  tcp: number;
  discount: number;
  discountLabel: string;
  beforeVat: number;
  vat: number;
  net: number;
  rf: number;
  schedule: Schedule;
  isCash: boolean;
  balance: number;
  /** Every "years to pay" offered for the financing, with its amortization; the chosen one is lit. */
  loans: { years: number; loan: Loan }[];
  years: number | null;
}

const peso = new Intl.NumberFormat('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const money = (n: number) => `₱${peso.format(n)}`;
const pct = (n: number) => `${+(n * 100).toFixed(2)}%`;
const ordinal = (n: number) => {
  const s = n % 100 >= 11 && n % 100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10] ?? 'th';
  return `${n}${s}`;
};

/** The payment lines in order: reservation fee, spot payments, each month, the last one, the rest. */
function payments(d: SheetData): { label: string; amount: number; note?: string; bold?: boolean }[] {
  const s = d.schedule;
  const rows: { label: string; amount: number; note?: string; bold?: boolean }[] = [{ label: 'Reservation Fee', amount: d.rf, bold: true }];
  s.spots.forEach((l: Line) => rows.push({ label: l.label, amount: l.amount }));
  if (s.monthly) {
    const word = d.isCash ? 'Month Payment' : 'Month Downpayment';
    // Long cash terms (23 or 34 months) are one line, so the page stays one page.
    if (s.monthly.count > 14) rows.push({ label: `Monthly Payment × ${s.monthly.count} months`, amount: s.monthly.amount, note: 'each' });
    else for (let i = 1; i <= s.monthly.count; i++) rows.push({ label: `${ordinal(i)} ${word}`, amount: s.monthly.amount });
  }
  if (s.last) rows.push({ label: s.last.label, amount: s.last.amount });
  s.extra.forEach((l: Line) => rows.push({ label: l.label, amount: l.amount }));
  return rows;
}

const CSS = `
.cs{width:${SHEET_W}px;height:${SHEET_H}px;position:relative;overflow:hidden;background:#fff;color:#181818;font-family:Montserrat,"Segoe UI",Arial,sans-serif;text-align:left;line-height:1.25}
.cs *{box-sizing:border-box;margin:0;padding:0}
.cs-wm{position:absolute;left:50%;top:55%;width:620px;transform:translate(-50%,-50%);opacity:.05}
.cs-head{display:flex;align-items:center;gap:26px;background:#141414;color:#fff;padding:32px 60px;border-bottom:6px solid #f2b63c}
.cs-head img{width:88px;height:88px}
.cs-title{font-family:"Playfair Display",Georgia,serif;font-size:44px;font-weight:600;letter-spacing:.02em}
.cs-sub{font-size:17px;color:#f0d48a;margin-top:6px;letter-spacing:.08em}
.cs-hr{margin-left:auto;text-align:right;font-size:16px;line-height:1.6;color:#dfe3ee}
.cs-tag{display:inline-block;background:#f2b63c;color:#14100a;font-weight:800;border-radius:999px;padding:6px 18px;font-size:16px;margin-bottom:6px}
.cs-wrap{padding:28px 60px 0}
.cs-unit{display:flex;align-items:stretch;border:1.5px solid #e4dccb;border-radius:14px;overflow:hidden;background:#fbf8f1;height:122px}
.cs-pic{width:230px;height:100%;flex:none;object-fit:cover;background:#141414}
.cs-unit.tall{height:150px}
.cs-unit.tall .cs-pic{width:120px;object-position:center bottom}
.cs-cell{flex:1;padding:0 18px;border-left:1px solid #e4dccb;display:flex;flex-direction:column;justify-content:center;min-width:0}
.cs-cell.wide{flex:1.7}
.cs-lbl{font-size:13px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#8a7a55}
.cs-val{font-size:22px;font-weight:700;margin-top:6px}
.cs-pbl{flex:1.6;display:flex;border-left:1px solid #e4dccb}
.cs-pbl>div{flex:1;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;padding:0 8px}
.cs-pbl>div+div{border-left:1px dashed #e4dccb}
.cs-cols{display:grid;grid-template-columns:1fr 1fr;gap:40px;margin-top:30px}
.cs-h{font-size:17px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:#141414;display:flex;align-items:center;gap:10px;margin-bottom:12px}
.cs-h:before{content:"";width:6px;height:20px;background:#f2b63c;border-radius:3px}
.cs-box{border:1.5px solid #e4dccb;border-radius:12px;overflow:hidden}
.cs-row{display:flex;justify-content:space-between;gap:16px;padding:10px 16px;font-size:18px}
.cs-row b,.cs-r{font-variant-numeric:tabular-nums;font-weight:600;text-align:right;white-space:nowrap}
.cs-ind{padding-left:34px;color:#555}
.cs-sum{background:#f3ecdc;font-weight:700}
.cs-tot{background:#141414;color:#fff;font-weight:700;font-size:19px}
.cs-hi{background:#f0d48a;font-weight:800;font-size:20px}
.cs-hi b{font-weight:800}
.cs-note{font-size:13px;color:#a2652a;margin:8px 4px 0}
.cs-grey{color:#666}
.cs-sched .cs-row{padding:var(--cs-pad,9px) 16px;font-size:18px}
.cs-sched .cs-row:nth-child(even){background:#fbf8f1}
.cs-sched .cs-row.cs-tot{background:#141414}
.cs-amort{display:grid;gap:12px;margin-top:2px}
.cs-amort>div{border:1.5px solid #e4dccb;border-radius:12px;padding:14px 16px;background:#fbf8f1}
.cs-amort>div.on{background:#f0d48a;border-color:#e2b851}
.cs-y{font-size:15px;font-weight:700;color:#8a7a55}
.cs-amort>div.on .cs-y{color:#5a4210}
.cs-m{font-size:var(--cs-m,30px);font-weight:800;margin-top:4px;font-variant-numeric:tabular-nums;white-space:nowrap}
.cs-mri{font-size:13px;color:#555;margin-top:2px}
.cs-foot{position:absolute;left:60px;right:60px;bottom:26px;display:flex;justify-content:space-between;align-items:flex-end;gap:30px;border-top:1.5px solid #e4dccb;padding-top:14px;font-size:14px;color:#555;line-height:1.6}
.cs-foot b{color:#141414}
`;

function Row({ className = '', children, value }: { className?: string; children: ReactNode; value: ReactNode }) {
  return (
    <div className={`cs-row ${className}`}>
      <span>{children}</span>
      <b>{value}</b>
    </div>
  );
}

/** The page itself, at full size. */
export function ComputationSheet({ data: d, prepared, logo = LOGO, picture = d.picture }: { data: SheetData; prepared: string; logo?: string; picture?: string | null }) {
  const rows = payments(d);
  const s = d.schedule;
  const many = d.loans.length;
  const dpTitle = d.isCash ? `Payment Schedule · ${d.termLabel}` : `Downpayment · ${d.termLabel} · ${money(s.total)}`;
  const pad = rows.length > 15 ? 6 : rows.length > 13 ? 8 : 10;
  return (
    <div className="cs" style={{ ['--cs-pad' as string]: `${pad}px` }}>
      <style>{CSS}</style>
      <img className="cs-wm" src={logo} alt="" />
      <div className="cs-head">
        <img src={logo} alt="" />
        <div>
          <div className="cs-title">Sample Computation Sheet</div>
          <div className="cs-sub">PHIRST.HOMES · TEAM M-BIGTIME · ACCREDITED PHIRST SALES TEAM</div>
        </div>
        <div className="cs-hr">
          <span className="cs-tag">
            {d.termLabel} · {d.financingLabel}
          </span>
          <br />
          Prepared {prepared}
          {d.asOf && (
            <>
              <br />
              Inventory as of {d.asOf}
            </>
          )}
        </div>
      </div>

      <div className="cs-wrap">
        <div className={`cs-unit${d.pictureTall ? ' tall' : ''}`}>
          {picture && <img className="cs-pic" src={picture} alt="" />}
          <div className="cs-cell wide">
            <span className="cs-lbl">Project</span>
            <span className="cs-val">{d.project}</span>
          </div>
          <div className="cs-pbl">
            {[
              ['Phase', d.phase],
              ['Block', d.block],
              ['Lot', d.lot],
            ].map(([l, v]) => (
              <div key={l}>
                <span className="cs-lbl">{l}</span>
                <span className="cs-val">{v || '–'}</span>
              </div>
            ))}
          </div>
          <div className="cs-cell">
            <span className="cs-lbl">Lot Area</span>
            <span className="cs-val">{d.lotArea != null ? `${d.lotArea} sqm` : '–'}</span>
          </div>
          <div className="cs-cell">
            <span className="cs-lbl">Floor Area</span>
            <span className="cs-val">{d.floorArea != null ? `${d.floorArea} sqm` : '–'}</span>
          </div>
          <div className="cs-cell wide">
            <span className="cs-lbl">Model</span>
            <span className="cs-val">{d.model}</span>
          </div>
          <div className="cs-cell">
            <span className="cs-lbl">Est. Turnover</span>
            <span className="cs-val">{d.turnover ?? '–'}</span>
          </div>
        </div>

        <div className="cs-cols">
          <div>
            <div className="cs-h">Price Details</div>
            <div className="cs-box">
              <Row className="cs-sum" value={money(d.tcp)}>Total Contract Price</Row>
              {d.discount > 0 ? (
                <>
                  <Row className="cs-ind" value={`− ${money(d.discount)}`}>Less: {d.discountLabel}</Row>
                  <Row className="cs-sum" value={money(d.beforeVat)}>Net Contract Price after Discount</Row>
                </>
              ) : (
                <Row className="cs-ind" value="–">Discount</Row>
              )}
              <Row className="cs-ind" value={d.vat > 0 ? money(d.vat) : '–'}>
                Value-Added Tax (VAT) 12%{d.vat > 0 ? '' : ' (not applicable)'}
              </Row>
              <Row className="cs-tot" value={money(d.net)}>Net Contract Price{d.vat > 0 ? ' after VAT' : ''}</Row>
            </div>
            {d.discount > 0 && <p className="cs-note">*Completion of requirements and payment beyond the indicated period shall be subject to reassessment of discount.</p>}

            {!d.isCash && (
              <>
                <div className="cs-h" style={{ marginTop: 24 }}>Balance</div>
                <div className="cs-box">
                  <Row className="cs-hi" value={money(d.balance)}>
                    Balance / Loanable Amount ({pct(1 - (s.dpPct ?? 0))})
                  </Row>
                </div>
              </>
            )}

            {many > 0 && (
              <>
                <div className="cs-h" style={{ marginTop: 24 }}>{d.financingLabel} Projected Monthly Amortization</div>
                <div
                  className="cs-amort"
                  style={{ gridTemplateColumns: `repeat(${many > 4 ? 3 : many}, minmax(0, 1fr))`, ['--cs-m' as string]: many === 4 ? '23px' : many > 3 ? '27px' : '30px' }}
                >
                  {d.loans.map(({ years, loan }) => (
                    <div key={years} className={years === d.years ? 'on' : ''}>
                      <div className="cs-y">{years} years to pay</div>
                      <div className="cs-m">{money(loan.total)}</div>
                      {loan.mri != null && <div className="cs-mri">incl. MRI / Fire {money(loan.mri)}</div>}
                    </div>
                  ))}
                </div>
                <p className="cs-note cs-grey">
                  Interest rate: {d.loans.map((l) => l.loan.rateNote).filter((n, i, a) => a.indexOf(n) === i).join(' / ')}. Highlighted: the years to pay chosen.
                </p>
                {d.financingLabel === 'Bank' && (
                  <p className="cs-note" style={{ fontSize: 15, fontWeight: 700 }}>
                    OFW / Seaman: bank loans are up to 15 years only, not 20 years.
                  </p>
                )}
              </>
            )}
            {d.isCash && <p className="cs-note cs-grey" style={{ marginTop: 24, fontSize: 16 }}>Cash term: there is no loan amortization. Payments follow the schedule on the right.</p>}
          </div>

          <div>
            <div className="cs-h">{dpTitle}</div>
            <div className="cs-box cs-sched">
              {rows.map((r, i) => (
                <div key={i} className="cs-row">
                  <span style={r.bold ? { fontWeight: 700 } : undefined}>{r.label}</span>
                  <b>
                    {money(r.amount)}
                    {r.note ? ` ${r.note}` : ''}
                  </b>
                </div>
              ))}
              <Row className="cs-tot" value={money(s.total)}>
                {d.isCash ? 'Total Payment' : `Total Downpayment${s.dpPct != null ? ` (${pct(s.dpPct)})` : ''}`}
              </Row>
            </div>
          </div>
        </div>
      </div>

      <div className="cs-foot">
        <div>
          Sample computation only. Prices and terms are subject to change without prior notice. Reservation fee is non-refundable and non-transferable.
          <br />
          Monthly amortization is an estimate based on indicative interest rates.
        </div>
        <div style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
          <b>phirst.homes/calculator</b>
          <br />
          Team M-BigTime · Accredited PHirst Sales Team
        </div>
      </div>
    </div>
  );
}

// The picture is drawn without the page's stylesheets, so the site fonts are handed over as data.
// Google Fonts' stylesheet cannot be read from the page, so it is fetched again and only the
// Latin files the sheet needs (the peso sign is in "latin-ext") are kept.
const FONTS_CSS = 'https://fonts.googleapis.com/css2?family=Montserrat:wght@500;600;700;800&family=Playfair+Display:wght@600&display=swap';
let fontCss: Promise<string> | null = null;
function embeddedFonts(): Promise<string> {
  fontCss ??= (async () => {
    try {
      const css = await (await fetch(FONTS_CSS)).text();
      const blocks = css.split(/(?=\/\*)/).filter((b) => /\/\* (latin|latin-ext) \*\//.test(b));
      const out = await Promise.all(
        blocks.map(async (b) => {
          const url = /url\((https:[^)]+)\)/.exec(b)?.[1];
          if (!url) return '';
          const buf = new Uint8Array(await (await fetch(url)).arrayBuffer());
          let bin = '';
          for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
          return b.replace(url, `data:font/woff2;base64,${btoa(bin)}`);
        }),
      );
      return out.join('\n');
    } catch {
      fontCss = null;
      return '';
    }
  })();
  return fontCss;
}

/** Turns the page into a PNG. */
export async function sheetPng(node: HTMLElement): Promise<Blob | null> {
  const fontEmbedCSS = await embeddedFonts();
  return toBlob(node, { width: SHEET_W, height: SHEET_H, pixelRatio: 1, backgroundColor: '#ffffff', fontEmbedCSS });
}

/**
 * The page scaled to the width it is given, with its PNG laid invisibly on top (right-click
 * Save / Copy image). `onPng` hands the latest PNG to the buttons.
 */
export function ScaledSheet({ data, prepared, onPng }: { data: SheetData; prepared: string; onPng: (png: Blob | null) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.5);
  const [url, setUrl] = useState<string | null>(null);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => setScale(el.clientWidth / SHEET_W);
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // The logo and the house picture as data, ready before the PNG is taken.
  const [assets, setAssets] = useState<{ for: string | null; logo: string; picture: string | null } | null>(null);
  useEffect(() => {
    let cancelled = false;
    Promise.all([inline(LOGO, 'image/png'), data.picture ? inline(data.picture, 'image/jpeg') : Promise.resolve(null)]).then(([logo, picture]) => {
      if (!cancelled) setAssets({ for: data.picture, logo, picture });
    });
    return () => {
      cancelled = true;
    };
  }, [data.picture]);
  const ready = assets != null && assets.for === data.picture;

  // A new picture whenever the computation changes (after fonts and images have loaded).
  const key = JSON.stringify(data) + prepared + (ready ? '1' : '0');
  useEffect(() => {
    let cancelled = false;
    let made: string | null = null;
    onPng(null);
    setUrl(null);
    if (!ready) return;
    const run = async () => {
      await document.fonts.ready;
      const node = page.current?.firstElementChild as HTMLElement | null | undefined;
      if (!node) return;
      await Promise.all([...node.querySelectorAll('img')].map((i) => i.decode().catch(() => undefined)));
      await new Promise((r) => setTimeout(r, 150));
      if (cancelled) return;
      try {
        // The first pass warms the browser up (some only draw the pictures on the second one).
        await sheetPng(node);
        if (cancelled) return;
        const blob = await sheetPng(node);
        if (cancelled || !blob) return;
        made = URL.createObjectURL(blob);
        setUrl(made);
        onPng(blob);
      } catch {
        if (!cancelled) onPng(null);
      }
    };
    run();
    return () => {
      cancelled = true;
      if (made) URL.revokeObjectURL(made);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return (
    <div ref={box} className="relative w-full overflow-hidden rounded-lg shadow-2xl shadow-black/50" style={{ height: SHEET_H * scale }}>
      <div ref={page} style={{ position: 'absolute', left: 0, top: 0, width: SHEET_W, height: SHEET_H, transform: `scale(${scale})`, transformOrigin: 'top left' }}>
        <ComputationSheet data={data} prepared={prepared} logo={ready ? assets.logo : LOGO} picture={ready ? assets.picture : data.picture} />
      </div>
      {url && (
        <a href={url} target="_blank" rel="noopener noreferrer" className="absolute inset-0 block" title="Open the full-size picture" aria-label="Open the sample computation as a picture">
          <img src={url} alt="Sample computation sheet" className="h-full w-full opacity-0" draggable={false} />
        </a>
      )}
    </div>
  );
}
