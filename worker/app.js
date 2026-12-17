// Application Hono : toutes les routes /api/*. Le reste (le site React) est servi
// directement par Cloudflare depuis ./dist (voir wrangler.jsonc → assets).
import { Hono } from 'hono';
import { secureHeaders } from 'hono/secure-headers';
import { HttpError } from './lib/errors.js';
import auth from './routes/auth.js';
import settings from './routes/settings.js';
import categories from './routes/categories.js';
import transactions from './routes/transactions.js';
import dashboard from './routes/dashboard.js';
import backups from './routes/backups.js';

const app = new Hono().basePath('/api');

app.use(secureHeaders());

// Protection CSRF : en plus du cookie SameSite=Strict, toute écriture doit être du JSON
// envoyé depuis la même origine.
app.use(async (c, next) => {
  if (!['GET', 'HEAD', 'OPTIONS'].includes(c.req.method)) {
    const origin = c.req.header('origin');
    if (origin && origin !== new URL(c.req.url).origin) {
      return c.json({ error: 'Origine non autorisée' }, 403);
    }
  }
  await next();
  c.header('Cache-Control', 'no-store');
});

app.get('/health', (c) => c.json({ status: 'ok' }));
app.route('/auth', auth);
app.route('/settings', settings);
app.route('/categories', categories);
app.route('/transactions', transactions);
app.route('/dashboard', dashboard);
app.route('/backups', backups);

app.notFound((c) => c.json({ error: `Route introuvable : ${c.req.method} ${c.req.path}` }, 404));

app.onError((err, c) => {
  if (err instanceof HttpError) return c.json({ error: err.message }, err.status);
  console.error('Erreur inattendue', err);
  return c.json({ error: 'Erreur interne du serveur' }, 500);
});

export default app;
