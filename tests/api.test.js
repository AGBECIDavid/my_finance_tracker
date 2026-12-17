import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createTestEnv, client, OWNER } from './helpers.js';

let mf, env, api;

beforeEach(async () => {
  ({ mf, env } = await createTestEnv());
  api = client(env);
});
afterEach(async () => mf.dispose());

const register = () => api.post('/auth/register', OWNER);
const cat = async (name) => (await api.get('/categories')).data.find((c) => c.name === name);

describe('auth', () => {
  it('crée le premier compte en XOF / Bénin avec des catégories par défaut', async () => {
    expect((await api.get('/auth/status')).data.registrationOpen).toBe(true);
    const res = await register();
    expect(res.status).toBe(201);
    expect(res.data.user).toMatchObject({ email: OWNER.email, country: 'BJ', currency: 'XOF' });
    expect(res.data.user.password_hash).toBeUndefined();
    const cookie = res.headers.get('set-cookie');
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/SameSite=Strict/);
    expect((await api.get('/categories')).data.length).toBeGreaterThan(5);
  });

  it('ferme les inscriptions après le premier compte (mono-utilisateur)', async () => {
    await register();
    const other = client(env);
    expect((await other.get('/auth/status')).data.registrationOpen).toBe(false);
    const res = await other.post('/auth/register', { ...OWNER, email: 'x@example.com' });
    expect(res.status).toBe(403);
  });

  it('valide les entrées', async () => {
    expect((await api.post('/auth/register', { ...OWNER, password: '123' })).status).toBe(400);
    expect((await api.post('/auth/register', { ...OWNER, email: 'pas-un-email' })).status).toBe(400);
  });

  it('connecte, normalise l’email et refuse un mauvais mot de passe', async () => {
    await register();
    const other = client(env);
    expect((await other.post('/auth/login', { email: 'DAVID@example.com ', password: OWNER.password })).status).toBe(200);
    expect((await other.get('/auth/me')).data.user.email).toBe(OWNER.email);
    const bad = await client(env).post('/auth/login', { email: OWNER.email, password: 'faux-faux' });
    expect(bad.status).toBe(401);
  });

  it('bloque après 10 échecs', async () => {
    await register();
    const attacker = client(env);
    for (let i = 0; i < 10; i++) await attacker.post('/auth/login', { email: OWNER.email, password: `x${i}` });
    const res = await attacker.post('/auth/login', OWNER);
    expect(res.status).toBe(429);
  });

  it('exige une session et la supprime à la déconnexion', async () => {
    expect((await api.get('/transactions')).status).toBe(401);
    await register();
    expect((await api.get('/transactions')).status).toBe(200);
    await api.post('/auth/logout');
    expect((await api.get('/transactions')).status).toBe(401);
  });

  it('refuse les écritures venant d’une autre origine', async () => {
    await register();
    const res = await api.post('/categories', { name: 'X', type: 'EXPENSE' }, { Origin: 'https://evil.example' });
    expect(res.status).toBe(403);
  });
});

describe('settings', () => {
  beforeEach(register);

  it('change de pays → devise du pays', async () => {
    const res = await api.patch('/settings', { country: 'FR' });
    expect(res.data.user).toMatchObject({ country: 'FR', currency: 'EUR' });
  });

  it('permet de forcer une autre devise', async () => {
    const res = await api.patch('/settings', { currency: 'USD' });
    expect(res.data.user).toMatchObject({ country: 'BJ', currency: 'USD' });
    expect((await api.patch('/settings', { currency: 'BTC' })).status).toBe(400);
  });

  it('change le mot de passe et déconnecte les autres sessions', async () => {
    const phone = client(env);
    await phone.post('/auth/login', OWNER);
    const res = await api.post('/settings/password', { currentPassword: OWNER.password, newPassword: 'nouveau-mdp-123' });
    expect(res.status).toBe(200);
    expect((await api.get('/auth/me')).status).toBe(200); // session courante renouvelée
    expect((await phone.get('/auth/me')).status).toBe(401); // autre appareil déconnecté
    expect((await client(env).post('/auth/login', { email: OWNER.email, password: 'nouveau-mdp-123' })).status).toBe(200);
  });
});

