import { Hono } from 'hono';
import { requireAuth } from '../lib/session.js';
import { parse, jsonBody, z, zId, zType } from '../lib/validate.js';
import { badRequest, conflict, notFound } from '../lib/errors.js';

const zColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Couleur invalide (format #RRGGBB)');
const zIcon = z.string().trim().min(1, 'Icône requise').max(16, 'Icône invalide');

const createSchema = z.object({
  name: z.string({ error: 'Nom requis' }).trim().min(1, 'Nom requis').max(40, 'Nom trop long (40 max)'),
  type: zType,
  color: zColor.default('#6366f1'),
  icon: zIcon.default('💰'),
});
const updateSchema = createSchema.partial();

const toDto = (r) => ({
  id: r.id,
  name: r.name,
  type: r.type,
  color: r.color,
  icon: r.icon,
  transactionCount: r.tx_count ?? 0,
});

const SELECT = `SELECT c.*, (SELECT COUNT(*) FROM transactions t WHERE t.category_id = c.id) AS tx_count
                FROM categories c`;

async function findOwned(db, userId, id) {
  const row = await db.prepare(`${SELECT} WHERE c.id = ? AND c.user_id = ?`).bind(id, userId).first();
  if (!row) throw notFound('Catégorie introuvable');
  return row;
}

function rethrowUnique(e) {
  if (String(e?.message).includes('UNIQUE')) throw conflict('Une catégorie de ce type porte déjà ce nom');
  throw e;
}

const categories = new Hono();
categories.use(requireAuth);

categories.get('/', async (c) => {
  const { results } = await c.env.DB.prepare(`${SELECT} WHERE c.user_id = ? ORDER BY c.type, c.name`)
    .bind(c.get('user').id)
    .all();
  return c.json(results.map(toDto));
});

categories.post('/', async (c) => {
  const input = parse(createSchema, await jsonBody(c));
  const row = await c.env.DB.prepare(
    'INSERT INTO categories (user_id, name, type, color, icon) VALUES (?, ?, ?, ?, ?) RETURNING *'
  )
    .bind(c.get('user').id, input.name, input.type, input.color, input.icon)
    .first()
    .catch(rethrowUnique);
  return c.json(toDto(row), 201);
});

categories.put('/:id', async (c) => {
  const id = parse(zId, c.req.param('id'));
  const input = parse(updateSchema, await jsonBody(c));
  const db = c.env.DB;
  const userId = c.get('user').id;
  const current = await findOwned(db, userId, id);

  // Le type d'une transaction vient de sa catégorie : changer le type rendrait l'historique faux.
  if (input.type && input.type !== current.type && current.tx_count > 0) {
    throw badRequest(
      `Impossible de changer le type : ${current.tx_count} transaction(s) utilisent cette catégorie`
    );
  }

  await db
    .prepare('UPDATE categories SET name = ?, type = ?, color = ?, icon = ? WHERE id = ? AND user_id = ?')
    .bind(
      input.name ?? current.name,
      input.type ?? current.type,
      input.color ?? current.color,
      input.icon ?? current.icon,
      id,
      userId
    )
    .run()
    .catch(rethrowUnique);
  return c.json(toDto(await findOwned(db, userId, id)));
});

categories.delete('/:id', async (c) => {
  const id = parse(zId, c.req.param('id'));
  const db = c.env.DB;
  const current = await findOwned(db, c.get('user').id, id);
  if (current.tx_count > 0) {
    throw badRequest(
      `Impossible de supprimer : ${current.tx_count} transaction(s) utilisent cette catégorie`
    );
  }
  await db.prepare('DELETE FROM categories WHERE id = ?').bind(id).run();
  return c.json({ ok: true });
});

export default categories;
