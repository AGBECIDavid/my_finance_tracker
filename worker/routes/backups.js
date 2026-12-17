import { Hono } from 'hono';
import { requireAuth } from '../lib/session.js';
import { forbidden, tooMany } from '../lib/errors.js';
import { listBackups, runBackup, RETENTION } from '../lib/backup.js';

const backups = new Hono();
backups.use(requireAuth);

// Les sauvegardes concernent toute l'instance : réservées au propriétaire (premier compte).
backups.use(async (c, next) => {
  const owner = await c.env.DB.prepare('SELECT MIN(id) AS id FROM users').first();
  if (owner.id !== c.get('user').id) throw forbidden('Réservé au propriétaire du compte');
  await next();
});

backups.get('/', async (c) =>
  c.json({
    schedule: 'Tous les jours à 02:17 UTC (03:17 au Bénin)',
    retention: RETENTION,
    backups: await listBackups(c.env),
  })
);

backups.post('/', async (c) => {
  const [last] = await listBackups(c.env, 1);
  if (last && Date.now() - Date.parse(last.createdAt) < 60_000) {
    throw tooMany('Une sauvegarde vient déjà d’être faite, réessaie dans une minute');
  }
  return c.json({ backup: await runBackup(c.env, 'manual') }, 201);
});

export default backups;