describe('transactions', () => {
  beforeEach(register);

  it('stocke les montants sans erreur d’arrondi et déduit le type de la catégorie', async () => {
    const salaire = await cat('Salaire');
    const res = await api.post('/transactions', { amount: '250 000', categoryId: salaire.id, date: '2026-12-01' });
    expect(res.status).toBe(201);
    expect(res.data).toMatchObject({ amount: 250000, type: 'INCOME', date: '2026-12-01' });
  });

  it('rejette les entrées invalides (y compris en modification)', async () => {
    const food = await cat('Nourriture');
    expect((await api.post('/transactions', { amount: -5, categoryId: food.id })).status).toBe(400);
    expect((await api.post('/transactions', { amount: 5, categoryId: 99999 })).status).toBe(400);
    expect((await api.post('/transactions', { amount: 5, categoryId: food.id, date: '2026-02-31' })).status).toBe(400);
    const { data: tx } = await api.post('/transactions', { amount: 5, categoryId: food.id });
    expect((await api.put(`/transactions/${tx.id}`, { amount: 0 })).status).toBe(400);
    expect((await api.put('/transactions/abc', { amount: 1 })).status).toBe(400);
    expect((await api.del('/transactions/99999')).status).toBe(404);
  });

  it('filtre par période en incluant le dernier jour, pagine et totalise', async () => {
    const food = await cat('Nourriture');
    const sal = await cat('Salaire');
    await api.post('/transactions', { amount: 1000, categoryId: food.id, date: '2026-11-30', description: 'Marché' });
    await api.post('/transactions', { amount: 2000, categoryId: food.id, date: '2026-12-31', description: 'Réveillon' });
    await api.post('/transactions', { amount: 300000, categoryId: sal.id, date: '2026-12-25' });

    const res = await api.get('/transactions?from=2026-12-01&to=2026-12-31');
    expect(res.data.total).toBe(2);
    expect(res.data.totals).toEqual({ income: 300000, expense: 2000, net: 298000 });

    expect((await api.get('/transactions?type=EXPENSE')).data.total).toBe(2);
    expect((await api.get('/transactions?search=marc')).data.items[0].description).toBe('Marché');
    expect((await api.get('/transactions?search=%25')).data.total).toBe(0); // % échappé
    const page = await api.get('/transactions?limit=2&offset=2');
    expect(page.data.items).toHaveLength(1);
    expect(page.data.total).toBe(3);
  });

  it('exporte en CSV', async () => {
    const food = await cat('Nourriture');
    await api.post('/transactions', { amount: 1500, categoryId: food.id, date: '2026-12-02', description: 'Pain; lait' });
    const res = await api.get('/transactions/export.csv');
    expect(res.headers.get('content-type')).toMatch(/text\/csv/);
    expect(res.data).toContain('Montant (XOF)');
    expect(res.data).toContain('2026-12-02;Dépense;Nourriture;"Pain; lait";-1500');
  });

  it('isole les données de chaque utilisateur', async () => {
    const { mf: mf2, env: env2 } = await createTestEnv({ ALLOW_REGISTRATION: 'true' });
    try {
      const a = client(env2);
      const b = client(env2);
      await a.post('/auth/register', OWNER);
      await b.post('/auth/register', { ...OWNER, email: 'b@example.com' });
      const aCat = (await a.get('/categories')).data[0];
      const { data: tx } = await a.post('/transactions', { amount: 10, categoryId: aCat.id });
      expect((await b.get('/transactions')).data.total).toBe(0);
      expect((await b.put(`/transactions/${tx.id}`, { amount: 1 })).status).toBe(404);
      expect((await b.post('/transactions', { amount: 1, categoryId: aCat.id })).status).toBe(400);
      expect((await b.del(`/categories/${aCat.id}`)).status).toBe(404);
    } finally {
      await mf2.dispose();
    }
  });
});

describe('categories', () => {
  beforeEach(register);

  it('empêche les doublons, le changement de type et la suppression si utilisée', async () => {
    expect((await api.post('/categories', { name: 'nourriture', type: 'EXPENSE' })).status).toBe(409);
    const food = await cat('Nourriture');
    await api.post('/transactions', { amount: 10, categoryId: food.id });
    expect((await api.put(`/categories/${food.id}`, { type: 'INCOME' })).status).toBe(400);
    expect((await api.put(`/categories/${food.id}`, { color: '#000000' })).data.color).toBe('#000000');
    expect((await api.del(`/categories/${food.id}`)).status).toBe(400);
    const { data: c } = await api.post('/categories', { name: 'Vacances', type: 'EXPENSE', color: '#123456', icon: '✈️' });
    expect((await api.del(`/categories/${c.id}`)).status).toBe(200);
    expect((await api.post('/categories', { name: 'X', type: 'EXPENSE', color: 'red' })).status).toBe(400);
  });
});

