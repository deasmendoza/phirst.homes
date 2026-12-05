/* PHirst admin: who may sign in and what they may see.
   Usernames and roles are not secret. Passwords are NEVER here: they live in Netlify settings as
   PBKDF2 fingerprints (PHIRST_PASSWORD_<USERNAME>), made with tools/phirst-password-tool.html. */

// Default team. To change it without touching code, set PHIRST_USERS in Netlify:
//   PHIRST_USERS = username:role:Display Name, username:role:Display Name, ...
// A person's password fingerprint can be added at the end, so ONE setting holds everybody:
//   PHIRST_USERS = username:role:Display Name:pbkdf2-sha256$..., ...
// (or keep it apart in PHIRST_PASSWORD_<USERNAME>; the one in PHIRST_USERS is used first).
// roles: superadmin | admin | agent.  Up to 10 people.
// The team of 30 Nov 2026 (owner): 9 people. Each needs PHIRST_PASSWORD_<USERNAME> in Netlify.
const DEFAULT_USERS = [
  "andrea:superadmin:Andrea",
  "marielle:admin:Marielle",
  "ana:agent:Ana",
  "marlon:agent:Marlon",
  "meanne:agent:Meanne",
  "mike:agent:Mike",
  "michelle:agent:Michelle",
  "rachelle:agent:Rachelle",
  "sarah:agent:Sarah",
].join(",");
export const MAX_USERS = 10;

// What each role may do. Agents see only the dashboard for now: add permissions here when they are ready.
const ROLE_PERMISSIONS = {
  superadmin: { dashboard: true, applications: true, bookings: true, edit: true, remove: true },
  admin: { dashboard: true, applications: true, bookings: true, edit: true, remove: true },
  agent: { dashboard: true, applications: false, bookings: false, edit: false, remove: false }
};

export function users() {
  const raw = String(process.env.PHIRST_USERS || "").trim() || DEFAULT_USERS;
  const out = [];
  for (const part of raw.split(",")) {
    const [u, role, ...rest] = part.split(":").map((s) => s.trim());
    if (!/^[a-z0-9][a-z0-9._-]{0,29}$/.test(u || "") || !ROLE_PERMISSIONS[role]) continue;
    if (out.some((x) => x.id === u)) continue;
    const hash = rest.length && rest[rest.length - 1].startsWith("pbkdf2-sha256$") ? rest.pop() : null;
    out.push({ id: u, role, name: rest.join(":") || u, hash, permissions: ROLE_PERMISSIONS[role] });
  }
  return out.slice(0, MAX_USERS);
}
export const findUser = (id) => users().find((u) => u.id === id) || null;

export const SESSION_HOURS = 12;
export const LOCKOUT = { maxFailures: 5, minutes: 15 };

export const STATUSES = ["New", "Contacted", "Done"];
// After the owner marks an application as saved on her computer, it is deleted this many days later.
export const DELETE_AFTER_DAYS = 3;

/* Preview deploys and live keep their data apart, exactly like the public functions:
   "live" only on the production deploy, "preview" everywhere else (and when testing locally). */
export function dataSpace(context) {
  return context?.deploy?.context === "production" ? "live" : "preview";
}
