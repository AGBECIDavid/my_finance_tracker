// Lance l'app Hono dans Node contre une vraie base D1 locale (Miniflare, fournie par wrangler).
import { readFileSync, readdirSync } from 'node:fs';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';
import app from '../worker/app.js';

export async function createTestEnv(extraEnv = {}) {
  const mf = new Miniflare(
    convertV4MiniflareOptions({
      modules: true,
      script: 'export default { fetch() { return new Response("") } }',
      d1Databases: ['DB', 'BACKUP'],
    })
  );
  const DB = await mf.getD1Database('DB');
  for (const file of readdirSync('migrations').sort()) {
    const sql = readFileSync(`migrations/${file}`, 'utf8')
      .split('\n')
      .filter((l) => !l.trim().startsWith('--'))
      .join('\n');
    for (const stmt of sql.split(';').map((s) => s.trim()).filter(Boolean)) {
      await DB.prepare(stmt).run();
    }
  }
  const BACKUP = await mf.getD1Database('BACKUP');
  const env = { DB, BACKUP, JWT_SECRET: 'test-secret-test-secret-test-secret-123', ...extraEnv };
  return { mf, env };
}

/** Petit client HTTP qui garde le cookie de session entre les appels. */
export function client(env) {
  let cookie = '';
  const call = async (method, path, body, headers = {}) => {
    const res = await app.request(
      `http://localhost/api${path}`,
      {
        method,
        headers: {
          ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
          ...(cookie ? { Cookie: cookie } : {}),
          ...headers,
        },
        body: body !== undefined ? JSON.stringify(body) : undefined,
      },
      env
    );
    const setCookie = res.headers.get('set-cookie');
    if (setCookie) cookie = setCookie.split(';')[0].endsWith('=') ? '' : setCookie.split(';')[0];
    const type = res.headers.get('content-type') || '';
    const data = type.includes('json') ? await res.json() : await res.text();
    return { status: res.status, data, headers: res.headers };
  };
  return {
    get: (p, h) => call('GET', p, undefined, h),
    post: (p, b, h) => call('POST', p, b ?? {}, h),
    put: (p, b) => call('PUT', p, b),
    patch: (p, b) => call('PATCH', p, b),
    del: (p) => call('DELETE', p),
    get cookie() {
      return cookie;
    },
  };
}

export const OWNER = { name: 'David', email: 'david@example.com', password: 'motdepasse-solide' };
