// Validation des entrées avec zod. Les messages sont en français et renvoyés tels quels.
import { z } from 'zod';
import { badRequest } from './errors.js';
import { isValidDate } from './dates.js';
import { parseAmountToCents } from './money.js';

export { z };

export const zDate = z.string().refine(isValidDate, { error: 'Date invalide (format AAAA-MM-JJ)' });
export const zType = z.enum(['INCOME', 'EXPENSE'], { error: 'Le type doit être INCOME ou EXPENSE' });
export const zId = z.coerce.number({ error: 'Identifiant invalide' }).int('Identifiant invalide').positive('Identifiant invalide');
export const zAmountCents = z
  .union([z.number(), z.string()], { error: 'Montant invalide' })
  .transform((v, ctx) => {
    const cents = parseAmountToCents(v);
    if (cents === null) {
      ctx.addIssue({ code: 'custom', message: 'Le montant doit être un nombre positif' });
      return z.NEVER;
    }
    return cents;
  });

/** Valide `data` avec `schema` ou lève une 400 avec le premier message d'erreur. */
export function parse(schema, data) {
  const result = schema.safeParse(data ?? {});
  if (!result.success) {
    const issue = result.error.issues[0];
    const field = issue.path?.length ? `${issue.path.join('.')} : ` : '';
    throw badRequest(`${field}${issue.message}`);
  }
  return result.data;
}

/** Lit le corps JSON de la requête (400 si illisible). */
export async function jsonBody(c) {
  try {
    return await c.req.json();
  } catch {
    throw badRequest('Corps de requête JSON invalide');
  }
}
