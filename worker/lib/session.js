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

const SHORT_SESSION = 60 * 60 * 12; // 12 h si « Se souvenir de moi » n'est pas coché

/**
 * Ouvre une session. `remember` : cookie persistant 30 jours ; sinon cookie de session
 * (supprimé à la fermeture du navigateur) et jeton valable 12 h.
 */
export async function startSession(c, user, { remember = true } = {}) {
  const now = Math.floor(Date.now() / 1000);
  const ttl = remember ? MAX_AGE : SHORT_SESSION;
  const token = await sign(
    { sub: user.id, ver: user.session_version, rem: remember ? 1 : 0, iat: now, exp: now + ttl },
    secret(c),
    'HS256'
  );
  setCookie(c, COOKIE_NAME, token, {
    httpOnly: true,
    secure: true,
    sameSite: 'Strict',
    path: '/',
    ...(remember ? { maxAge: MAX_AGE } : {}),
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
  c.set('remember', payload.rem !== 0);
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
