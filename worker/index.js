// Point d'entrée du Worker Cloudflare.
import app from './app.js';

export default {
  fetch: app.fetch,
};
