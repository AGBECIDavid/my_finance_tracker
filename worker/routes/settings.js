import { Hono } from 'hono';
import { requireAuth, startSession, publicUser } from '../lib/session.js';
import { hashPassword, verifyPassword } from '../lib/password.js';
import { parse, jsonBody, z } from '../lib/validate.js';
import { badRequest } from '../lib/errors.js';
import { zPassword } from './auth.js';
import { COUNTRY_CODES, CURRENCY_CODES, currencyForCountry } from '../../shared/currencies.js';

const profileSchema = z
  .object({
    name: z.string().trim().min(1, 'Nom requis').max(80, 'Nom trop long').optional(),
    country: z.enum(COUNTRY_CODES, { error: 'Pays non pris en charge' }).optional(),
    currency: z.enum(CURRENCY_CODES, { error: 'Devise non prise en charge' }).optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { error: 'Aucune modification' });

const passwordSchema = z.object({
  currentPassword: z.string({ error: 'Mot de passe actuel requis' }).min(1, 'Mot de passe actuel requis'),
  newPassword: zPassword,
});

const settings = new Hono();
settings.use(requireAuth);

// Changer de pays applique sa devise, sauf si une devise est explicitement fournie.
settings.patch('/', async (c) => {
  const user = c.get('user');
  const input = parse(profileSchema, await jsonBody(c));
  const next = {
    name: input.name ?? user.name,
    country: input.country ?? user.country,
    currency: input.currency ?? (input.country ? currencyForCountry(input.country) : user.currency),
  };
  const updated = await c.env.DB.prepare(
    `UPDATE users SET name = ?, country = ?, currency = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%SZ','now')
     WHERE id = ? RETURNING *`
  )
    .bind(next.name, next.country, next.currency, user.id)
    .first();
  return c.json({ user: publicUser(updated) });
});

settings.post('/password', async (c) => {
  const { currentPassword, newPassword } = parse(passwordSchema, await jsonBody(c));
  const db = c.env.DB;
  const row = await db.prepare('SELECT password_hash FROM users WHERE id = ?').bind(c.get('user').id).first();
  if (!(await verifyPassword(currentPassword, row.password_hash))) {
    throw badRequest('Mot de passe actuel incorrect');
  }
  // session_version + 1 → toutes les autres sessions sont déconnectées
  const updated = await db
    .prepare(
      `UPDATE users SET password_hash = ?, session_version = session_version + 1,
       updated_at = strftime('%Y-%m-%dT%H:%M:%SZ','now') WHERE id = ? RETURNING *`
    )
    .bind(await hashPassword(newPassword), c.get('user').id)
    .first();
  await startSession(c, updated, { remember: c.get('remember') });
  return c.json({ ok: true });
});

export default settings;
