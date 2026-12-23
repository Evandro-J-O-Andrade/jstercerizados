import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canReadPrivateLesson,
  enrollmentOwner,
  freeEnrollment,
  privateLessonLink,
} from './course-access.mjs';
import {
  buildPixRequest,
  pixInstructions,
  reconcilePix,
  processPixNotification,
} from './pix-orders.mjs';

// Synthetic rows used only in these tests. No network, external merchant, storage or database.
const actor = { personId: 'p1', tenantId: 't1', activeMember: true };
const course = { id: 'c1', tenant_id: 't1', status: 'published' };
const offer = {
  tenantId: 't1',
  courseId: 'c1',
  mode: 'free',
  amountCents: 0,
  active: true,
  audience: 'member',
};
const candidate = { id: 'ca1', person_id: 'p1', tenant_id: 't1' };
const ctx = {
  actor,
  course,
  lesson: { id: 'l1', tenant_id: 't1', course_id: 'c1', status: 'published' },
  enrollment: { ...freeEnrollment({ actor, course, offer }), id: 'e1' },
  grant: {
    personId: 'p1',
    tenantId: 't1',
    courseId: 'c1',
    enrollmentId: 'e1',
    active: true,
    endsAt: null,
    basis: 'settled',
  },
};

test('aluno sem candidatura mantém candidate_id nulo', () =>
  assert.equal(ctx.enrollment.candidate_id, null));
test('aceita titular com os dois vínculos', () =>
  assert.equal(
    enrollmentOwner({ actor, course, candidate }).candidate_id,
    candidate.id,
  ));
test('rejeita candidato de outra pessoa', () =>
  assert.throws(() =>
    enrollmentOwner({
      actor,
      course,
      candidate: { ...candidate, person_id: 'p2' },
    }),
  ));
test('trilha de candidato exige vínculo', () =>
  assert.throws(() =>
    freeEnrollment({
      actor,
      course,
      offer: { ...offer, audience: 'candidate' },
    }),
  ));
test('oferta paga não vira matrícula gratuita', () =>
  assert.throws(() =>
    freeEnrollment({ actor, course, offer: { ...offer, mode: 'paid' } }),
  ));
test('preço ausente não implica gratuidade', () =>
  assert.throws(() =>
    freeEnrollment({ actor, course, offer: { ...offer, amountCents: null } }),
  ));
test('autoriza somente a aula do titular', () =>
  assert.equal(canReadPrivateLesson(ctx), true));
for (const [key, field, value] of [
  ['actor', 'activeMember', false],
  ['actor', 'personId', 'p2'],
  ['course', 'status', 'draft'],
  ['lesson', 'status', 'archived'],
  ['lesson', 'course_id', 'c2'],
  ['lesson', 'tenant_id', 't2'],
  ['enrollment', 'person_id', 'p2'],
  ['enrollment', 'status', 'cancelled'],
  ['enrollment', 'status', 'suspended'],
  ['grant', 'active', false],
  ['grant', 'enrollmentId', 'e2'],
  ['grant', 'tenantId', 't2'],
  ['grant', 'basis', 'pending'],
  ['grant', 'endsAt', '2020-01-01T00:00:00Z'],
  ['grant', 'endsAt', undefined],
])
  test('recusa ' + key + '.' + field + ' = ' + value, () =>
    assert.equal(
      canReadPrivateLesson({ ...ctx, [key]: { ...ctx[key], [field]: value } }),
      false,
    ),
  );
test('assinatura recebe apenas ids autorizados e validade curta', async () => {
  const args = await privateLessonLink(ctx, (x) => x);
  assert.deepEqual(args, {
    tenantId: 't1',
    personId: 'p1',
    courseId: 'c1',
    lessonId: 'l1',
    expiresIn: 120,
  });
});
test('sem direito ativo o assinador nem é acionado', async () => {
  let called = false;
  await assert.rejects(() =>
    privateLessonLink({ ...ctx, grant: null }, () => {
      called = true;
    }),
  );
  assert.equal(called, false);
});

const account = {
  environment: 'test',
  merchantId: 'm1',
  tenantId: 't1',
  currency: 'BRL',
};
const local = {
  ...account,
  courseId: 'c1',
  personId: 'p1',
  attemptId: 'attempt',
  reference: 'ref',
  cents: 1999,
  state: 'pending',
  externalId: 'ORD1',
};
const paid = {
  id: 'ORD1',
  external_reference: 'ref',
  type: 'online',
  country_code: 'BRA',
  total_amount: '19.99',
  status: 'processed',
  status_detail: 'accredited',
  transactions: {
    payments: [
      {
        id: 'PAY1',
        amount: '19.99',
        status: 'processed',
        status_detail: 'accredited',
        payment_method: { id: 'pix', type: 'bank_transfer' },
      },
    ],
  },
};
const waiting = structuredClone(paid);
for (const obj of [waiting, waiting.transactions.payments[0]]) {
  obj.status = 'action_required';
  obj.status_detail = 'waiting_transfer';
}
Object.assign(waiting.transactions.payments[0].payment_method, {
  ticket_url: 'https://www.mercadopago.com.br/sandbox/payments/1234/ticket',
  qr_code: 'fixture',
  qr_code_base64: 'dGVzdA==',
});
test('montagem de ordem Pix preserva centavos e chave estável', () => {
  const order = { ...local, externalId: null };
  const make = () => buildPixRequest(order, account, 'test@example.invalid');
  assert.equal(make().body.total_amount, '19.99');
  assert.equal(make().headers['X-Idempotency-Key'], order.attemptId);
  assert.deepEqual(make(), make());
});
test('pedido já criado não gera outro Pix', () =>
  assert.throws(() => buildPixRequest(local, account, 'a@example.invalid')));
