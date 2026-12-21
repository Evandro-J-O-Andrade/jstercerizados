import assert from 'node:assert/strict';
import test from 'node:test';
import { authorizeSeoRebuildRequest } from './seo-rebuild-auth.mjs';

test('SEO rebuild rejects missing server secret and malformed or absent event id', () => {
  const base = { eventType: 'cms.seo.publication.changed' };
  assert.equal(authorizeSeoRebuildRequest({ ...base, secret: '', authorization: 'Bearer x', eventId: 'c896c8c8-fffe-47f2-99fb-49deb55432b9' }).status, 503);
  assert.equal(authorizeSeoRebuildRequest({ ...base, secret: 'secret', authorization: 'Bearer wrong', eventId: 'c896c8c8-fffe-47f2-99fb-49deb55432b9' }).status, 401);
  assert.equal(authorizeSeoRebuildRequest({ ...base, secret: 'secret', authorization: 'Bearer secret', eventId: '' }).status, 400);
  assert.equal(authorizeSeoRebuildRequest({ ...base, secret: 'secret', authorization: 'Bearer secret', eventId: 'c896c8c8-fffe-47f2-99fb-49deb55432b9', eventType: 'validation.test' }).status, 400);
});

test('SEO rebuild accepts only a matching internal bearer token and UUID event id', () => {
  assert.deepEqual(
    authorizeSeoRebuildRequest({
      secret: 'server-only-secret',
      authorization: 'Bearer server-only-secret',
      eventId: 'c896c8c8-fffe-47f2-99fb-49deb55432b9',
      eventType: 'cms.seo.publication.changed',
    }),
    {
      authorized: true,
      status: 200,
      eventId: 'c896c8c8-fffe-47f2-99fb-49deb55432b9',
      eventType: 'cms.seo.publication.changed',
    },
  );
});
