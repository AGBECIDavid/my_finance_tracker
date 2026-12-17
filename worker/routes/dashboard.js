import { Hono } from 'hono';
import { requireAuth } from '../lib/session.js';
import { parse, z, zDate } from '../lib/validate.js';
import { centsToAmount } from '../lib/money.js';
import { monthsEndingAt, previousPeriod, todayUtc } from '../lib/dates.js';
import { toDto } from './transactions.js';

const querySchema = z
  .object({
    from: zDate.optional(),
    to: zDate.optional(),
    months: z.coerce.number().int().min(1).max(24).default(12),
  })
  .refine((q) => !q.from || !q.to || q.from <= q.to, { error: 'La date de début doit précéder la date de fin' });

const JOIN = 'FROM transactions t JOIN categories c ON c.id = t.category_id';
const SUMS = `COALESCE(SUM(CASE WHEN c.type = 'INCOME' THEN t.amount_cents END), 0) AS income,
              COALESCE(SUM(CASE WHEN c.type = 'EXPENSE' THEN t.amount_cents END), 0) AS expense`;

const summary = (r) => ({
  income: centsToAmount(r.income),
  expense: centsToAmount(r.expense),
  net: centsToAmount(r.income - r.expense),
  count: r.count ?? undefined,
});

const dashboard = new Hono();
dashboard.use(requireAuth);

/**
 * Tout le tableau de bord en un seul appel, pour une période [from, to] (par défaut : mois en cours,
 * calculé par le client dans son fuseau horaire). Les graphes mensuels couvrent les `months`
 * derniers mois jusqu'au mois de `to`.
 */
dashboard.get('/', async (c) => {
  const q = parse(querySchema, c.req.query());
  const to = q.to ?? todayUtc();
  const from = q.from ?? `${to.slice(0, 7)}-01`;
  const prev = previousPeriod(from, to);
  const months = monthsEndingAt(to, q.months);
  const userId = c.get('user').id;
  const db = c.env.DB;

  const [period, previous, balance, byCategory, monthly, recent] = await db.batch([
    db.prepare(`SELECT ${SUMS}, COUNT(*) AS count ${JOIN} WHERE t.user_id = ? AND t.date BETWEEN ? AND ?`).bind(userId, from, to),
    db.prepare(`SELECT ${SUMS} ${JOIN} WHERE t.user_id = ? AND t.date BETWEEN ? AND ?`).bind(userId, prev.from, prev.to),
    db.prepare(`SELECT ${SUMS} ${JOIN} WHERE t.user_id = ? AND t.date <= ?`).bind(userId, to),
    db
      .prepare(
        `SELECT c.id, c.name, c.color, c.icon, SUM(t.amount_cents) AS total ${JOIN}
         WHERE t.user_id = ? AND c.type = 'EXPENSE' AND t.date BETWEEN ? AND ?
         GROUP BY c.id ORDER BY total DESC`
      )
      .bind(userId, from, to),
    db
      .prepare(
        `SELECT substr(t.date, 1, 7) AS month, ${SUMS} ${JOIN}
         WHERE t.user_id = ? AND t.date >= ? AND t.date <= ? GROUP BY month`
      )
      .bind(userId, `${months[0]}-01`, `${months.at(-1)}-31`),
    db
      .prepare(
        `SELECT t.id, t.amount_cents, t.description, t.date, t.category_id,
                c.name AS category_name, c.type, c.color, c.icon ${JOIN}
         WHERE t.user_id = ? ORDER BY t.date DESC, t.id DESC LIMIT 5`
      )
      .bind(userId),
  ]);

  const monthMap = Object.fromEntries(monthly.results.map((r) => [r.month, r]));

  return c.json({
    period: { from, to },
    previousPeriod: prev,
    summary: summary(period.results[0]),
    previous: summary(previous.results[0]),
    balance: centsToAmount(balance.results[0].income - balance.results[0].expense),
    expensesByCategory: byCategory.results.map((r) => ({
      categoryId: r.id,
      name: r.name,
      color: r.color,
      icon: r.icon,
      total: centsToAmount(r.total),
    })),
    monthly: months.map((m) => ({
      month: m,
      income: centsToAmount(monthMap[m]?.income ?? 0),
      expense: centsToAmount(monthMap[m]?.expense ?? 0),
    })),
    recent: recent.results.map(toDto),
  });
});

export default dashboard;