test('exibe os três meios de pagamento da mesma cobrança', () =>
  assert.equal(pixInstructions(local, account, waiting).copyPaste, 'fixture'));
test('recusa link fora do provedor', () => {
  const changed = structuredClone(waiting);
  changed.transactions.payments[0].payment_method.ticket_url =
    'https://example.invalid/payments/000/ticket';
  assert.throws(() => pixInstructions(local, account, changed));
});
test('sem saldo confirmado não libera', () =>
  assert.equal(reconcilePix(local, account, waiting).kind, 'wait'));
test('liquidação elegível só com conciliação', () =>
  assert.equal(reconcilePix(local, account, paid).kind, 'settle'));
for (const [field, value] of [
  ['total_amount', '19.98'],
  ['external_reference', 'other'],
  ['id', 'ORD2'],
  ['currency_id', 'USD'],
  ['collector_id', 'other'],
  ['live_mode', true],
  ['transactions', { payments: [] }],
]) {
  test('recusa divergência ' + field, () =>
    assert.throws(() =>
      reconcilePix(local, account, { ...paid, [field]: value }),
    ),
  );
}
test('não concilia outra conta ou tenant', () =>
  assert.throws(() =>
    reconcilePix(local, { ...account, tenantId: 't2' }, paid),
  ));
test('estorno parcial pede revisão', () =>
  assert.equal(
    reconcilePix(local, account, {
      ...paid,
      status_detail: 'partially_refunded',
    }).kind,
    'review',
  ));
const settled = { ...local, state: 'settled', settledPaymentId: 'PAY1' };
test('notificação repetida não faz segunda baixa', () =>
  assert.equal(reconcilePix(settled, account, paid).kind, 'unchanged'));
test('estorno integral identificado gera reversão uma vez', () => {
  const refunded = structuredClone(paid);
  refunded.status = refunded.transactions.payments[0].status = 'refunded';
  assert.equal(reconcilePix(settled, account, refunded).kind, 'reverse');
  assert.equal(
    reconcilePix({ ...settled, state: 'refunded' }, account, refunded).kind,
    'unchanged',
  );
});
test('acréscimo tardio não restaura direito revogado', () =>
  assert.equal(
    reconcilePix({ ...settled, state: 'refunded' }, account, paid).kind,
    'review',
  ));
test('status desconhecido não aprova', () =>
  assert.equal(
    reconcilePix(local, account, { ...paid, status: 'unknown' }).kind,
    'review',
  ));
test('não confia na notificação sem validação da assinatura', async () => {
  let touched = false;
  await assert.rejects(() =>
    processPixNotification({}, account, {
      verify: async () => ({ authentic: false }),
      findBoundOrder: () => {
        touched = true;
      },
    }),
  );
  assert.equal(touched, false);
});
test('retorno do site não substitui a consulta do provedor', async () => {
  const result = await processPixNotification(
    { status: 'processed' },
    account,
    {
      verify: async () => ({
        authentic: true,
        externalId: 'ORD1',
        eventId: 'ev1',
        type: 'order',
      }),
      findBoundOrder: async () => local,
      withOrderLock: async (_, fn) => fn(),
      readOrder: async () => waiting,
      transact: async (order, _event, fn) => fn(order),
    },
  );
  assert.equal(result.kind, 'wait');
});

import { courseAction } from './course-access.mjs';
const paidFlow = {
  actor,
  course,
  learningEnabled: true,
  audienceEligible: true,
  checkoutEnabled: true,
  offer: { ...offer, mode: 'paid', amountCents: 1999, currency: 'BRL' },
};
test('jornada do aluno independente até a aula sem candidatura', () => {
  const flow = [
    courseAction({ ...paidFlow, actor: null }),
    courseAction(paidFlow),
    courseAction({ ...paidFlow, order: { ...local, instructionsReady: true } }),
    courseAction({ ...paidFlow, order: settled }),
    courseAction({ ...paidFlow, ...ctx, order: settled }),
    courseAction({
      ...paidFlow,
      ...ctx,
      order: settled,
      enrollment: { ...ctx.enrollment, status: 'in_progress' },
    }),
  ];
  assert.deepEqual(flow, [
    'signup',
    'buy',
    'awaiting_pix',
    'checking',
    'enrolled',
    'in_progress',
  ]);
});
test('pagamento desligado não exibe compra', () =>
  assert.equal(
    courseAction({ ...paidFlow, checkoutEnabled: false }),
    'unavailable',
  ));
