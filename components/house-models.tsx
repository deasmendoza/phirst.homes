import { useEffect, useMemo, useRef, useState } from 'react';
import { ROUTE_EVENT } from '@/components/book-viewing';
import { SectionSeam } from '@/components/ui/section-seam';
import SneakerProductHero, { type SneakerVariant } from '@/components/ui/sneaker-product-hero';
import { HOUSES, houseFromPath, housePath, houseStats, photoGroups, polaroidPhoto, specLines, type House, type HouseStats } from '@/lib/house-models';
import { loadInventory, type Unit } from '@/lib/inventory';

// The component reads these three colours; the site is dark, so they are set for dark here.
// Brand gold is the tint and the accent for every house.
const GOLD = '#f2b63c';
const THEME = {
  ['--color-foreground' as string]: '#ffffff',
  ['--color-background' as string]: '#05070d',
  ['--color-muted-foreground' as string]: 'rgba(255,255,255,0.7)',
};

const peso = new Intl.NumberFormat('en-PH', { maximumFractionDigits: 0 });
const money = (n: number | null | undefined) => (n == null ? '—' : `₱${peso.format(Math.round(n))}`);
const list = (items: string[]) => items.join(', ');

/** The left-hand text: the specs, then a labelled line for where the model is sold. */
function copy(h: House, stats: HouseStats | null | undefined): { description: string; extra?: { label: string; text?: string } } {
  if (h.status === 'soon') {
    return { description: 'Details will be announced soon.', extra: { label: 'COMING SOON IN', text: stats ? list(stats.provinces) : undefined } };
  }
  const description = specLines(h).join('\n');
  if (h.status === 'soldout') return { description, extra: { label: 'SOLD OUT' } };
  return { description, extra: stats ? { label: 'AVAILABLE IN', text: list(stats.provinces) } : undefined };
}

// The 3D-model pictures are kept (public/assets/img/models/3d); switch this to true to show them again.
const USE_3D = false;

function toVariant(h: House, stats: HouseStats | null | undefined): SneakerVariant {
  return {
    name: h.name,
    swatch: GOLD,
    tint: GOLD,
    // The polaroid shows the night photo of the house; a house with no photo yet (Aurora) stands on the ground as a cut-out.
    src: USE_3D ? h.model3d : (polaroidPhoto(h) ?? `/assets/img/models/${h.id}.webp`),
    cover: !USE_3D && polaroidPhoto(h) !== null,
    groups: photoGroups(h),
    eyebrow: 'HOUSE SPECS',
    title: '',
    ...copy(h, stats),
  };
}

function Prices({ house, stats }: { house: House; stats: HouseStats | null | undefined }) {
  const cols = stats?.columns ?? [{ label: '', tcp: null as number | null, fee: null as number | null, monthly: null as number | null }];
  const rows: [string, (c: (typeof cols)[number]) => number | null][] = [
    ['TCP starts at', (c) => c.tcp],
    ['Reservation fee', (c) => c.fee],
    ['Monthly DP', (c) => c.monthly],
  ];
  const named = cols.length > 1;
  return (
    <div className="min-h-[14.5cqw]">
      <span className="snp-label">PRICE SNAPSHOT</span>
      {house.status === 'available' ? (
        <div className="mt-[1.6cqw]">
          <div
            className="grid items-baseline gap-x-[1.2cqw] gap-y-[0.9cqw] text-[max(11px,1.1cqw)]"
            style={{ gridTemplateColumns: `auto repeat(${cols.length}, minmax(0, 1fr))` }}
          >
            {named && (
              <>
                <span />
                {cols.map((c) => (
                  <span key={c.label} className="text-right text-[max(10px,0.95cqw)] font-semibold uppercase tracking-[0.12em] text-gold">
                    {c.label}
                  </span>
                ))}
              </>
            )}
            {rows.map(([label, get]) => (
              <div key={label} className="contents">
                <span className="snp-label !text-[max(11px,1.05cqw)]">{label}</span>
                {cols.map((c) => (
                  <span key={c.label} className="text-right font-semibold tabular-nums">
                    {money(get(c))}
                  </span>
                ))}
              </div>
            ))}
          </div>
          <p className="mt-[1.2cqw] text-[max(10px,0.9cqw)] leading-snug text-white/55">Monthly DP: 10% downpayment in 12 months, bank financing.</p>
        </div>
      ) : (
        <p className="mt-[1.6cqw] text-[max(11px,1.1cqw)] italic text-white/70">
          {house.status === 'soon' ? 'Prices will be announced soon.' : 'Currently sold out.'}
        </p>
      )}
    </div>
  );
}

export function HouseModels() {
  const [units, setUnits] = useState<Unit[] | null>(null);
  // /house-models/calista opens with Calista showing; picking a house puts its address in the bar.
  const [first] = useState(() => houseFromPath(location.pathname) ?? 0);
  const selectRef = useRef<((i: number) => void) | null>(null);

  useEffect(() => {
    // A link to /house-models/amani, or Back/Forward, shows that house.
    const sync = () => {
      const i = houseFromPath(location.pathname);
      if (i != null) selectRef.current?.(i);
    };
    window.addEventListener(ROUTE_EVENT, sync);
    window.addEventListener('popstate', sync);
    return () => {
      window.removeEventListener(ROUTE_EVENT, sync);
      window.removeEventListener('popstate', sync);
    };
  }, []);

  useEffect(() => {
    const ctl = new AbortController();
    loadInventory(ctl.signal)
      .then((inv) => setUnits(inv.units))
      .catch(() => setUnits([]));
    return () => ctl.abort();
  }, []);

  const stats = useMemo(() => new Map(HOUSES.map((h) => [h.name, units ? houseStats(h, units) : undefined])), [units]);
  const variants = useMemo(() => HOUSES.map((h) => toVariant(h, stats.get(h.name))), [stats]);

  return (
    <div id="house-models" className="relative isolate">
      <SectionSeam />
      <SneakerProductHero
        mode="listing"
        variants={variants}
        defaultVariant={first}
        accent={GOLD}
        accentText="#171c3a"
        wordSize={5.5}
        frame="polaroid"
        style={THEME}
        loupe={false}
        renderAside={({ active, select }) => {
          selectRef.current = select;
          return (
          <>
            <Prices house={HOUSES[active]} stats={stats.get(HOUSES[active].name)} />
            <span className="snp-label mt-[2.6cqw] block">HOUSE MODEL</span>
            <div className="snp-chips" role="group" aria-label="House model">
              {HOUSES.map((h, i) => (
                <button key={h.name} type="button" className="snp-chip" aria-pressed={i === active} onClick={() => {
                    select(i);
                    if (location.pathname !== housePath(h)) history.replaceState(null, '', housePath(h) + location.search);
                  }}>
                  {h.name}
                </button>
              ))}
            </div>
          </>
          );
        }}
      />
    </div>
  );
}
