// Sauvegardes automatiques : copie complète de la base principale (DB) vers une
// base D1 séparée (BACKUP). Lancée chaque jour par le cron (wrangler.jsonc) et à la demande.
//
// Chaque sauvegarde = une ligne dans `backups` + le contenu JSON découpé en morceaux
// (`backup_chunks`) pour rester sous la limite de taille d'une ligne D1.

export const RETENTION = 30; // nombre de sauvegardes conservées
const CHUNK_SIZE = 500_000; // caractères par morceau
const TABLES = ['users', 'categories', 'transactions'];

async function ensureSchema(backupDb) {
  await backupDb.batch([
    backupDb.prepare(`CREATE TABLE IF NOT EXISTS backups (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
      reason TEXT NOT NULL,
      users_count INTEGER NOT NULL,
      categories_count INTEGER NOT NULL,
      transactions_count INTEGER NOT NULL,
      size_bytes INTEGER NOT NULL,
      chunk_count INTEGER NOT NULL
    )`),
    backupDb.prepare(`CREATE TABLE IF NOT EXISTS backup_chunks (
      backup_id INTEGER NOT NULL REFERENCES backups(id) ON DELETE CASCADE,
      seq INTEGER NOT NULL,
      data TEXT NOT NULL,
      PRIMARY KEY (backup_id, seq)
    )`),
  ]);
}

/** Effectue une sauvegarde complète. `reason` : 'auto' (cron) ou 'manual'. */
export async function runBackup(env, reason = 'auto') {
  if (!env.BACKUP) throw new Error('Base de sauvegarde (BACKUP) non configurée');
  await ensureSchema(env.BACKUP);

  const results = await env.DB.batch(TABLES.map((t) => env.DB.prepare(`SELECT * FROM ${t} ORDER BY id`)));
  const tables = Object.fromEntries(TABLES.map((t, i) => [t, results[i].results]));
  const json = JSON.stringify({ format: 1, createdAt: new Date().toISOString(), tables });

  const chunks = [];
  for (let i = 0; i < json.length; i += CHUNK_SIZE) chunks.push(json.slice(i, i + CHUNK_SIZE));

  const backup = await env.BACKUP.prepare(
    `INSERT INTO backups (reason, users_count, categories_count, transactions_count, size_bytes, chunk_count)
     VALUES (?, ?, ?, ?, ?, ?) RETURNING *`
  )
    .bind(reason, tables.users.length, tables.categories.length, tables.transactions.length, json.length, chunks.length)
    .first();

  const insert = env.BACKUP.prepare('INSERT INTO backup_chunks (backup_id, seq, data) VALUES (?, ?, ?)');
  await env.BACKUP.batch(chunks.map((data, seq) => insert.bind(backup.id, seq, data)));

  // Rotation : on ne garde que les RETENTION dernières sauvegardes
  const old = `SELECT id FROM backups ORDER BY id DESC LIMIT -1 OFFSET ${RETENTION}`;
  await env.BACKUP.batch([
    env.BACKUP.prepare(`DELETE FROM backup_chunks WHERE backup_id IN (${old})`),
    env.BACKUP.prepare(`DELETE FROM backups WHERE id IN (${old})`),
  ]);

  return toDto(backup);
}

export async function listBackups(env, limit = 10) {
  if (!env.BACKUP) return [];
  await ensureSchema(env.BACKUP);
  const { results } = await env.BACKUP.prepare('SELECT * FROM backups ORDER BY id DESC LIMIT ?').bind(limit).all();
  return results.map(toDto);
}

/** Relit le contenu complet d'une sauvegarde (utile pour une restauration). */
export async function readBackup(env, id) {
  const { results } = await env.BACKUP.prepare('SELECT data FROM backup_chunks WHERE backup_id = ? ORDER BY seq')
    .bind(id)
    .all();
  return results.length ? JSON.parse(results.map((r) => r.data).join('')) : null;
}

const toDto = (r) => ({
  id: r.id,
  createdAt: r.created_at,
  reason: r.reason,
  counts: { users: r.users_count, categories: r.categories_count, transactions: r.transactions_count },
  sizeBytes: r.size_bytes,
});