test('pedido expirado pode ser renovado', () =>
  assert.equal(
    courseAction({ ...paidFlow, order: { ...local, state: 'expired' } }),
    'expired',
  ));
test('matrícula sem direito válido não gera nova cobrança', () =>
  assert.equal(courseAction({ ...paidFlow, ...ctx, grant: null }), 'review'));
test('pedido de outro titular não libera Pix', () =>
  assert.equal(
    courseAction({ ...paidFlow, order: { ...local, personId: 'other' } }),
    'unavailable',
  ));
test('oferta grátis somente com estado confirmado', () =>
  assert.equal(courseAction({ ...paidFlow, offer }), 'free'));
test('vaga e candidato independem da compra', () =>
  assert.equal(courseAction({ ...paidFlow, candidate: null }), 'buy'));

import { createPixTransaction } from './pix-transaction.mjs';
// Transaction double with rollback, only for testing business orchestration.
function ledger({ eligible = true, failGrant = false } = {}) {
  let db = { order: structuredClone(local), events: [], effects: [] };
  const transact = createPixTransaction({
    async transaction(fn) {
      const copy = structuredClone(db);
      const append = (v) => copy.effects.push(v);
      const result = await fn({
        lockBoundOrder: async () => copy.order,
        async claimEvent(_, id) {
          if (copy.events.includes(id)) return false;
          copy.events.push(id);
          return true;
        },
        recordReceiptOnce: async () => append('receipt'),
        canFulfil: async () => eligible,
        enrollOnceWithoutUnsuspending: async () => {
          append('enrolled');
          return 'e1';
        },
        grantPurchasedCourseOnce: async () => {
          if (failGrant) throw new Error('write failed');
          append('granted');
        },
        markSettled: async (_, id) =>
          Object.assign(copy.order, { state: 'settled', settledPaymentId: id }),
        markPaidForReview: async (_, id) =>
          Object.assign(copy.order, { state: 'review', settledPaymentId: id }),
        enqueueOnce: async (_order, _id, kind) => append(kind),
        recordReversalOnce: async () => append('reversal'),
        revokeOnlyThisPurchase: async (_, id) => append('revoked:' + id),
        markRefunded: async () => {
          copy.order.state = 'refunded';
        },
        closeUnpaid: async () => {
          copy.order.state = 'expired';
        },
      });
      db = copy;
      return result;
    },
  });
  const deliver = (eventId, remote, expected = local) =>
    transact(
      expected,
      { eventId, authentic: true, type: 'order', externalId: 'ORD1' },
      (row) => reconcilePix(row, account, remote),
    );
  return { read: () => db, deliver };
}
test('um pagamento, dois IDs de evento e uma repetição geram uma baixa e uma matrícula', async () => {
  const db = ledger();
  await db.deliver('a', paid);
  await db.deliver('a', paid);
  await db.deliver('b', paid);
  assert.deepEqual(db.read().effects, [
    'receipt',
    'enrolled',
    'granted',
    'course_available',
  ]);
  assert.deepEqual(db.read().events, ['a', 'b']);
});
test('falha na concessão reverte a unidade inteira no adaptador de teste', async () => {
  const db = ledger({ failGrant: true });
  await assert.rejects(() => db.deliver('a', paid));
  assert.deepEqual(db.read(), { order: local, events: [], effects: [] });
});
test('membro inativo após pagar exige conciliação humana, sem perder a baixa', async () => {
  const db = ledger({ eligible: false });
  await db.deliver('a', paid);
  assert.deepEqual(db.read().effects, ['receipt', 'fulfilment_review']);
  assert.equal(db.read().order.state, 'review');
});
test('reversão repetida revoga apenas a compra e não duplica o lançamento', async () => {
  const db = ledger();
  await db.deliver('a', paid);
  const rev = structuredClone(paid);
  rev.status = rev.transactions.payments[0].status = 'refunded';
  await db.deliver('b', rev);
  await db.deliver('c', rev);
  assert.deepEqual(db.read().effects.slice(4), [
    'reversal',
    'revoked:PAY1',
    'course_refunded',
  ]);
});
test('troca de tenant antes da transação impede todos os efeitos', async () => {
  const db = ledger();
  await assert.rejects(() =>
    db.deliver('a', paid, { ...local, tenantId: 'other' }),
  );
  assert.deepEqual(db.read().events, []);
});
test('pedido em espera não gera recebível quitado nem matrícula', async () => {
  const db = ledger();
  await db.deliver('a', waiting);
  assert.deepEqual(db.read().effects, []);
  await db.deliver('b', paid);
  assert.equal(db.read().order.state, 'settled');
});
