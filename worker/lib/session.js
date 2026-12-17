// Session = JWT signé (HS256) dans un cookie HttpOnly/Secure/SameSite=Strict.
// Le token n'est jamais accessible au JavaScript du navigateur (pas de localStorage).
import { sign, verify } from 'hono/jwt';
import { getCookie, setCookie, deleteCookie } from 'hono/cookie';
import { unauthorized } from './errors.js';

export const COOKIE_NAME = 'mft_session';
const MAX_AGE = 60 * 60 * 24 * 30; // 30 jours

function secret(c) {
  const s = c.env.JWT_SECRET;
  if (!s || s.length < 32) {
    throw new Error('JWT_SECRET manquant ou trop court (32 caractères minimum)');
  }
  return s;
}

export async function startSession(c, user) {
  const now = Math.floor(Date.now() / 1000);
  const token = await sign({ sub: user.id, ver: user.session_version, iat: now, exp: now + MAX_AGE }, secret(c), 'HS256');
  setCookie(c, COOKIE_NAME, token, {
    httpOnly: true,
    secure: true,
    sameSite: 'Strict',
    path: '/',
    maxAge: MAX_AGE,
  });
}

export function endSession(c) {
  deleteCookie(c, COOKIE_NAME, { path: '/', secure: true });
}

/** Middleware : exige une session valide et place l'utilisateur dans c.get('user'). */
export async function requireAuth(c, next) {
  const token = getCookie(c, COOKIE_NAME);
  if (!token) throw unauthorized();
  let payload;
  try {
    payload = await verify(token, secret(c), 'HS256');
  } catch {
    endSession(c);
    throw unauthorized('Session expirée, reconnecte-toi');
  }
  const user = await c.env.DB.prepare(
    'SELECT id, email, name, country, currency, session_version, created_at FROM users WHERE id = ?'
  ).bind(payload.sub).first();
  // session_version change quand le mot de passe change → anciennes sessions invalidées
  if (!user || user.session_version !== payload.ver) {
    endSession(c);
    throw unauthorized('Session expirée, reconnecte-toi');
  }
  c.set('user', user);
  await next();
}

export const publicUser = (u) => ({
  id: u.id,
  email: u.email,
  name: u.name,
  country: u.country,
  currency: u.currency,
  createdAt: u.created_at,
});
