import { Hono } from 'hono';
import { requireAuth } from '../lib/session.js';
import { parse, jsonBody, z, zAmountCents, zDate, zId, zType } from '../lib/validate.js';
import { badRequest, notFound } from '../lib/errors.js';
import { centsToAmount } from '../lib/money.js';
import { todayUtc } from '../lib/dates.js';

const zDescription = z.string().trim().max(200, 'Description trop longue (200 max)');

const createSchema = z.object({
  amount: zAmountCents,
  categoryId: zId,
  date: zDate.default(() => todayUtc()),
  description: zDescription.default(''),
});
const updateSchema = createSchema.partial();

const filtersSchema = z
  .object({
    from: zDate.optional(),
    to: zDate.optional(),
    type: zType.optional(),
    categoryId: zId.optional(),
    search: z.string().trim().max(100).optional(),
    limit: z.coerce.number().int().min(1).max(500).default(50),
    offset: z.coerce.number().int().min(0).default(0),
  })
  .refine((f) => !f.from || !f.to || f.from <= f.to, { error: 'La date de début doit précéder la date de fin' });

// Le type (revenu/dépense) d'une transaction est TOUJOURS celui de sa catégorie.
const SELECT = `SELECT t.id, t.amount_cents, t.description, t.date, t.category_id,
                       c.name AS category_name, c.type, c.color, c.icon
                FROM transactions t JOIN categories c ON c.id = t.category_id`;

export const toDto = (r) => ({
  id: r.id,
  amount: centsToAmount(r.amount_cents),
  type: r.type,
  description: r.description,
  date: r.date,
  categoryId: r.category_id,
  category: { id: r.category_id, name: r.category_name, type: r.type, color: r.color, icon: r.icon },
});

const escapeLike = (s) => s.replace(/[\\%_]/g, (ch) => `\\${ch}`);

/** Construit la clause WHERE à partir des filtres (dates incluses). */
function buildWhere(userId, f) {
  const clauses = ['t.user_id = ?'];
  const params = [userId];
  const add = (sql, ...values) => {
    clauses.push(sql);
    params.push(...values);
  };
  if (f.from) add('t.date >= ?', f.from);
  if (f.to) add('t.date <= ?', f.to);
  if (f.type) add('c.type = ?', f.type);
  if (f.categoryId) add('t.category_id = ?', f.categoryId);
  if (f.search) {
    const like = `%${escapeLike(f.search)}%`;
    add("(t.description LIKE ? ESCAPE '\\' OR c.name LIKE ? ESCAPE '\\')", like, like);
  }
  return { where: clauses.join(' AND '), params };
}

async function ownedCategory(db, userId, id) {
  const cat = await db.prepare('SELECT id FROM categories WHERE id = ? AND user_id = ?').bind(id, userId).first();
  if (!cat) throw badRequest('Catégorie introuvable');
}

async function findOwned(db, userId, id) {
  const row = await db.prepare(`${SELECT} WHERE t.id = ? AND t.user_id = ?`).bind(id, userId).first();
  if (!row) throw notFound('Transaction introuvable');
  return row;
}

const transactions = new Hono();
transactions.use(requireAuth);

transactions.get('/', async (c) => {
  const f = parse(filtersSchema, c.req.query());
  const { where, params } = buildWhere(c.get('user').id, f);
  const db = c.env.DB;
  const [list, agg] = await db.batch([
    db.prepare(`${SELECT} WHERE ${where} ORDER BY t.date DESC, t.id DESC LIMIT ? OFFSET ?`).bind(...params, f.limit, f.offset),
    db
      .prepare(
        `SELECT COUNT(*) AS total,
                COALESCE(SUM(CASE WHEN c.type = 'INCOME' THEN t.amount_cents END), 0) AS income,
                COALESCE(SUM(CASE WHEN c.type = 'EXPENSE' THEN t.amount_cents END), 0) AS expense
         FROM transactions t JOIN categories c ON c.id = t.category_id WHERE ${where}`
      )
      .bind(...params),
  ]);
  const totals = agg.results[0];
  return c.json({
    items: list.results.map(toDto),
    total: totals.total,
    limit: f.limit,
    offset: f.offset,
    totals: {
      income: centsToAmount(totals.income),
      expense: centsToAmount(totals.expense),
      net: centsToAmount(totals.income - totals.expense),
    },
  });
});

// Export CSV (séparateur ";" + BOM UTF-8 pour Excel en français)
transactions.get('/export.csv', async (c) => {
  const f = parse(filtersSchema, { ...c.req.query(), limit: 500 });
  const { where, params } = buildWhere(c.get('user').id, f);
  const { results } = await c.env.DB.prepare(`${SELECT} WHERE ${where} ORDER BY t.date DESC, t.id DESC`)
    .bind(...params)
    .all();
  const currency = c.get('user').currency;
  const cell = (v) => {
    const s = String(v ?? '');
    return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [
    ['Date', 'Type', 'Catégorie', 'Description', `Montant (${currency})`].join(';'),
    ...results.map((r) =>
      [
        r.date,
        r.type === 'INCOME' ? 'Revenu' : 'Dépense',
        cell(r.category_name),
        cell(r.description),
        (r.type === 'INCOME' ? 1 : -1) * centsToAmount(r.amount_cents),
      ].join(';')
    ),
  ];
  return c.body('\uFEFF' + lines.join('\r\n'), 200, {
    'Content-Type': 'text/csv; charset=utf-8',
    'Content-Disposition': `attachment; filename="transactions-${todayUtc()}.csv"`,
  });
});

transactions.post('/', async (c) => {
  const input = parse(createSchema, await jsonBody(c));
  const db = c.env.DB;
  const userId = c.get('user').id;
  await ownedCategory(db, userId, input.categoryId);
  const { id } = await db
    .prepare(
      'INSERT INTO transactions (user_id, category_id, amount_cents, description, date) VALUES (?, ?, ?, ?, ?) RETURNING id'
    )
    .bind(userId, input.categoryId, input.amount, input.description, input.date)
    .first();
  return c.json(toDto(await findOwned(db, userId, id)), 201);
});

transactions.put('/:id', async (c) => {
  const id = parse(zId, c.req.param('id'));
  const input = parse(updateSchema, await jsonBody(c));
  const db = c.env.DB;
  const userId = c.get('user').id;
  const current = await findOwned(db, userId, id);
  if (input.categoryId) await ownedCategory(db, userId, input.categoryId);

  await db
    .prepare(
      `UPDATE transactions SET category_id = ?, amount_cents = ?, description = ?, date = ?,
       updated_at = strftime('%Y-%m-%dT%H:%M:%SZ','now') WHERE id = ? AND user_id = ?`
    )
    .bind(
      input.categoryId ?? current.category_id,
      input.amount ?? current.amount_cents,
      input.description ?? current.description,
      input.date ?? current.date,
      id,
      userId
    )
    .run();
  return c.json(toDto(await findOwned(db, userId, id)));
});

transactions.delete('/:id', async (c) => {
  const id = parse(zId, c.req.param('id'));
  const { meta } = await c.env.DB.prepare('DELETE FROM transactions WHERE id = ? AND user_id = ?')
    .bind(id, c.get('user').id)
    .run();
  if (!meta.changes) throw notFound('Transaction introuvable');
  return c.json({ ok: true });
});

export default transactions;
