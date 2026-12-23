// Use only server-loaded rows, validated identity and effective membership.
// These predicates are an extra guard. The database must enforce the same rules.
const id = (value) => typeof value === 'string' && value.trim().length > 0;
const validTime = (value, now) =>
  value === null ||
  (typeof value === 'string' && value.endsWith('Z') && Date.parse(value) > now);

export function enrollmentOwner({ actor, course, candidate = null }) {
  if (
    !actor ||
    !course ||
    !id(course.id) ||
    !id(actor.personId) ||
    !id(actor.tenantId) ||
    actor.activeMember !== true ||
    actor.tenantId !== course.tenant_id ||
    course.status !== 'published'
  ) {
    throw new Error('Vínculo ou curso indisponível');
  }
  if (
    candidate !== null &&
    (!id(candidate.id) ||
      candidate.person_id !== actor.personId ||
      candidate.tenant_id !== course.tenant_id)
  ) {
    throw new Error('Vínculo de candidato inválido');
  }
  return {
    tenant_id: course.tenant_id,
    course_id: course.id,
    person_id: actor.personId,
    candidate_id: candidate?.id ?? null,
  };
}

export function freeEnrollment({ actor, course, candidate, offer }) {
  const owner = enrollmentOwner({ actor, course, candidate });
  if (
    offer?.mode !== 'free' ||
    offer.active !== true ||
    offer.tenantId !== owner.tenant_id ||
    offer.courseId !== owner.course_id ||
    offer.amountCents !== 0 ||
    !['member', 'candidate'].includes(offer.audience) ||
    (offer.audience === 'candidate' && !owner.candidate_id)
  ) {
    throw new Error('Matrícula gratuita indisponível');
  }
  // Insert through the trusted repository under a lock. Do not overwrite suspensions.
  return { ...owner, status: 'enrolled' };
}

export function canReadPrivateLesson(
  { actor, course, lesson, enrollment, grant },
  now = Date.now(),
) {
  if (!Number.isFinite(now) || !lesson || !enrollment || !grant) return false;
  let owner;
  try {
    owner = enrollmentOwner({ actor, course });
  } catch {
    return false;
  }
  if (
    !id(lesson.id) ||
    !id(enrollment.id) ||
    lesson.status !== 'published' ||
    lesson.course_id !== owner.course_id ||
    lesson.tenant_id !== owner.tenant_id ||
    enrollment.course_id !== owner.course_id ||
    enrollment.tenant_id !== owner.tenant_id ||
    enrollment.person_id !== owner.person_id ||
    !['enrolled', 'in_progress', 'completed'].includes(enrollment.status)
  )
    return false;
  // grant is a server-side projection of an authorized entitlement, not a JWT claim.
  return (
    grant.active === true &&
    grant.enrollmentId === enrollment.id &&
    grant.tenantId === owner.tenant_id &&
    grant.personId === owner.person_id &&
    grant.courseId === owner.course_id &&
    validTime(grant.endsAt, now) &&
    ['free', 'settled', 'corporate', 'scholarship'].includes(grant.basis)
  );
}

export async function privateLessonLink(context, signer) {
  if (!canReadPrivateLesson(context)) throw new Error('Aula indisponível');
  // Signer resolves the actual object key from these IDs. No URL or path from client.
  return signer({
    tenantId: context.course.tenant_id,
    courseId: context.course.id,
    lessonId: context.lesson.id,
    personId: context.actor.personId,
    expiresIn: 120,
  });
}

// Construct the primary CTA from server rows. Public previews can be shown separately.
// scope rules and identity were verified by the caller. The action never grants access.
export function courseAction(
  {
    course,
    actor,
    offer,
    enrollment,
    grant,
    order,
    lesson,
    candidate,
    checkoutEnabled,
    learningEnabled,
    audienceEligible,
  },
  now = Date.now(),
) {
  if (
    !course ||
    !id(course.id) ||
    !id(course.tenant_id) ||
    course.status !== 'published'
  )
    return 'unavailable';
  if (enrollment) {
    if (
      !actor ||
      actor.activeMember !== true ||
      enrollment.tenant_id !== course.tenant_id ||
      enrollment.person_id !== actor.personId ||
      enrollment.course_id !== course.id ||
      actor.tenantId !== course.tenant_id
    )
      return 'unavailable';
    if (enrollment.status === 'suspended') return 'suspended';
    if (enrollment.status !== 'cancelled') {
      if (
        learningEnabled !== true ||
        !canReadPrivateLesson({ course, actor, lesson, enrollment, grant }, now)
      )
        return 'review';
      return enrollment.status;
    }
  }
  if (order) {
    if (
      !actor ||
      actor.activeMember !== true ||
      actor.tenantId !== course.tenant_id ||
      !id(actor.personId) ||
      order.personId !== actor.personId ||
      order.tenantId !== course.tenant_id ||
      order.courseId !== course.id
    )
      return 'unavailable';
    if (order.state === 'settled' || order.state === 'processing')
      return 'checking';
    if (order.state === 'pending')
      return order.instructionsReady === true ? 'awaiting_pix' : 'checking';
    if (order.state !== 'expired') return 'review';
  }
  if (
    !offer ||
    offer.active !== true ||
    offer.courseId !== course.id ||
    offer.tenantId !== course.tenant_id ||
    learningEnabled !== true
  )
    return 'unavailable';
  if (!['candidate', 'member'].includes(offer.audience)) return 'unavailable';
  const free = offer.mode === 'free' && offer.amountCents === 0;
  const paid =
    offer.mode === 'paid' &&
    offer.currency === 'BRL' &&
    Number.isSafeInteger(offer.amountCents) &&
    offer.amountCents > 0 &&
    checkoutEnabled === true;
  if (!free && !paid) return 'unavailable';
  if (!actor) return offer.audience === 'member' ? 'signup' : 'unavailable';
  try {
    enrollmentOwner({ actor, course, candidate });
  } catch {
    return 'unavailable';
  }
  if (
    audienceEligible !== true ||
    (offer.audience === 'candidate' && !candidate)
  )
    return 'unavailable';
  if (free) return 'free';
  return order?.state === 'expired' ? 'expired' : 'buy';
}
