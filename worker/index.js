// Point d'entrée du Worker Cloudflare.
import app from './app.js';
import { runBackup } from './lib/backup.js';

export default {
  fetch: app.fetch,

  // Déclenché par le cron défini dans wrangler.jsonc → sauvegarde quotidienne
  async scheduled(_event, env, ctx) {
    ctx.waitUntil(
      runBackup(env, 'auto').then(
        (b) => console.log('Sauvegarde OK', b),
        (e) => console.error('Sauvegarde échouée', e)
      )
    );
  },
};
