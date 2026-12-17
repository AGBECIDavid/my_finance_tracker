// Client HTTP minimal. La session est un cookie HttpOnly envoyé automatiquement
// (même origine) : aucun token n'est stocké côté JavaScript.

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function request(method, path, { body, query } = {}) {
  const url = new URL(`/api${path}`, window.location.origin);
  for (const [k, v] of Object.entries(query ?? {})) {
    if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, v);
  }
  let res;
  try {
    res = await fetch(url, {
      method,
      credentials: 'same-origin',
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, navigator.onLine ? 'Serveur injoignable' : 'Pas de connexion internet');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && !path.startsWith('/auth/')) {
      window.dispatchEvent(new Event('auth:expired'));
    }
    throw new ApiError(res.status, data.error || `Erreur ${res.status}`);
  }
  return data;
}

export const api = {
  auth: {
    status: () => request('GET', '/auth/status'),
    me: () => request('GET', '/auth/me'),
    login: (body) => request('POST', '/auth/login', { body }),
    register: (body) => request('POST', '/auth/register', { body }),
    logout: () => request('POST', '/auth/logout', { body: {} }),
  },
  settings: {
    update: (body) => request('PATCH', '/settings', { body }),
    changePassword: (body) => request('POST', '/settings/password', { body }),
  },
  categories: {
    list: () => request('GET', '/categories'),
    create: (body) => request('POST', '/categories', { body }),
    update: (id, body) => request('PUT', `/categories/${id}`, { body }),
    remove: (id) => request('DELETE', `/categories/${id}`),
  },
  transactions: {
    list: (query) => request('GET', '/transactions', { query }),
    create: (body) => request('POST', '/transactions', { body }),
    update: (id, body) => request('PUT', `/transactions/${id}`, { body }),
    remove: (id) => request('DELETE', `/transactions/${id}`),
    exportUrl: (query) => {
      const url = new URL('/api/transactions/export.csv', window.location.origin);
      for (const [k, v] of Object.entries(query ?? {})) if (v) url.searchParams.set(k, v);
      return url.toString();
    },
  },
  backups: {
    list: () => request('GET', '/backups'),
    run: () => request('POST', '/backups', { body: {} }),
  },
  dashboard: {
    get: (query) => request('GET', '/dashboard', { query }),
  },
};
