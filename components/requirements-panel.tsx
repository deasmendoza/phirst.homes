import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'framer-motion';
import { SectionSeam } from '@/components/ui/section-seam';

// Reservation requirements: their own section (/requirements), centred under the calculator.
// Content supplied by the owner (November 2026).

const PATHS: Record<string, ReactNode> = {
  clipboard: <><rect x="5" y="4.5" width="14" height="16.5" rx="2" /><path d="M9 4.5V3.8A1.3 1.3 0 0 1 10.3 2.5h3.4A1.3 1.3 0 0 1 15 3.8v.7M8.5 10.5l1.2 1.2 2.3-2.4M8.5 15.5l1.2 1.2 2.3-2.4M14 11h2.5M14 16h2.5" /></>,
  doc: <><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" /><path d="M14 3v5h5M9 12.5h6M9 16h6" /></>,
  wallet: <><rect x="3" y="6" width="18" height="13" rx="2.5" /><path d="M3 10h18M15.5 14.5h2" /></>,
  id: <><rect x="3" y="5" width="18" height="14" rx="2.5" /><circle cx="8.5" cy="11" r="2" /><path d="M5.5 16c.5-1.6 1.6-2.4 3-2.4s2.5.8 3 2.4M14 10h4M14 13.5h4" /></>,
  form: <><path d="M13 3H6.5A1.5 1.5 0 0 0 5 4.5v15A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V9" /><path d="M8 8h4M8 12h5M8 16h3M19.5 3.5l1 1-6.5 6.5-1.5.5.5-1.5 6.5-6.5Z" /></>,
  clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>,
  calendar: <><rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M3.5 10h17M8 3v4M16 3v4M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01" /></>,
  file: <><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" /><path d="M14 3v5h5M9.5 17h5" /></>,
  briefcase: <><rect x="3.5" y="7.5" width="17" height="12" rx="2" /><path d="M9 7.5V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5M3.5 13h17M11 13v1.5h2V13" /></>,
  globe: <><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17M12 3.5c2.3 2.4 3.5 5.2 3.5 8.5S14.3 18.1 12 20.5C9.7 18.1 8.5 15.3 8.5 12S9.7 5.9 12 3.5Z" /></>,
  check: <><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h4" /><path d="M14 3v5h5V11M9 9h3M9 13h4" /><circle cx="17" cy="17" r="4" /><path d="m15.3 17 1.2 1.2 2.2-2.4" /></>,
};

