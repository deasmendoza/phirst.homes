# phirst.homes — rules for every Claude chat working on this repo

The owner runs several chats at once (often one per website section). These rules keep
everyone on the same, newest code and keep Netlify untouched until she asks.

## 1. Always work on the newest code: branch `claude/latest`

`claude/latest` holds the newest version of the whole site. It is the only shared branch.

- Before you start, and again right before every push:
  `git fetch origin claude/latest` then `git rebase origin/claude/latest`
  (or merge it). Never start from an older branch, a pull request branch, or `main`-like
  branches without checking `claude/latest` first.
- Push finished work to `claude/latest` (`git push origin HEAD:claude/latest`). The owner
  gives standing permission for this. If the push is rejected because someone else pushed
  first, fetch, rebase onto `origin/claude/latest`, re-run the build, and push again.
  Never force-push.
- Your session may also have its own `claude/...` branch; pushing there as well is fine,
  but `claude/latest` must always end up with your work.

## 2. Do not trigger Netlify

Netlify credits are limited (a production deploy costs about 15). Until the owner says otherwise:

- Since 30 Nov 2026 the site is on a NEW Netlify account (project `phirst-homes`,
  phirst-homes.netlify.app) whose **production branch is `claude/latest`**. So every push to
  `claude/latest` WITHOUT `[skip netlify]` is a live deploy. Always put `[skip netlify]` in every
  commit message; leave it out only when the owner asks for a release.
- `claude/stoic-pascal-n74t5s` was the old production branch (old account, out of credits). Do not
  push to it, do not open pull requests, and do not push to any branch with an open pull request.
- The owner will ask when she wants a preview or a release.
- Netlify's new dashboard (Nov 2026) moved things: Manage > Build and deploy (tabs Overview, Files,
  Deploys, Build settings, Repository, Hooks, Plugins). The production branch is under
  `app.netlify.com/projects/phirst-homes/configuration/deploys` ("Versions and previews" >
  Production branch > Change). Who can see the site: `configuration/general#visitor-access`
  (it was "Private · only you" at first; it must be public before the domain moves).
  Environment variables to copy to any new account: `PHIRST_SESSION_SECRET`,
  `PHIRST_PASSWORD_<USERNAME>` for each user (or one `PHIRST_USERS` = `username:role:Name:pbkdf2-sha256$...` list that also holds the fingerprints), and if set `PHIRST_USERS`, `INVENTORY_SHEET_ID`,
  `INVENTORY_GEOS`. Never paste their values in a chat.

## 3. Before you push

- `npm run build` must pass.
- If you touched `lib/compute.ts` or `components/calculator.tsx`, the calculator must still
  match the official Excel templates; do not invent prices, rates, discounts or terms.
- Do not change other sections than the one you were asked about.

## 4. Talking to the owner

Reply in Taglish, plainly. She is a designer, not a developer.

## 5. Map of the site (what exists on `claude/latest`)

Vite + React 19 + TypeScript + Tailwind 4 + framer-motion, hosted on Netlify (live site:
www.phirst.homes, Team M-BIGTIME, an accredited PHirst sales team). Scripts: `npm run dev`,
`npm run build` (type-check + build), `npm run preview`, `npm run admin:dev`.
`@/` is the import alias for the repo root.

**Public homepage** (`src/App.tsx`), top to bottom:
Hero (`components/hero-scroll.tsx`, desktop only; `src/hero-config.ts` switches to the original
`hero.tsx`, or add `?hero=original`) -> House Models (`house-models.tsx`, data in
`lib/house-models.ts`, `lib/house-photos.ts`) -> Locations (`locations.tsx`, `lib/locations.ts`,
`lib/ph-map.ts`) -> Calculator (`calculator.tsx`, sheet in `computation-sheet.tsx`) -> Requirements
(`requirements-panel.tsx`, its own section titled "Your Home Starts Here": Initial and Next Requirements
side by side; picking a Next group slides the list to the left and opens that group on the right,
scrolling inside its box; on phones there is no animation, only the scrolling box) -> Book a Viewing
(`book-viewing.tsx`) -> Careers (`careers.tsx`) -> Footer (`site-footer.tsx`). Menu: `site-nav.tsx`
(desktop), `mobile-header.tsx` (phones; below 1024px there is no hero). Shared look: `components/ui/`.

**Clean addresses** are rewrites to `index.html` (`netlify.toml`) that scroll to a section:
`/house-models /locations /calculator /requirements /careers /book-a-viewing /contact`
(`/requirements` is its own section, `#requirements`)
(`/how-to-buy` becomes `/calculator`). A new section address needs BOTH `SECTIONS` in
`src/App.tsx` and a redirect in `netlify.toml`.
Each house has its own address, `/house-models/<id>` (ids in `lib/house-models.ts`, e.g.
`/house-models/calista`): it opens House Models with that house showing, and picking a house
changes the address. A new house id also needs its redirect in `netlify.toml` and `public/sitemap.xml`.
Planned, not built yet (owner, 29 Nov 2026): a link preview (Open Graph) per house, so
`/house-models/charles-150` shared in Messenger/Facebook shows that house's own picture, title and
description. Messenger and Facebook read only the HTML, not the app, so make it at build time: one
HTML file per house id (a copy of `dist/index.html` with its own og:/twitter: tags), served for
`/house-models/<id>` instead of the shared `index.html`. No serverless or edge function (Netlify
credits). The owner will give the picture, title and description for each house, one at a time;
do not make them up.

