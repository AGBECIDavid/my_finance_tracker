import { describe, it, expect } from 'vitest';
import { parseAmountToCents, centsToAmount } from '../worker/lib/money.js';
import { isValidDate, previousPeriod, monthsEndingAt, daysBetween } from '../worker/lib/dates.js';
import { hashPassword, verifyPassword } from '../worker/lib/password.js';
import { currencyForCountry } from '../shared/currencies.js';

describe('money', () => {
  it('convertit en centimes sans erreur de flottant', () => {
    expect(parseAmountToCents(0.1 + 0.2)).toBe(30);
    expect(parseAmountToCents('1 500,50')).toBe(150050);
    expect(parseAmountToCents('25000')).toBe(2500000);
    expect(parseAmountToCents(19.99)).toBe(1999);
  });
  it('refuse les montants invalides', () => {
    for (const v of [0, -5, 'abc', '', null, undefined, NaN, Infinity, '1e5', '12,3,4', 0.001]) {
      expect(parseAmountToCents(v)).toBeNull();
    }
  });
  it('revient en unités', () => expect(centsToAmount(150050)).toBe(1500.5));
});

describe('dates', () => {
  it('valide les vraies dates', () => {
    expect(isValidDate('2026-02-28')).toBe(true);
    expect(isValidDate('2026-02-30')).toBe(false);
    expect(isValidDate('2026-2-3')).toBe(false);
  });
  it('calcule la période précédente', () => {
    expect(daysBetween('2026-12-01', '2026-12-31')).toBe(31);
    expect(previousPeriod('2026-12-01', '2026-12-31')).toEqual({ from: '2026-10-31', to: '2026-11-30' });
    expect(previousPeriod('2026-03-01', '2026-03-10')).toEqual({ from: '2026-02-19', to: '2026-02-28' });
  });
  it('liste les mois', () => {
    expect(monthsEndingAt('2026-02-15', 3)).toEqual(['2025-12', '2026-01', '2026-02']);
  });
});

describe('password', () => {
  it('hache et vérifie', async () => {
    const h = await hashPassword('secret-123');
    expect(h.startsWith('pbkdf2$')).toBe(true);
    expect(await verifyPassword('secret-123', h)).toBe(true);
    expect(await verifyPassword('mauvais', h)).toBe(false);
  });
});

describe('currencies', () => {
  it('associe pays et devise', () => {
    expect(currencyForCountry('BJ')).toBe('XOF');
    expect(currencyForCountry('CM')).toBe('XAF');
    expect(currencyForCountry('FR')).toBe('EUR');
    expect(currencyForCountry('US')).toBe('USD');
    expect(currencyForCountry('??')).toBe('XOF');
  });
});