describe('dashboard', () => {
  beforeEach(register);

  it('agrège la période, la précédente, le solde, les catégories et les mois', async () => {
    const food = await cat('Nourriture');
    const transport = await cat('Transport');
    const sal = await cat('Salaire');
    await api.post('/transactions', { amount: 200000, categoryId: sal.id, date: '2026-11-28' });
    await api.post('/transactions', { amount: 300000, categoryId: sal.id, date: '2026-12-01' });
    await api.post('/transactions', { amount: 15000, categoryId: food.id, date: '2026-12-10' });
    await api.post('/transactions', { amount: 5000, categoryId: transport.id, date: '2026-12-31' });
    await api.post('/transactions', { amount: 999, categoryId: food.id, date: '2027-01-02' });

    const { data } = await api.get('/dashboard?from=2026-12-01&to=2026-12-31&months=3');
    expect(data.summary).toEqual({ income: 300000, expense: 20000, net: 280000, count: 3 });
    expect(data.previous).toMatchObject({ income: 200000, expense: 0, net: 200000 });
    expect(data.balance).toBe(480000); // tout jusqu'au 31/12, pas après
    expect(data.expensesByCategory.map((e) => [e.name, e.total])).toEqual([
      ['Nourriture', 15000],
      ['Transport', 5000],
    ]);
    expect(data.monthly).toEqual([
      { month: '2026-10', income: 0, expense: 0 },
      { month: '2026-11', income: 200000, expense: 0 },
      { month: '2026-12', income: 300000, expense: 20000 },
    ]);
    expect(data.recent[0].date).toBe('2027-01-02');
  });
});

describe('inscription et session', () => {
  it('applique le pays choisi à l’inscription', async () => {
    const res = await api.post('/auth/register', { ...OWNER, country: 'CM' });
    expect(res.data.user).toMatchObject({ country: 'CM', currency: 'XAF' });
  });

  it('« Se souvenir de moi » décoché → cookie de session (sans Max-Age)', async () => {
    await register();
    const short = await client(env).post('/auth/login', { ...OWNER, remember: false });
    expect(short.headers.get('set-cookie')).not.toMatch(/Max-Age/);
    const long = await client(env).post('/auth/login', OWNER);
    expect(long.headers.get('set-cookie')).toMatch(/Max-Age=2592000/);
  });
});

describe('sauvegardes', () => {
  beforeEach(register);

  it('sauvegarde toute la base dans la base BACKUP et la relit à l’identique', async () => {
    const { runBackup, readBackup } = await import('../worker/lib/backup.js');
    const food = await cat('Nourriture');
    await api.post('/transactions', { amount: 1500, categoryId: food.id, description: 'Pain' });

    const res = await api.post('/backups');
    expect(res.status).toBe(201);
    expect(res.data.backup).toMatchObject({ reason: 'manual', counts: { users: 1, transactions: 1 } });

    const list = await api.get('/backups');
    expect(list.data.backups).toHaveLength(1);
    expect(list.data.retention).toBe(30);

    const dump = await readBackup(env, res.data.backup.id);
    expect(dump.tables.transactions[0]).toMatchObject({ amount_cents: 150000, description: 'Pain' });
    expect(dump.tables.users[0].email).toBe(OWNER.email);

    // Sauvegarde automatique (cron)
    const auto = await runBackup(env, 'auto');
    expect(auto.reason).toBe('auto');
  });

  it('limite les sauvegardes manuelles rapprochées et garde 30 sauvegardes max', async () => {
    const { runBackup, RETENTION } = await import('../worker/lib/backup.js');
    await api.post('/backups');
    expect((await api.post('/backups')).status).toBe(429);
    for (let i = 0; i < RETENTION + 3; i++) await runBackup(env, 'auto');
    const { n } = await env.BACKUP.prepare('SELECT COUNT(*) AS n FROM backups').first();
    expect(n).toBe(RETENTION);
    const orphans = await env.BACKUP.prepare(
      'SELECT COUNT(*) AS n FROM backup_chunks WHERE backup_id NOT IN (SELECT id FROM backups)'
    ).first();
    expect(orphans.n).toBe(0);
  });

  it('réserve les sauvegardes au propriétaire', async () => {
    const { mf: mf2, env: env2 } = await createTestEnv({ ALLOW_REGISTRATION: 'true' });
    try {
      const owner = client(env2);
      const other = client(env2);
      await owner.post('/auth/register', OWNER);
      await other.post('/auth/register', { ...OWNER, email: 'b@example.com' });
      expect((await other.get('/backups')).status).toBe(403);
      expect((await owner.get('/backups')).status).toBe(200);
    } finally {
      await mf2.dispose();
    }
  });
});