function Glyph({ name, className = 'size-6' }: { name: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`} aria-hidden="true">
      {PATHS[name]}
    </svg>
  );
}

const Gold = ({ children }: { children: ReactNode }) => <strong className="font-bold text-[#e7cf9b]">{children}</strong>;

function Bullets({ items }: { items: ReactNode[] }) {
  return (
    <ul className="mt-1 space-y-1">
      {items.map((t, i) => (
        <li key={i} className="flex gap-2.5">
          <span className="mt-[0.55em] size-1.5 shrink-0 rounded-full bg-[#e0bf78]" aria-hidden="true" />
          <span>{t}</span>
        </li>
      ))}
    </ul>
  );
}

function Sub({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h5 className="text-[14px] font-bold text-white">{title}</h5>
      <div className="text-white/80">{children}</div>
    </div>
  );
}

const SECTIONS: { icon: string; title: string; summary: string; body: ReactNode }[] = [
  {
    icon: 'id',
    title: 'Five Proofs',
    summary: 'Identification, Civil Status, Billing, Income, and Down Payment.',
    body: (
      <div className="space-y-3">
        <Sub title="A. Proof of Identification">
          <Bullets items={['Required for Principal Buyer, Spouse, and Co-Buyer.', 'Two copies of Primary IDs OR one Primary ID plus two Secondary IDs.', 'Include three specimen signatures.']} />
        </Sub>
        <Sub title="B. Proof of Civil Status">
          <Bullets items={['Single: CENOMAR.', 'Married: Marriage Certificate.', 'Widow/Widower: Death Certificate of Spouse.', 'Legally Separated/Annulled: Certificate of Finality of Court Decision.']} />
        </Sub>
        <Sub title="C. Proof of Billing">
          <Bullets
            items={[
              'Latest three-month Utility Bill or Barangay Certification/Clearance.',
              "Must match the Philippine mailing address in the Buyer's Information Sheet.",
              'Include Sketch Map.',
              "If owned by a third party, provide Authorization Letter or Contract of Lease and owner's valid ID.",
            ]}
          />
        </Sub>
        <Sub title="D. Proof of Income">
          <p className="mt-1">Refer to the detailed income requirements in Section 4.</p>
        </Sub>
        <Sub title="E. Proof of Down Payment">
          <Bullets items={['Post-Dated Checks (PDCs) or Auto-Debit Arrangement (ADA) Enrollment Form.', 'First Down Payment must be paid in cash when using ADA.']} />
        </Sub>
      </div>
    ),
  },
  {
    icon: 'doc',
    title: 'Reservation Forms & CPA',
    summary: "CPA and annexes, Buyer's Guide, and Data Privacy Consent Form.",
    body: (
      <Bullets
        items={[
          'Conditional Purchase Agreement (CPA) and Annexes.',
          "Buyer's Information Sheet.",
          'Computation Sheet.',
          'House Specifications List.',
          "PHirst Buyer's Guide.",
          'Data Privacy Consent Form.',
        ]}
      />
    ),
  },
  {
    icon: 'file',
    title: 'Additional Documents',
    summary: 'BIR Form 1904, Deed of Absolute Sale (DOAS), and SPA (if applicable).',
    body: <Bullets items={['BIR Form 1904.', 'Deed of Absolute Sale (DOAS).', 'Special Power of Attorney (SPA), if applicable.']} />,
  },
  {
    icon: 'briefcase',
    title: 'Proof of Income by Buyer Type',
    summary: 'Requirements for Employed, OFW, Self-Employed, and Professionals.',
    body: (
      <div className="grid gap-3 sm:grid-cols-2">
        <Sub title="Locally Employed">
          <Bullets
            items={[
              'Certificate of Employment with Tenure and Compensation (COEC).',
              "Latest full three months' payslips.",
              'Latest ITR or BIR Form 2316.',
              'Payroll Bank Statement.',
            ]}
          />
        </Sub>
        <Sub title="OFW / Immigrant">
          <Bullets
            items={[
              'Latest valid Job Contract / Crew Contract / COEC.',
              "Latest full three months' payslips.",
              'Proof of Remittance / Bank Statements (latest six months).',
              'Documents must be English-translated.',
            ]}
          />
        </Sub>
        <Sub title="Self-Employed / Business Owner">
          <Bullets
            items={[
              'DTI or SEC Certificate of Business Registration.',
              'Audited Financial Statements with ITR for the last two years.',
              'Bank Statements or Passbook for the last six months.',
            ]}
          />
        </Sub>
        <Sub title="Professionals">
          <Bullets items={['Certified True Copy of ITR.', 'PRC ID.', 'Vouchers / Official Receipts (last six months).', 'Bank Statements (last six months).']} />
        </Sub>
      </div>
    ),
  },
  {
    icon: 'globe',
    title: 'Special Requirements',
    summary: 'For buyers based abroad, dual citizens, and other special requests.',
    body: (
      <Bullets
        items={[
          'Irrevocable SPA for buyers based or working abroad.',
          'Philippine notarization: six copies.',
          'International consularization: five copies.',
          'Hague Apostille countries: five copies.',
          'Dual Citizens / Former Filipinos: Oath of Allegiance / Affidavit of Citizenship.',
          'Special requests, when applicable: RCI, RSA, and RDU with supporting documents.',
        ]}
      />
    ),
  },
];

const INITIAL: { icon: string; title: string; text: string }[] = [
  { icon: 'wallet', title: 'Reservation Fee', text: 'Pay the applicable reservation fee based on your selected project and house model.' },
  { icon: 'id', title: 'Two (2) Valid IDs', text: 'Submit two valid identification documents.' },
  { icon: 'form', title: 'Holding Information', text: 'Complete the required Holding Information form.' },
];

const Reminder = () => (
  <div className="flex items-start gap-4 rounded-xl border border-[#e0bf78]/60 bg-[#e0bf78]/[0.07] px-5 py-3.5">
    <Glyph name="calendar" className="mt-0.5 size-8 text-[#e0bf78]" />
    <p className="text-[14px] leading-relaxed text-white/85">
      <span className="font-bold text-[#e7cf9b]">Important Reminder:</span> Submit the complete reservation requirements within <Gold>20 calendar days</Gold>{' '}
      after payment of the Reservation Fee to avoid penalties or cancellation without further notice.
    </p>
  </div>
);

function BoxTitle({ icon, title, sub }: { icon: string; title: ReactNode; sub: string }) {
  return (
    <div className="mb-4 flex items-center gap-4 border-b border-[#e0bf78]/30 pb-4">
      <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-[linear-gradient(180deg,#f1dcaa,#e0bf78_55%,#c39a4a)] text-[#14100a]">
        <Glyph name={icon} className="size-8" />
      </span>
      <div>
        <h3 className="font-serif text-[clamp(22px,1.8vw,28px)] font-semibold leading-tight text-white">{title}</h3>
        <p className="text-[14px] text-white/75">{sub}</p>
      </div>
    </div>
  );
}

function Initial() {
  return (
    <div className="flex flex-1 flex-col gap-4">
      <ol className="divide-y divide-white/12">
        {INITIAL.map((r, i) => (
          <li key={r.title} className="flex items-start gap-4 py-3 first:pt-0 last:pb-0">
            <span className="grid size-12 shrink-0 place-items-center rounded-xl border border-[#e0bf78]/45 bg-[#e0bf78]/10 text-[#e7cf9b]">
              <Glyph name={r.icon} />
            </span>
            <div>
              <h4 className="text-[18px] font-bold leading-snug text-white">
                {i + 1}. {r.title}
              </h4>
              <p className="text-[14px] text-white/80">{r.text}</p>
            </div>
          </li>
        ))}
      </ol>
      {/* The 35% rule used by Pag-IBIG and the banks (owner, 5 Dec 2026): a reminder only, not computed. */}
      <p className="flex items-start gap-3 rounded-xl border border-[#e0bf78]/45 bg-[#e0bf78]/[0.07] px-4 py-2.5 text-[14px] leading-snug text-white/85">
        <Glyph name="wallet" className="mt-0.5 size-6 text-[#e0bf78]" />
        <span>
          <span className="font-bold text-[#e7cf9b]">Income Reminder:</span> the monthly amortization must not exceed <Gold>35%</Gold> of the buyer&apos;s gross
          monthly income (plus co-buyer), Pag-IBIG and bank.
        </span>
      </p>
      <div className="mt-auto flex items-center gap-4 rounded-xl border border-[#e0bf78]/60 bg-[#111111]/80 px-5 py-4">
        <Glyph name="clock" className="size-11 text-[#e0bf78]" />
        <div>
          <div className="text-[16px] font-bold text-[#e7cf9b]">Holding Stage</div>
          <div className="text-[14px] text-white/80">Secure your chosen unit for</div>
          <div className="text-[28px] font-extrabold leading-tight text-[#e7cf9b]">48 Hours</div>
        </div>
      </div>
    </div>
  );
}

/** The five groups of Next Requirements, as a list to pick from. */
function NextList({ active, onPick }: { active: number | null; onPick: (i: number) => void }) {
  return (
    <div className="space-y-2">
      {SECTIONS.map((s, i) => {
        const on = active === i;
        return (
          <button
            key={s.title}
            type="button"
            aria-pressed={on}
            onClick={() => onPick(i)}
            className={`flex w-full items-center gap-4 rounded-xl border px-4 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e7cf9b] ${
              on ? 'border-[#e0bf78] bg-[#e0bf78]/15' : 'border-white/20 bg-[#111111]/80 hover:border-[#e0bf78]/60'
            }`}
          >
            <Glyph name={s.icon} className="size-7 text-[#e0bf78]" />
            <span className="min-w-0 flex-1">
              <span className="block text-[16px] font-bold leading-snug text-white">
                {i + 1}. {s.title}
              </span>
              <span className="block text-[13px] leading-snug text-white/70">{s.summary}</span>
            </span>
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.2" className={`size-4 shrink-0 transition-transform ${on ? 'translate-x-0.5 text-[#e7cf9b]' : 'text-white/80'}`} aria-hidden="true">
              <path d="m7.5 5 5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        );
      })}
    </div>
  );
}

/** One group of Next Requirements in full; scrolls inside its box. */
function Detail({ index, onClose }: { index: number; onClose: () => void }) {
  const s = SECTIONS[index];
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="mb-4 flex items-center gap-4 border-b border-[#e0bf78]/30 pb-4">
        <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-[linear-gradient(180deg,#f1dcaa,#e0bf78_55%,#c39a4a)] text-[#14100a]">
          <Glyph name={s.icon} className="size-8" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-[12px] font-bold uppercase tracking-[0.14em] text-[#e0bf78]">Next Requirements · {index + 1} of {SECTIONS.length}</div>
          <h3 className="font-serif text-[clamp(22px,1.8vw,28px)] font-semibold leading-tight text-white">{s.title}</h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close and show the Initial Requirements"
          className="grid size-10 shrink-0 place-items-center rounded-full border border-white/30 text-white transition hover:border-[#e0bf78] hover:text-[#e7cf9b]"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="size-5" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto pr-2 text-[15px] leading-relaxed [scrollbar-color:rgba(224,191,120,0.55)_transparent] [scrollbar-width:thin]">
        <p className="mb-3 text-white/70">{s.summary}</p>
        {s.body}
      </div>
      <button type="button" onClick={onClose} className="mt-4 inline-flex items-center gap-2 self-start text-[14px] font-semibold text-[#e7cf9b] hover:underline">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-4" aria-hidden="true">
          <path d="M15 5l-7 7 7 7" />
        </svg>
        Back to Initial Requirements
      </button>
    </div>
  );
}

const BOX = 'rounded-2xl border border-white/20 bg-[#111111]/90 p-5 backdrop-blur-sm sm:p-6';
const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * The Requirements section of the homepage (/requirements). At first: Initial on the left, Next on
 * the right. Picking a Next group slides the Next list to the left (Initial leaves) and opens that
 * group on the right, scrolling inside its box (owner, 29 Nov 2026).
 */
export function Requirements() {
  const [open, setOpen] = useState<number | null>(null);
  const detailRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  // Phones get no animation, only the scrolling box (owner, 29 Nov 2026).
  const [desktop, setDesktop] = useState(() => typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches);
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const sync = () => setDesktop(mq.matches);
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);
  const still = reduce || !desktop;
  const t = { duration: still ? 0 : 0.45, ease: EASE };
  const slide = (x: number) => (still ? {} : { initial: { opacity: 0, x }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x } });

  const pick = (i: number) => {
    setOpen(i);
    // On a phone the detail opens under the list: bring it into view.
    if (!desktop) setTimeout(() => detailRef.current?.scrollIntoView({ block: 'start' }), 30);
  };

  const nextBox = (
    <motion.div key="next" layout={still ? false : 'position'} layoutId={still ? undefined : 'next-box'} transition={t} className={`${BOX} lg:h-[560px] lg:overflow-y-auto`}>
      <BoxTitle icon="doc" title={<>Next <span className="text-[#e7cf9b]">Requirements</span></>} sub="Tap a group to see the documents it needs." />
      <NextList active={open} onPick={pick} />
    </motion.div>
  );

  return (
    <section id="requirements" aria-labelledby="requirements-title" className="relative isolate px-4 py-12 sm:px-8 lg:flex lg:min-h-screen lg:flex-col lg:justify-center lg:px-10 lg:pb-9 lg:pt-[88px]">
      <SectionSeam />
      <div className="mx-auto w-full max-w-[1280px]">
        <div className="mb-6 text-center">
          <h2 id="requirements-title" className="font-serif text-[27px] font-semibold leading-tight text-white xl:text-[29px]">
            Your Home <span className="text-gold">Starts Here</span>
          </h2>
          <p className="mt-1 text-[15px] text-white/85">Complete these requirements and get the keys to your PHirst home.</p>
        </div>
        <LayoutGroup>
          <div className="grid items-start gap-5 lg:grid-cols-2">
            <AnimatePresence mode="popLayout" initial={false}>
              {open == null ? (
                <motion.div
                  key="initial"
                  layout={still ? false : 'position'}
                  {...slide(-40)}
                  transition={t}
                  className={`${BOX} flex flex-col lg:h-[560px]`}
                >
                  <BoxTitle icon="clipboard" title={<>Initial <span className="text-[#e7cf9b]">Requirements</span></>} sub="What to prepare to hold and reserve your PHirst home." />
                  <Initial />
                </motion.div>
              ) : (
                nextBox
              )}
              {open == null ? (
                nextBox
              ) : (
                <motion.div
                  key="detail"
                  ref={detailRef}
                  {...slide(40)}
                  transition={t}
                  className={`${BOX} flex max-h-[75vh] scroll-mt-20 flex-col lg:h-[560px] lg:max-h-none`}
                >
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={open}
                      {...(still ? {} : { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -12 } })}
                      transition={{ duration: still ? 0 : 0.25 }}
                      className="flex min-h-0 flex-1 flex-col"
                    >
                      <Detail index={open} onClose={() => setOpen(null)} />
                    </motion.div>
                  </AnimatePresence>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </LayoutGroup>
        <div className="mt-5">
          <Reminder />
        </div>
      </div>
    </section>
  );
}
