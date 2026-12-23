// Backend only. The merchant-bound transport must validate credentials and environment.
// No credentials or real network calls are embedded. Do not use a browser-provided order.
const validId = (v) => typeof v === 'string' && /^[a-zA-Z0-9_-]{1,64}$/.test(v);
const verify = (ok) => {
  if (!ok) throw new Error('Pedido Pix inconsistente');
};
const positiveCents = (n) => Number.isSafeInteger(n) && n > 0;
const asMoney = (cents) => {
  verify(positiveCents(cents));
  return (
    String(Math.trunc(cents / 100)) + '.' + String(cents % 100).padStart(2, '0')
  );
};
function centsFrom(value) {
  if (typeof value !== 'string' || !/^\d{1,14}(\.\d{1,2})?$/.test(value))
    return null;
  const [whole, fraction = ''] = value.split('.');
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  return positiveCents(cents) ? cents : null;
}
function checkContext(order, account) {
  verify(
    order &&
      account &&
      order.currency === 'BRL' &&
      positiveCents(order.cents) &&
      ['test', 'live'].includes(order.environment) &&
      account.environment === order.environment &&
      account.currency === 'BRL' &&
      validId(order.merchantId) &&
      account.merchantId === order.merchantId &&
      validId(order.tenantId) &&
      order.tenantId === account.tenantId &&
      validId(order.personId) &&
      validId(order.courseId) &&
      validId(order.reference) &&
      validId(order.attemptId),
  );
}

// Save the reference and idempotency key before the first attempt. Reuse them on retries.
export function buildPixRequest(order, account, verifiedEmail) {
  checkContext(order, account);
  verify(
    order.state === 'pending' &&
      order.externalId == null &&
      typeof verifiedEmail === 'string' &&
      /^[^\s@]+@[^\s@]+$/.test(verifiedEmail),
  );
  const amount = asMoney(order.cents);
  return {
    method: 'POST',
    path: '/v1/orders',
    headers: { 'X-Idempotency-Key': order.attemptId },
    body: {
      type: 'online',
      processing_mode: 'automatic',
      total_amount: amount,
      external_reference: order.reference,
      payer: { email: verifiedEmail },
      transactions: {
        payments: [
          { amount, payment_method: { id: 'pix', type: 'bank_transfer' } },
        ],
      },
    },
  };
}
function checkedPayment(local, account, remote) {
  checkContext(local, account);
  verify(
    remote &&
      validId(local.externalId) &&
      remote.id === local.externalId &&
      remote.external_reference === local.reference &&
      remote.type === 'online' &&
      remote.country_code === 'BRA' &&
      centsFrom(remote.total_amount) === local.cents &&
      (remote.currency_id === undefined || remote.currency_id === 'BRL') &&
      (remote.collector_id === undefined ||
        String(remote.collector_id) === local.merchantId) &&
      (remote.live_mode === undefined ||
        remote.live_mode === (local.environment === 'live')) &&
      Array.isArray(remote.transactions?.payments) &&
      remote.transactions.payments.length === 1,
  );
  const p = remote.transactions.payments[0];
  verify(
    validId(p?.id) &&
      centsFrom(p.amount) === local.cents &&
      p.payment_method?.id === 'pix' &&
      p.payment_method.type === 'bank_transfer',
  );
  return p;
}

// Only the authenticated owner may retrieve this projection. Never log or persist the Pix payload in analytics.
export function pixInstructions(local, account, remote) {
  const p = checkedPayment(local, account, remote);
  verify(
    local.state === 'pending' &&
      remote.status === 'action_required' &&
      p.status === 'action_required' &&
      p.status_detail === 'waiting_transfer',
  );
  const { ticket_url, qr_code, qr_code_base64 } = p.payment_method;
  verify(
    typeof ticket_url === 'string' &&
      typeof qr_code === 'string' &&
      qr_code.length > 0 &&
      qr_code.length <= 4096 &&
      typeof qr_code_base64 === 'string' &&
      qr_code_base64.length <= 200000 &&
      /^[A-Za-z0-9+/]+={0,2}$/.test(qr_code_base64),
  );
  const ticket = new URL(ticket_url);
  const prefix =
    local.environment === 'test' ? '/sandbox/payments/' : '/payments/';
  verify(
    ticket.origin === 'https://www.mercadopago.com.br' &&
      !ticket.username &&
      !ticket.password &&
      ticket.pathname.startsWith(prefix) &&
      /^\d+\/ticket$/.test(ticket.pathname.slice(prefix.length)),
  );
  return { ticket: ticket.href, copyPaste: qr_code, qrBase64: qr_code_base64 };
}

// Decide only from a fresh authenticated GET, never from redirect parameters or webhook body.
// Result is an instruction for an atomic repository, not a grant or a write by itself.
export function reconcilePix(local, account, remote) {
  const p = checkedPayment(local, account, remote);
  const action = (kind) => ({
    kind,
    paymentId: p.id,
    reference: local.reference,
  });
  if (local.settledPaymentId && local.settledPaymentId !== p.id)
    return action('review');
  if (
    remote.status_detail === 'partially_refunded' ||
    p.status_detail === 'partially_refunded'
  )
    return action('review');
  if (remote.status === 'refunded' || p.status === 'refunded') {
    if (local.state === 'refunded') return action('unchanged');
    return action(
      local.state === 'settled' &&
        local.settledPaymentId === p.id &&
        remote.status === 'refunded' &&
        p.status === 'refunded'
        ? 'reverse'
        : 'review',
    );
  }
  if (
    remote.status === 'processed' &&
    remote.status_detail === 'accredited' &&
    p.status === 'processed' &&
    p.status_detail === 'accredited'
  ) {
    if (local.state === 'settled' && local.settledPaymentId === p.id)
      return action('unchanged');
    if (local.state !== 'pending' || local.settledPaymentId)
      return action('review');
    return action('settle');
  }
  if (local.state !== 'pending') return action('review');
  if (
    ['expired', 'canceled', 'cancelled', 'failed'].includes(remote.status) &&
    ['expired', 'canceled', 'cancelled', 'failed'].includes(p.status)
  )
    return action('close');
  if (
    ['created', 'processing', 'action_required'].includes(remote.status) &&
    ['created', 'processing', 'action_required'].includes(p.status)
  )
    return action('wait');
  return action('review');
}

// Adapter contract: verify uses the provider SDK, readOrder uses the expected merchant,
// transact re-loads the local record FOR UPDATE and atomically records the event and effects.
// A periodic reconciliation job may call reconcilePix from an authenticated GET independently.
export async function processPixNotification(request, account, ports) {
  const event = await ports.verify(request, account);
  verify(
    event?.authentic === true &&
      event.type === 'order' &&
      validId(event.externalId) &&
      validId(event.eventId),
  );
  const order = await ports.findBoundOrder(account, event.externalId);
  checkContext(order, account);
  verify(order.externalId === event.externalId);
  return ports.withOrderLock(order, async () => {
    const fresh = await ports.readOrder(account, event.externalId);
    return ports.transact(order, event, (locked) => {
      verify(
        locked.reference === order.reference &&
          locked.externalId === event.externalId &&
          locked.personId === order.personId &&
          locked.courseId === order.courseId &&
          locked.attemptId === order.attemptId &&
          locked.cents === order.cents,
      );
      return reconcilePix(locked, account, fresh);
    });
  });
}
