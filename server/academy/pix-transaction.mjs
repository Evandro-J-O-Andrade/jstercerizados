// The adapter MUST run the entire callback in one database transaction.
// A sequence of unrelated PostgREST calls cannot implement this contract.
// Only use as the "transact" port of processPixNotification after a trusted provider GET.
export function createPixTransaction(database) {
  return async function transact(expected, event, decide) {
    if (
      event?.authentic !== true ||
      event.type !== 'order' ||
      event.externalId !== expected.externalId ||
      !event.eventId
    )
      throw new Error('Evento de pagamento inválido');
    return database.transaction(async (tx) => {
      const locked = await tx.lockBoundOrder(expected);
      if (
        !locked ||
        ![
          'tenantId',
          'merchantId',
          'environment',
          'currency',
          'reference',
          'externalId',
          'attemptId',
          'personId',
          'courseId',
          'cents',
        ].every((k) => locked[k] != null && locked[k] === expected[k])
      )
        throw new Error('Pedido alterado durante a conciliação');
      const decision = decide(locked);
      if (!decision?.paymentId || decision.reference !== locked.reference)
        throw new Error('Decisão de conciliação inválida');
      // Deduplicate transport retries independently of the payment-level uniqueness constraint.
      const first = await tx.claimEvent(locked, event.eventId);
      if (first === false) return { kind: 'unchanged' };
      if (first !== true)
        throw new Error('Não foi possível registrar o evento');
      const paymentId = decision.paymentId;
      switch (decision.kind) {
        case 'settle': {
          if (locked.state !== 'pending' || locked.settledPaymentId)
            throw new Error('Pedido incompatível com a baixa');
          // Must fail if the payment has already been consumed by another order.
          await tx.recordReceiptOnce(locked, paymentId);
          const eligible = await tx.canFulfil(locked);
          if (eligible === true) {
            const enrollmentId = await tx.enrollOnceWithoutUnsuspending(locked);
            if (!enrollmentId) throw new Error('Matrícula não confirmada');
            await tx.grantPurchasedCourseOnce(locked, enrollmentId, paymentId);
            await tx.markSettled(locked, paymentId);
            await tx.enqueueOnce(locked, paymentId, 'course_available');
          } else {
            // Account for real receipts even if the course closed or membership changed.
            await tx.markPaidForReview(locked, paymentId);
            await tx.enqueueOnce(locked, paymentId, 'fulfilment_review');
            return { kind: 'review' };
          }
          break;
        }
        case 'reverse':
          if (
            locked.state !== 'settled' ||
            locked.settledPaymentId !== paymentId
          )
            throw new Error('Pagamento incompatível com o estorno');
          await tx.recordReversalOnce(locked, paymentId);
          await tx.revokeOnlyThisPurchase(locked, paymentId);
          await tx.markRefunded(locked, paymentId);
          await tx.enqueueOnce(locked, paymentId, 'course_refunded');
          break;
        case 'close':
          if (locked.state !== 'pending')
            throw new Error('Pedido já encerrado');
          await tx.closeUnpaid(locked, paymentId);
          break;
        case 'review':
          await tx.enqueueOnce(locked, paymentId, 'payment_review');
          break;
        case 'wait':
        case 'unchanged':
          break;
        default:
          throw new Error('Resultado de pagamento não reconhecido');
      }
      return { kind: decision.kind };
    });
  };
}
