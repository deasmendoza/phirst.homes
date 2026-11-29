import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { ScaledSheet, type SheetData } from '@/components/computation-sheet';
import { Select, type Option } from '@/components/ui/select';
import { SectionSeam } from '@/components/ui/section-seam';
import { FINANCING, YEARS, loan, pagibigAvailable, price, reservationFee, termsFor, type Financing } from '@/lib/compute';
import {
  PROVINCE_ORDER,
  blockLot,
  displayTurnover,
  loadInventory,
  priceBeforeVat,
  phaseLabel,
  projectLabel,
  provinceOf,
  seriesImage,
  sortUnits,
  titleCase,
  unitKey,
  type Inventory,
  type Unit,
} from '@/lib/inventory';

const MESSENGER = 'https://m.me/marielle.medina.16';

const peso = new Intl.NumberFormat('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const money = (n: number) => `₱${peso.format(n)}`;
const termsLabel = (terms: string) => titleCase(terms).replace('Rsbs', 'RSBS').replace(' The ', ' the ');

const ICONS: Record<string, ReactNode> = {
  pin: <><path d="M12 21s-7-6.1-7-11.5a7 7 0 0 1 14 0C19 14.9 12 21 12 21Z" /><circle cx="12" cy="9.5" r="2.5" /></>,
  home: <path d="M3 11.5 12 4l9 7.5M5.5 10v9.5h13V10M10 19.5v-5h4v5" />,
  layers: <path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5" />,
  card: <><rect x="3" y="5.5" width="18" height="13" rx="2" /><path d="M3 10h18M7 15h4" /></>,
  calendar: <><rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>,
  hourglass: <path d="M6.5 3h11M6.5 21h11M7.5 3c0 5 9 5 9 9s-9 4-9 9M16.5 3c0 5-9 5-9 9s9 4 9 9" />,
  calculator: <><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M8.5 7.5h7M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01" /></>,
  reset: <path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.5M20 4v4.5h-4.5M20 12a8 8 0 0 1-13.7 5.6L4 15.5M4 20v-4.5h4.5" />,
  chat: <path d="M4 5.5h16v11H10l-4.5 3.5v-3.5H4v-11Z" />,
  coins: <><ellipse cx="9" cy="7" rx="5.5" ry="2.5" /><path d="M3.5 7v4c0 1.4 2.5 2.5 5.5 2.5M3.5 11v4c0 1.4 2.5 2.5 5.5 2.5" /><ellipse cx="15" cy="13" rx="5.5" ry="2.5" /><path d="M9.5 13v4c0 1.4 2.5 2.5 5.5 2.5s5.5-1.1 5.5-2.5v-4" /></>,
  wallet: <><path d="M4 7.5h14.5A1.5 1.5 0 0 1 20 9v9.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5v-11Zm0 0 11-3.5v3.5" /><path d="M16 14h.01" /></>,
  bank: <path d="M3.5 9.5 12 4l8.5 5.5M5 9.5h14M6.5 9.5V17M10 9.5V17M14 9.5V17M17.5 9.5V17M4 20h16M5 17h14" />,
  info: <><circle cx="12" cy="12" r="8.5" /><path d="M12 11v5M12 7.8h.01" /></>,
  phone: <path d="M6.5 3.5h3l1.5 4-2 1.5a11 11 0 0 0 6 6l1.5-2 4 1.5v3a2 2 0 0 1-2 2A15.5 15.5 0 0 1 4.5 5.5a2 2 0 0 1 2-2Z" />,
  mail: <><rect x="3" y="5.5" width="18" height="13" rx="2" /><path d="m3.5 7 8.5 6.5L20.5 7" /></>,
  tools: <path d="m14 6.5 3.5-3.5a4.5 4.5 0 0 1-5.5 5.5L5.5 15a2 2 0 1 0 3 3l6.5-6.5a4.5 4.5 0 0 0 5.5-5.5L17 9.5" />,
  empty: <><path d="M3 12 10 6l7 6M5 11v8h10v-8" /><rect x="13.5" y="12.5" width="7" height="8.5" rx="1" /><path d="M15.5 15h3M15.5 17.5h.01M18.5 17.5h.01M15.5 19.2h.01M18.5 19.2h.01" /></>,
  copy: <><rect x="9" y="9" width="12" height="12" rx="2" /><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" /></>,
  download: <path d="M12 3v12M7 10l5 5 5-5M4 21h16" />,
  nounit: <><path d="M3 12 10.5 5.5 18 12M5 11v8.5h8" /><circle cx="17.5" cy="17.5" r="3.5" /><path d="m16.2 16.2 2.6 2.6M18.8 16.2l-2.6 2.6" /></>,
};

function Icon({ name, className = 'size-5' }: { name: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`} aria-hidden="true">
      {ICONS[name]}
    </svg>
  );
}

function Field({ icon, label, children }: { icon: string; label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-[172px_minmax(0,1fr)] sm:gap-3">
      <div className="flex items-center gap-3 whitespace-nowrap text-[15px] font-semibold text-white">
        <Icon name={icon} className="size-5 text-gold" />
        {label}
      </div>
      {children}
    </div>
  );
}

function Notice({ icon, title, children, tone = 'gold' }: { icon: string; title: string; children: ReactNode; tone?: 'gold' | 'red' }) {
  return (
    <div className="flex h-full min-h-[380px] flex-col items-center justify-center px-6 py-10 text-center">
      <Icon name={icon} className={`mb-5 size-20 ${tone === 'red' ? 'text-[#e2574c]' : 'text-white/75'}`} />
      <h3 className="mb-2 font-serif text-2xl font-semibold text-white">{title}</h3>
      <div className="max-w-md text-[15px] text-white/75">{children}</div>
    </div>
  );
}

const STEPS: { icon: string; title: string; text: string }[] = [
  { icon: 'pin', title: 'Choose a project', text: 'Pick the location / project you are interested in.' },
  { icon: 'home', title: 'Pick the house and unit', text: 'Choose the house model, then an available block & lot.' },
  { icon: 'card', title: 'Set how to pay', text: 'Choose the financing, the payment term and the years to pay.' },
  { icon: 'calculator', title: 'Press Compute', text: 'Your Sample Computation Sheet appears here: price, downpayment schedule and monthly amortization.' },
  { icon: 'copy', title: 'Copy or save it', text: 'Use Copy image or Save PNG, or right-click the sheet, to send it in Messenger.' },
];

/** Shown on the right until a computation is made. */
function HowTo() {
  return (
    <div className="flex h-full flex-col justify-center px-2 py-4 sm:px-6">
      <h3 className="font-serif text-[24px] font-semibold text-white">
        How to use the <span className="text-gold">calculator</span>
      </h3>
      <ol className="mt-5 space-y-3">
        {STEPS.map((s, i) => (
          <li key={s.title} className="flex items-start gap-4 rounded-xl border border-white/12 bg-white/[0.03] px-4 py-3.5">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[linear-gradient(180deg,#ffd77a,#f2b63c_55%,#c98a1a)] text-[15px] font-extrabold text-[#14100a]">{i + 1}</span>
            <div>
              <div className="flex items-center gap-2 text-[16px] font-bold text-white">
                <Icon name={s.icon} className="size-[18px] text-gold" />
                {s.title}
              </div>
              <p className="mt-0.5 text-[14px] leading-snug text-white/75">{s.text}</p>
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-4 text-[13px] text-white/60">
        Looking for what to prepare? See the <a href="/requirements" className="font-semibold text-gold underline-offset-2 hover:underline">Requirements</a>.
      </p>
    </div>
  );
}

type Status = 'loading' | 'ready' | 'error';

export function Calculator() {
  const [status, setStatus] = useState<Status>('loading');
  const [inventory, setInventory] = useState<Inventory>({ asOf: null, units: [] });

  const [project, setProject] = useState('');
  const [type, setType] = useState('');
  const [unitId, setUnitId] = useState('');
  const [financing, setFinancing] = useState<Financing | ''>('');
  const [termId, setTermId] = useState('');
  const [years, setYears] = useState('');
  const [computed, setComputed] = useState(false);
  const [png, setPng] = useState<Blob | null>(null);
  const [share, setShare] = useState<{ kind: 'done' | 'fail'; text: string } | null>(null);

  useEffect(() => {
    const ctl = new AbortController();
    loadInventory(ctl.signal)
      .then((inv) => {
        setInventory(inv);
        setStatus('ready');
      })
      .catch((err) => {
        if (err?.name !== 'AbortError') setStatus('error');
      });
    return () => ctl.abort();
  }, []);

  const projectOptions = useMemo<Option[]>(() => {
    const names = [...new Set(inventory.units.map((u) => u.project))];
    return names
      .map((p) => ({ value: p, label: projectLabel(p), group: provinceOf(p) }))
      .sort((a, b) => PROVINCE_ORDER.indexOf(a.group) - PROVINCE_ORDER.indexOf(b.group) || a.label.localeCompare(b.label));
  }, [inventory]);

  const typeOptions = useMemo<Option[]>(
    () =>
      [...new Set(inventory.units.filter((u) => u.project === project).map((u) => u.type))]
        .sort()
        .map((t) => ({ value: t, label: titleCase(t) })),
    [inventory, project],
  );

  const units = useMemo(() => sortUnits(inventory.units.filter((u) => u.project === project && u.type === type)), [inventory, project, type]);

  // Block & Lot order: Memo Terms units first, grouped by price from the lowest TCP up;
  // RSBS units last, grouped under their RSBS tag instead of a price.
  const unitOptions = useMemo<Option[]>(() => {
    const manyPhases = new Set(units.map((u) => phaseLabel(u))).size > 1;
    const isRsbs = (u: Unit) => /RSBS/.test(u.terms);
    const option = (u: Unit, group: string): Option => ({
      value: unitKey(u),
      label: blockLot(u.code),
      hint: manyPhases ? phaseLabel(u) : undefined,
      group,
    });
    const byPrice = (a: Unit, b: Unit) => priceBeforeVat(a) - priceBeforeVat(b); // sort is stable: block and lot order is kept within a price
    const memo = units.filter((u) => !isRsbs(u)).sort(byPrice);
    const rsbs = units.filter(isRsbs).sort((a, b) => a.terms.localeCompare(b.terms) || byPrice(a, b));
    return [
      ...memo.map((u) => option(u, `TCP: ${money(priceBeforeVat(u))}`)),
      ...rsbs.map((u) => option(u, termsLabel(u.terms))),
    ];
  }, [units]);

  const unit: Unit | undefined = units.find((u) => unitKey(u) === unitId);
  const noPagibig = type !== '' && !pagibigAvailable(type);
  const terms = useMemo(() => (financing ? termsFor(financing) : []), [financing]);
  const term = terms.find((t) => t.id === termId);
  const yearChoices = financing ? YEARS[financing] : [];
  const needsYears = financing !== '' && financing !== 'cash';
  const complete = !!unit && !!financing && !!term && (!needsYears || years !== '');

  // Keep the chosen term valid if the list of terms changes.
  useEffect(() => {
    if (termId && !terms.some((t) => t.id === termId)) setTermId('');
    else if (!termId && terms.length === 1) setTermId(terms[0].id);
  }, [terms, termId]);

  const result = useMemo(() => {
    if (!unit || !financing || !term || (needsYears && !years)) return null;
    const rf = reservationFee(unit.type, unit.project);
    if (rf == null) return { unit, rf: null } as const;

    // VAT is worked out from the 3.6M rule, not taken from the inventory.
    const { tcp, discount, vat, beforeVat, net } = price(priceBeforeVat(unit), term);

    const schedule = term.schedule(net, rf, beforeVat);
    const balance = net - schedule.total;
    // Every "years to pay" offered for this financing, so the sheet can show them side by side.
    const loans = needsYears ? YEARS[financing].map((y) => ({ years: y, loan: loan(financing, balance, net, y)! })).filter((l) => l.loan) : [];
    return { unit, rf, tcp, discount, discountLabel: term.discount?.label ?? '', net, vat, beforeVat, schedule, balance, loans } as const;
  }, [unit, financing, term, years, needsYears]);

  const reset = () => {
    setProject('');
    setType('');
    setUnitId('');
    setFinancing('');
    setTermId('');
    setYears('');
    setComputed(false);
  };

  const financingLabel = FINANCING.find((f) => f.id === financing)?.label ?? '';
  const isCash = financing === 'cash';
  const showResult = computed && complete && result;

  // Changing any choice after a computation goes back to the how-to until Compute is pressed again.
  useEffect(() => {
    setComputed(false);
  }, [project, type, unitId, financing, termId, years]);
  useEffect(() => setShare(null), [showResult]);

  // Inquire: Marielle's Messenger, with the unit and computation as the draft message
  // (Messenger keeps the draft for some accounts and ignores it for others).
  const inquiry = () => {
    if (!unit) return MESSENGER;
    const lines = [
      `Project: ${projectLabel(unit.project)}`,
      `Unit: ${phaseLabel(unit)} ${blockLot(unit.code)} (${unit.code})`,
      `House model: ${titleCase(unit.type)}`,
      `Financing: ${financingLabel}`,
      `Payment term: ${term?.label ?? ''}`,
      needsYears ? `Years to pay: ${years}` : '',
      result && result.rf != null ? `Net contract price: ${money(result.net)}` : '',
      '',
      'Name:',
      'Mobile number:',
    ].filter((l, i, a) => l !== '' || i >= a.length - 3);
    return `${MESSENGER}?text=${encodeURIComponent([`Hi! I'd like to inquire about this unit:`, ...lines.filter((l) => l && !/:$/.test(l))].join('\n'))}`;
  };
  const asOf = inventory.asOf
    ? new Date(`${inventory.asOf}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    : null;

  const sheet: SheetData | null =
    showResult && result.rf != null
      ? {
          project: projectLabel(result.unit.project),
          phase: [result.unit.phase, result.unit.subPhase].join(''),
          block: /^B0*(\d+)/i.exec(result.unit.code)?.[1] ?? '',
          lot: /L0*(\d+)$/i.exec(result.unit.code)?.[1] ?? result.unit.code,
          lotArea: result.unit.lotArea ?? null,
          floorArea: result.unit.floorArea ?? null,
          model: titleCase(result.unit.type),
          turnover: result.unit.turnover ? displayTurnover(result.unit.turnover) : null,
          picture: seriesImage(result.unit.type)?.src ?? null,
          termLabel: term?.label ?? '',
          financingLabel,
          asOf,
          tcp: result.tcp,
          discount: result.discount,
          discountLabel: result.discountLabel,
          beforeVat: result.beforeVat,
          vat: result.vat,
          net: result.net,
          rf: result.rf,
          schedule: result.schedule,
          isCash,
          balance: result.balance,
          loans: result.loans,
          years: needsYears ? Number(years) : null,
        }
      : null;
  const prepared = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  const fileName = sheet ? `Sample Computation - ${sheet.project} - ${sheet.model} - Block ${sheet.block} Lot ${sheet.lot}.png` : 'Sample Computation.png';

  const flash = (kind: 'done' | 'fail', text: string) => {
    setShare({ kind, text });
    window.setTimeout(() => setShare((cur) => (cur?.text === text ? null : cur)), kind === 'fail' ? 6000 : 3500);
  };
  const copyImage = async () => {
    if (!png) return;
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]);
      flash('done', 'Copied! Paste it with Ctrl+V.');
    } catch {
      flash('fail', "This browser can't copy pictures. Use Save PNG instead.");
    }
  };
  const saveImage = () => {
    if (!png) return;
    const url = URL.createObjectURL(png);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    flash('done', 'Saved to Downloads.');
  };

  return (
    <section id="calculator" aria-labelledby="calculator-title" className="relative isolate overflow-hidden px-4 py-12 sm:px-8 lg:flex lg:min-h-screen lg:flex-col lg:justify-center lg:px-10 lg:pb-9 lg:pt-[88px]">
      <SectionSeam />

      <div className="mx-auto grid w-full max-w-[1480px] grid-cols-[minmax(0,1fr)] items-stretch gap-6 lg:grid-cols-[minmax(410px,460px)_minmax(0,1fr)]">
        {/* ---------- Inputs ---------- */}
        <div className="print-hide">
          <div className="mb-5 flex items-start gap-3.5">
            <Icon name="calculator" className="mt-1 size-10 text-gold" />
            <div>
              <h2 id="calculator-title" className="font-serif text-[27px] font-semibold leading-tight text-white xl:whitespace-nowrap xl:text-[29px]">
                Sample <span className="text-gold">Computation</span>
              </h2>
              <p className="mt-1 text-[15px] text-white/85">Estimate your downpayment and monthly amortization.</p>
            </div>
          </div>

          <form
            className="space-y-3.5 rounded-2xl border border-white/20 bg-[#0a1120]/85 p-5 backdrop-blur-sm"
            onSubmit={(e) => {
              e.preventDefault();
              if (complete) setComputed(true);
            }}
          >
            <Field icon="pin" label="Location / Project">
              <Select
                label="Location / Project"
                placeholder={status === 'loading' ? 'Loading…' : 'Select a project'}
                value={project}
                options={projectOptions}
                disabled={status !== 'ready'}
                searchable
                onChange={(v) => {
                  setProject(v);
                  setType('');
                  setUnitId('');
                }}
              />
            </Field>
            <Field icon="home" label="House Model">
              <Select
                label="House Model"
                placeholder="Select a house model"
                value={type}
                options={typeOptions}
                disabled={!project}
                onChange={(v) => {
                  setType(v);
                  setUnitId('');
                  if (financing === 'pagibig' && !pagibigAvailable(v)) {
                    setFinancing('');
                    setTermId('');
                    setYears('');
                  }
                }}
              />
            </Field>
            <Field icon="layers" label="Block & Lot">
              <Select label="Block & Lot" placeholder="Select block & lot" value={unitId} options={unitOptions} disabled={!type} searchable onChange={setUnitId} />
            </Field>
            <Field icon="card" label="Financing">
              <Select
                label="Financing"
                placeholder="Select financing"
                value={financing}
                options={FINANCING.map((f) =>
                  f.id === 'pagibig' && noPagibig
                    ? { value: f.id, label: 'Pag-IBIG (not available for this model)', disabled: true }
                    : { value: f.id, label: f.label },
                )}
                onChange={(v) => {
                  setFinancing(v as Financing);
                  setTermId('');
                  setYears('');
                }}
              />
            </Field>
            <Field icon="calendar" label="Payment Term">
              <Select label="Payment Term" placeholder="Select payment term" value={termId} options={terms.map((t) => ({ value: t.id, label: t.label }))} disabled={!financing} onChange={setTermId} />
            </Field>
            <Field icon="hourglass" label="Years to Pay">
              <Select
                label="Years to Pay"
                placeholder={isCash ? 'Not applicable for cash' : 'Select years to pay'}
                value={years}
                options={yearChoices.map((y) => ({ value: String(y), label: `${y} Years` }))}
                disabled={!financing || isCash}
                onChange={setYears}
              />
            </Field>
            {financing === 'bank' && (
              <p className="flex items-start gap-2 rounded-lg border border-gold/50 bg-gold/10 px-3 py-2 text-[13px] leading-snug text-white/90 sm:ml-[184px]">
                <Icon name="info" className="mt-px size-4 text-gold" />
                <span>
                  <b className="text-gold">OFW / Seaman:</b> bank loans are up to <b>15 years</b> only, not 20 years.
                </span>
              </p>
            )}

            <div className="flex flex-wrap gap-3 pt-3">
              <button
                type="submit"
                disabled={!complete}
                className="inline-flex h-12 flex-1 items-center justify-center gap-2.5 rounded-lg bg-[linear-gradient(180deg,#ffd77a,#f2b63c_55%,#c98a1a)] px-6 text-[17px] font-bold text-[#14100a] shadow-lg shadow-black/40 transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:bg-none disabled:bg-white/15 disabled:text-white/45 disabled:shadow-none"
              >
                <Icon name="calculator" /> Compute
              </button>
              <button
                type="button"
                onClick={reset}
                className="inline-flex h-12 flex-1 items-center justify-center gap-2.5 whitespace-nowrap rounded-lg border border-white/45 px-5 text-[15px] font-semibold text-white transition hover:border-gold hover:text-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
              >
                <Icon name="reset" /> Reset
              </button>
            </div>
            {sheet && (
              <div className="border-t border-white/15 pt-4">
                <div className="flex flex-wrap gap-3">
                  <button type="button" onClick={copyImage} disabled={!png} className="inline-flex h-11 flex-1 items-center justify-center gap-2.5 whitespace-nowrap rounded-lg border border-gold/70 px-5 text-[15px] font-semibold text-gold transition hover:bg-gold hover:text-[#14100a] disabled:cursor-progress disabled:opacity-50">
                    <Icon name="copy" /> {png ? 'Copy image' : 'Preparing…'}
                  </button>
                  <button type="button" onClick={saveImage} disabled={!png} className="inline-flex h-11 flex-1 items-center justify-center gap-2.5 whitespace-nowrap rounded-lg border border-white/45 px-5 text-[15px] font-semibold text-white transition hover:border-gold hover:text-gold disabled:cursor-progress disabled:opacity-50">
                    <Icon name="download" /> Save PNG
                  </button>
                </div>
                <p role="status" aria-live="polite" className={`mt-2 min-h-[1.25em] text-[13px] ${share?.kind === 'fail' ? 'text-[#fca5a5]' : share ? 'text-[#4ade80]' : 'text-white/55'}`}>
                  {share?.text ?? 'You can also right-click the sheet to save or copy it, or tap it to open the full picture.'}
                </p>
              </div>
            )}
          </form>
        </div>

        {/* ---------- Result: how to use the calculator, then the Sample Computation Sheet ---------- */}
        <div id="calculator-result" data-view={sheet ? 'computation' : 'howto'} className="flex min-w-0 flex-col rounded-2xl border border-white/20 bg-[#0a1120]/90 p-5 backdrop-blur-sm" aria-live="polite">
          {status === 'error' && (
            <Notice icon="nounit" title="Inventory is unavailable right now" tone="red">
              We could not load the list of available units. Please try again in a few minutes.
            </Notice>
          )}

          {status === 'ready' && inventory.units.length === 0 && (
            <Notice icon="nounit" title="No Available Unit" tone="red">
              Sorry, there are currently no available units. Please check back soon.
            </Notice>
          )}

          {(status === 'loading' || (status === 'ready' && inventory.units.length > 0)) && !showResult && <HowTo />}

          {status === 'ready' && showResult && result.rf == null && (
            <Notice icon="info" title="Please inquire for this unit">
              The published reservation fee schedule does not cover {titleCase(result.unit.type)} in {projectLabel(result.unit.project)}, so we cannot show a sample computation here.
              <div className="mt-5">
                <a href={inquiry()} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center gap-2 rounded-lg border border-gold px-5 font-semibold text-gold hover:bg-gold hover:text-black">
                  <Icon name="chat" /> Inquire about this unit
                </a>
              </div>
            </Notice>
          )}

          {sheet && (
            <div className="flex flex-1 flex-col justify-center">
              <ScaledSheet data={sheet} prepared={prepared} onPng={setPng} />
            </div>
          )}
        </div>
      </div>

      <ul className="mx-auto mt-5 flex w-full max-w-[1480px] flex-wrap justify-center gap-x-7 gap-y-1 text-center text-[13px] text-white/75">
        <li>Sample computation only. Prices and terms are subject to change without prior notice.</li>
        <li>Reservation fee is non-refundable and non-transferable.</li>
        <li>Monthly amortization is an estimate based on indicative interest rates.</li>
      </ul>
    </section>
  );
}