**Other pages:**
- `/careers/application`: Sellers Accreditation Form (the old `/application` redirects there) (`components/application-page.tsx`, `signature-pad.tsx`,
  PDF in `lib/saf/`, uploads `lib/upload.ts`).
- `/login`: homepage with the staff sign-in box open (not indexed).
- Any unknown address: Page Not Found (`components/not-found-page.tsx`, glitch "404" in
  `components/ui/glitchy-404-1.tsx`, "Take me home" button). The build copies `dist/index.html` to
  `dist/404.html` (`vite.config.ts`), which Netlify shows for missing pages. A new page address must
  be added to `isKnown` in `src/App.tsx`, or it shows the 404.
- `/admin`: private admin, loaded only on that address (`components/admin/`): dashboard,
  applications, Tripping Requests (bookings). Roles in `netlify/lib/config.mjs`
  (superadmin / admin / agent). Team since 30 Nov 2026: andrea (superadmin), marielle (admin), and
  agents ana, marlon, meanne, mike, michelle, rachelle, sarah; each signs in with that username and
  needs `PHIRST_PASSWORD_<USERNAME>` in Netlify. Passwords are never in the code (Netlify settings, made with
  `tools/phirst-password-tool.html`). Try it locally with `npm run build` then
  `node tools/admin-dev-server.mjs` (made-up data only). Its background is the website's own
  (`AuroraBackground`), not the hero picture.
- Old static pages still in `public/` (about, privacy-policy, thank-you, contact, house-models/*).

**Serverless** (`netlify/functions/`): `inventory`, `bookings`, `applications`,
`application-files`, `admin`, `admin-purge`; helpers in `netlify/lib/`. Data is in Netlify Blobs;
preview deploys and live keep their data apart.

## 6. Calculator: current state (keep all of this)

The calculator branches (`claude/calculator-v2`, `claude/nice-mayer-0dw46o`) are merged into
`claude/latest`; work from `claude/latest`.

- Files: `lib/compute.ts` (formulas), `components/calculator.tsx` (screen),
  `components/computation-sheet.tsx` (the Sample Computation Sheet and its PNG),
  `lib/inventory.ts` (online inventory only, `/api/inventory`).
- Formulas follow the two OFFICIAL templates of 7 Nov 2026 (SELLERS-COPY_OCS-TEMPLATE-PIF and
  -BANK). Never invent prices, rates, terms or discounts. Check against the Excel templates
  whenever `lib/compute.ts` changes.
  - Pag-IBIG: 13 terms, 6.25%. Years 30, 25, 20, 15, 10 (template shows 20/15/10; 30 and 25 kept
    on the owner's instruction).
  - Bank: 13 terms, 7.75%, years 20/15/10/5. In-House: same terms, 16% (10 yrs) / 14% (5 yrs) + MRI 7.5%.
  - Cash: Spot Cash (7% or 6% discount), Deferred 24 and 34 months, Spot 5% + 95% in 23 months.
  - Spot DP discount: 10% of the 5% spot (DP up to 12 months), 8% (13 months and up).
- VAT: ALWAYS 12% of the price before VAT when that price is 3.6M or more; otherwise none.
  Do not use the inventory's VAT column.
- Pag-IBIG is blocked for Unna, Dua, Brenna, Cartland, Charles, Christie, Corin.
- Inputs: Location/Project, House Model, Block & Lot (Memo Terms grouped by TCP first, RSBS last),
  Financing, Payment Term, Years to Pay. No RSBS restriction on terms (RSBS is only a tag).
- Heading: "Sample Computation". Menu: Calculator (`/calculator`); Requirements (`/requirements`) is a
  separate section below it (see the map above).
- Left: the inputs, then Compute and Reset; after a computation, Copy image and Save PNG.
- Right: "How to use the calculator" until Compute; then the Sample Computation Sheet (landscape A4,
  1754x1240, design approved by the owner on 29 Nov 2026). It is turned into a PNG (`html-to-image`)
  that lies invisibly over the sheet, so right-click Save / Copy image works; tapping opens it.
  No Book a Viewing / Inquire / Save-Print buttons and no print layout any more (owner, 29 Nov 2026).
- Sheet: unit strip (picture, project, Phase / Block / Lot each centred, areas, model, turnover),
  price details, balance, amortization for EVERY years-to-pay of the financing with the chosen one
  highlighted, and the downpayment schedule one month per line. No due dates (no rule for them yet).
- Bank: a note "OFW / Seaman: bank loans are up to 15 years only, not 20 years" on the sheet only
  (not under Years to Pay: the owner found it redundant there, 29 Nov 2026).
- Single detached houses (tall pictures) get a portrait picture in the sheet, so the whole house shows.
- Turnover shown = inventory date + 3 months. A house picture per model in the sheet.

## 7. Starting a new chat

The owner types `/claudelatest` (`.claude/commands/claudelatest.md`). It fetches `claude/latest`,
reads this file, and reports back before touching anything. The chat must be started on the
`claude/latest` branch, otherwise this file is not there.
