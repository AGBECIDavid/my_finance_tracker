// L'argent est stocké en entiers : 1 unité = 100 "centimes", quelle que soit la devise.
// L'API reçoit et renvoie des montants en unités (ex. 1500.5), la conversion se fait ici.

const MAX_AMOUNT = 1e12; // mille milliards : garde-fou

/** "1 500,50" | "1500.5" | 1500.5 → 150050 (centimes). Renvoie null si invalide. */
export function parseAmountToCents(input) {
  let n;
  if (typeof input === 'number') {
    n = input;
  } else if (typeof input === 'string') {
    const cleaned = input.replace(/[\s\u00a0\u202f]/g, '').replace(',', '.');
    if (!/^\d+(\.\d+)?$/.test(cleaned)) return null;
    n = Number(cleaned);
  } else {
    return null;
  }
  if (!Number.isFinite(n) || n <= 0 || n > MAX_AMOUNT) return null;
  const cents = Math.round(n * 100);
  return cents > 0 ? cents : null;
}

export const centsToAmount = (cents) => (cents ?? 0) / 100;
