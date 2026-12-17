// Formatage (devise de l'utilisateur) et dates calendaires locales 'YYYY-MM-DD'.

const moneyFormatters = new Map();
function moneyFormatter(currency, country) {
  const key = `${currency}-${country}`;
  if (!moneyFormatters.has(key)) {
    let fmt;
    try {
      fmt = new Intl.NumberFormat(`fr-${country}`, { style: 'currency', currency });
    } catch {
      fmt = new Intl.NumberFormat('fr-FR', { style: 'currency', currency });
    }
    moneyFormatters.set(key, fmt);
  }
  return moneyFormatters.get(key);
}

export function formatMoney(amount, { currency = 'XOF', country = 'BJ' } = {}) {
  return moneyFormatter(currency, country).format(amount || 0);
}

/** Nombre de décimales de la devise (XOF : 0, EUR : 2…) */
export function currencyDecimals(currency) {
  try {
    return new Intl.NumberFormat('fr-FR', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits;
  } catch {
    return 2;
  }
}

/** Montant compact pour les axes de graphe : 1,2 M, 350 k… */
export function formatCompact(amount) {
  return new Intl.NumberFormat('fr-FR', { notation: 'compact', maximumFractionDigits: 1 }).format(amount || 0);
}

const pad = (n) => String(n).padStart(2, '0');

/** Date locale du jour au format 'YYYY-MM-DD' (pas d'UTC → pas de décalage le soir). */
export const toIsoDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => toIsoDate(new Date());

const parseIso = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export function formatDate(iso) {
  return parseIso(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
}

/** '2026-12' → 'déc. 26' */
export function formatMonth(ym) {
  const [y, m] = ym.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' });
}

/** Périodes prédéfinies pour le tableau de bord. */
export function periodRange(preset, now = new Date()) {
  const y = now.getFullYear();
  const m = now.getMonth();
  switch (preset) {
    case 'last-month':
      return { from: toIsoDate(new Date(y, m - 1, 1)), to: toIsoDate(new Date(y, m, 0)) };
    case '3-months':
      return { from: toIsoDate(new Date(y, m - 2, 1)), to: toIsoDate(new Date(y, m + 1, 0)) };
    case 'year':
      return { from: `${y}-01-01`, to: `${y}-12-31` };
    case 'month':
    default:
      return { from: toIsoDate(new Date(y, m, 1)), to: toIsoDate(new Date(y, m + 1, 0)) };
  }
}

/** "1 500,50" → 1500.5 ; renvoie NaN si invalide. */
export function parseAmount(input) {
  const cleaned = String(input).replace(/[\s\u00a0\u202f]/g, '').replace(',', '.');
  return /^\d+(\.\d+)?$/.test(cleaned) ? Number(cleaned) : NaN;
}

/** Variation en % entre deux valeurs (null si non calculable). */
export function percentChange(current, previous) {
  if (!previous) return null;
  return ((current - previous) / Math.abs(previous)) * 100;
}

/** Drapeau emoji à partir du code pays ('BJ' → 🇧🇯). */
export const flag = (code) =>
  String.fromCodePoint(...[...String(code).toUpperCase()].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));

/** Date + heure lisibles : '17 déc. 2026 à 03:17'. */
export function formatDateTime(iso) {
  const d = new Date(iso);
  return `${d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })} à ${d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`;
}
