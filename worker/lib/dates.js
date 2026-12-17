// Dates calendaires 'YYYY-MM-DD' — aucune conversion de fuseau horaire.

export function isValidDate(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

const pad = (n) => String(n).padStart(2, '0');
export const toIso = (dt) => `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;
const parse = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};

/** Nombre de jours entre deux dates incluses. */
export const daysBetween = (from, to) => Math.round((parse(to) - parse(from)) / 86400000) + 1;

export function addDays(s, n) {
  const dt = parse(s);
  dt.setUTCDate(dt.getUTCDate() + n);
  return toIso(dt);
}

/** Période précédente de même durée, juste avant [from, to]. */
export function previousPeriod(from, to) {
  const len = daysBetween(from, to);
  const prevTo = addDays(from, -1);
  return { from: addDays(prevTo, -(len - 1)), to: prevTo };
}

/** Les `count` mois se terminant au mois de `endDate` : ['2026-01', …, '2026-12']. */
export function monthsEndingAt(endDate, count) {
  const [y, m] = endDate.split('-').map(Number);
  const out = [];
  for (let i = count - 1; i >= 0; i--) {
    const dt = new Date(Date.UTC(y, m - 1 - i, 1));
    out.push(`${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}`);
  }
  return out;
}

/** Date du jour côté serveur (UTC) — utilisée seulement comme valeur par défaut. */
export const todayUtc = () => toIso(new Date());
