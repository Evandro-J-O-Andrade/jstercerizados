import { timingSafeEqual } from 'node:crypto';

const EVENT_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Fail-closed gate for the internal outbox-to-rebuild callback. */
export function authorizeSeoRebuildRequest({ secret, authorization, eventId, eventType }) {
  if (typeof secret !== 'string' || !secret.trim()) {
    return { authorized: false, status: 503, error: 'SEO rebuild worker is not configured.' };
  }

  const match = typeof authorization === 'string'
    ? /^Bearer ([^\s]+)$/i.exec(authorization.trim())
    : null;
  if (!match) {
    return { authorized: false, status: 401, error: 'Internal authorization required.' };
  }
  const expected = Buffer.from(secret, 'utf8');
  const provided = Buffer.from(match[1], 'utf8');
  if (provided.length !== expected.length || !timingSafeEqual(provided, expected)) {
    return { authorized: false, status: 401, error: 'Internal authorization required.' };
  }
  if (typeof eventId !== 'string' || !EVENT_ID_PATTERN.test(eventId)) {
    return { authorized: false, status: 400, error: 'A valid outbox event id is required.' };
  }
  if (eventType !== 'cms.seo.publication.changed') {
    return { authorized: false, status: 400, error: 'Unsupported event type.' };
  }
  return { authorized: true, status: 200, eventId, eventType };
}
