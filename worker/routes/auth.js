import { Hono } from 'hono';
import { hashPassword, verifyPassword, burnPasswordCheck } from '../lib/password.js';
import { startSession, endSession, requireAuth, publicUser } from '../lib/session.js';
import { parse, jsonBody, z } from '../lib/validate.js';
import { conflict, forbidden, tooMany, unauthorized } from '../lib/errors.js';
import { COUNTRY_CODES, DEFAULT_COUNTRY, currencyForCountry } from '../../shared/currencies.js';

// Catégories créées automatiquement pour un nouveau compte
export const DEFAULT_CATEGORIES = [
  { name: 'Salaire', type: 'INCOME', color: '#10b981', icon: '💼' },
  { name: 'Business', type: 'INCOME', color: '#3b82f6', icon: '📈' },
  { name: 'Trading', type: 'INCOME', color: '#8b5cf6', icon: '💹' },
  { name: 'Autres revenus', type: 'INCOME', color: '#64748b', icon: '💰' },
  { name: 'Nourriture', type: 'EXPENSE', color: '#f59e0b', icon: '🍔' },
  { name: 'Transport', type: 'EXPENSE', color: '#ef4444', icon: '🚗' },
  { name: 'Logement', type: 'EXPENSE', color: '#ec4899', icon: '🏠' },
  { name: 'Factures', type: 'EXPENSE', color: '#0ea5e9', icon: '💡' },
  { name: 'Abonnements', type: 'EXPENSE', color: '#6366f1', icon: '📱' },
  { name: 'Santé', type: 'EXPENSE', color: '#14b8a6', icon: '💊' },
  { name: 'Loisirs', type: 'EXPENSE', color: '#f97316', icon: '🎮' },
  { name: 'Famille', type: 'EXPENSE', color: '#a855f7', icon: '👨‍👩‍👧' },
  { name: 'Autres dépenses', type: 'EXPENSE', color: '#64748b', icon: '🧾' },
];

const MAX_FAILED_LOGINS = 10;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;

const zEmail = z.string().trim().toLowerCase().pipe(z.email({ error: 'Email invalide' }));
export const zPassword = z
  .string({ error: 'Mot de passe requis' })
  .min(8, 'Le mot de passe doit contenir au moins 8 caractères')
  .max(128, 'Mot de passe trop long');

const registerSchema = z.object({
  name: z.string({ error: 'Nom requis' }).trim().min(1, 'Nom requis').max(80, 'Nom trop long'),
  email: zEmail,
  password: zPassword,
  country: z.enum(COUNTRY_CODES, { error: 'Pays non pris en charge' }).default(DEFAULT_COUNTRY),
});
const loginSchema = z.object({
  email: zEmail,
  password: z.string({ error: 'Mot de passe requis' }).min(1, 'Mot de passe requis').max(128),
  remember: z.boolean().default(true),
});

const clientIp = (c) => c.req.header('cf-connecting-ip') || 'local';

async function registrationOpen(env) {
  if (env.ALLOW_REGISTRATION === 'true') return true;
  const row = await env.DB.prepare('SELECT COUNT(*) AS n FROM users').first();
  return row.n === 0; // mode mono-utilisateur : seul le premier compte peut être créé
}

const auth = new Hono();

auth.get('/status', async (c) => c.json({ registrationOpen: await registrationOpen(c.env) }));

auth.post('/register', async (c) => {
  if (!(await registrationOpen(c.env))) {
    throw forbidden("Les inscriptions sont fermées sur cette instance");
  }
  const { name, email, password, country } = parse(registerSchema, await jsonBody(c));
  const db = c.env.DB;

  if (await db.prepare('SELECT 1 FROM users WHERE email = ?').bind(email).first()) {
    throw conflict('Cet email est déjà utilisé');
  }

  const user = await db
    .prepare(
      `INSERT INTO users (email, password_hash, name, country, currency)
       VALUES (?, ?, ?, ?, ?) RETURNING *`
    )
    .bind(email, await hashPassword(password), name, country, currencyForCountry(country))
    .first();

  const insertCat = db.prepare('INSERT INTO categories (user_id, name, type, color, icon) VALUES (?, ?, ?, ?, ?)');
  await db.batch(DEFAULT_CATEGORIES.map((k) => insertCat.bind(user.id, k.name, k.type, k.color, k.icon)));

  await startSession(c, user);
  return c.json({ user: publicUser(user) }, 201);
});

auth.post('/login', async (c) => {
  const db = c.env.DB;
  const ip = clientIp(c);
  const since = Date.now() - LOGIN_WINDOW_MS;

  const { n } = await db
    .prepare('SELECT COUNT(*) AS n FROM login_attempts WHERE ip = ? AND attempted_at > ?')
    .bind(ip, since)
    .first();
  if (n >= MAX_FAILED_LOGINS) {
    throw tooMany('Trop de tentatives échouées. Réessaie dans 15 minutes.');
  }

  const { email, password, remember } = parse(loginSchema, await jsonBody(c));
  const user = await db.prepare('SELECT * FROM users WHERE email = ?').bind(email).first();

  const ok = user ? await verifyPassword(password, user.password_hash) : (await burnPasswordCheck(password), false);
  if (!ok) {
    await db.batch([
      db.prepare('INSERT INTO login_attempts (ip, attempted_at) VALUES (?, ?)').bind(ip, Date.now()),
      db.prepare('DELETE FROM login_attempts WHERE attempted_at < ?').bind(since),
    ]);
    throw unauthorized('Email ou mot de passe incorrect');
  }

  await db.prepare('DELETE FROM login_attempts WHERE ip = ?').bind(ip).run();
  await startSession(c, user, { remember });
  return c.json({ user: publicUser(user) });
});

auth.post('/logout', (c) => {
  endSession(c);
  return c.json({ ok: true });
});

auth.get('/me', requireAuth, (c) => c.json({ user: publicUser(c.get('user')) }));

export default auth;
