-- F5: private chat authorization by participant or explicitly authorized support operator.
-- Anonymous visitors must use the token-validated Edge Function; they never query
-- chat tables directly.
BEGIN;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='people' AND column_name='auth_user_id')
     OR NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='tenant_memberships' AND column_name='person_id') THEN
    RAISE EXCEPTION 'chat RLS: canonical people/membership chain is unavailable';
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.chat_current_person_id()
RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
  SELECT p.id FROM public.people AS p WHERE p.auth_user_id = auth.uid() LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.chat_is_participant(p_room_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.chat_rooms r
    JOIN public.chat_participants cp ON cp.room_id = r.id
    JOIN public.people p ON p.id = cp.person_id AND p.auth_user_id = auth.uid()
    JOIN public.tenant_memberships tm ON tm.person_id = p.id
      AND tm.tenant_id = r.tenant_id AND tm.status = 'active'
    WHERE r.id = p_room_id
  );
$$;

CREATE OR REPLACE FUNCTION public.chat_is_support_operator(p_room_id uuid, p_action text)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.chat_rooms r
    JOIN public.people p ON p.auth_user_id = auth.uid()
    JOIN public.tenant_memberships tm ON tm.person_id = p.id
      AND tm.tenant_id = r.tenant_id AND tm.status = 'active'
    WHERE r.id = p_room_id
      AND r.type = 'human'
      AND left(r.status, 1) <> '{'
      AND public.user_has_permission(auth.uid(), 'support_chat', p_action, r.tenant_id)
  );
$$;

REVOKE ALL ON FUNCTION public.chat_current_person_id() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.chat_is_participant(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.chat_is_support_operator(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.chat_current_person_id() TO authenticated;
GRANT EXECUTE ON FUNCTION public.chat_is_participant(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.chat_is_support_operator(uuid, text) TO authenticated;

-- Remove the known permissive tenant-wide policies. A new permissive policy is
-- safe only after these are removed because PostgreSQL combines permissive
-- policies with OR.
DROP POLICY IF EXISTS chat_rooms_member_read ON public.chat_rooms;
DROP POLICY IF EXISTS chat_messages_member_read ON public.chat_messages;
DROP POLICY IF EXISTS chat_participants_member_read ON public.chat_participants;
DROP POLICY IF EXISTS chat_handoffs_member_read ON public.chat_handoffs;
DROP POLICY IF EXISTS chat_messages_parent_rbac_insert ON public.chat_messages;
DROP POLICY IF EXISTS chat_participants_parent_rbac_insert ON public.chat_participants;
DROP POLICY IF EXISTS chat_handoffs_parent_rbac_insert ON public.chat_handoffs;
DROP POLICY IF EXISTS canon_rbac_u_c35cad5f ON public.chat_rooms;

ALTER TABLE public.chat_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_handoffs ENABLE ROW LEVEL SECURITY;

CREATE POLICY chat_rooms_participant_or_support_read
  ON public.chat_rooms FOR SELECT TO authenticated
  USING (public.chat_is_participant(id) OR public.chat_is_support_operator(id, 'queue.read'));

CREATE POLICY chat_participants_participant_or_support_read
  ON public.chat_participants FOR SELECT TO authenticated
  USING (public.chat_is_participant(room_id) OR public.chat_is_support_operator(room_id, 'queue.read'));

CREATE POLICY chat_messages_participant_or_support_read
  ON public.chat_messages FOR SELECT TO authenticated
  USING (public.chat_is_participant(room_id) OR public.chat_is_support_operator(room_id, 'queue.read'));

CREATE POLICY chat_handoffs_participant_or_support_read
  ON public.chat_handoffs FOR SELECT TO authenticated
  USING (public.chat_is_participant(room_id) OR public.chat_is_support_operator(room_id, 'queue.read'));

CREATE POLICY chat_messages_authenticated_author_insert
  ON public.chat_messages FOR INSERT TO authenticated
  WITH CHECK (
    sender_type IN ('user', 'agent')
    AND sender_person_id = public.chat_current_person_id()
    AND public.chat_is_participant(room_id)
  );

-- Participant enrollment and handoff creation are server-side operations. This
-- prevents self-enrollment and forged assignment/handoff rows from the browser.
CREATE POLICY chat_participants_no_direct_insert
  ON public.chat_participants FOR INSERT TO authenticated
  WITH CHECK (false);

CREATE POLICY chat_handoffs_no_direct_insert
  ON public.chat_handoffs FOR INSERT TO authenticated
  WITH CHECK (false);

REVOKE ALL ON public.chat_rooms, public.chat_participants, public.chat_messages, public.chat_handoffs FROM anon;

-- Atomic operator claim. The participant row is the canonical assignment; no
-- legacy assigned_to column is introduced.
CREATE OR REPLACE FUNCTION public.claim_chat_room(p_room_id uuid)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_room public.chat_rooms;
  v_person_id uuid;
BEGIN
  v_person_id := public.chat_current_person_id();
  IF v_person_id IS NULL THEN
    RAISE EXCEPTION 'authenticated person required' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_room FROM public.chat_rooms WHERE id = p_room_id FOR UPDATE;
  IF NOT FOUND OR v_room.type <> 'human' OR left(v_room.status, 1) = '{' OR v_room.status = 'closed' THEN
    RAISE EXCEPTION 'chat room unavailable' USING ERRCODE = '42501';
  END IF;

  IF NOT public.user_has_permission(auth.uid(), 'support_chat', 'assign', v_room.tenant_id) THEN
    RAISE EXCEPTION 'support assignment permission required' USING ERRCODE = '42501';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.tenant_memberships tm WHERE tm.person_id = v_person_id AND tm.tenant_id = v_room.tenant_id AND tm.status = 'active') THEN
    RAISE EXCEPTION 'tenant membership required' USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.chat_participants (room_id, person_id)
  SELECT v_room.id, v_person_id
  WHERE NOT EXISTS (SELECT 1 FROM public.chat_participants cp WHERE cp.room_id = v_room.id AND cp.person_id = v_person_id);

  RETURN v_room.id;
END;
$$;

REVOKE ALL ON FUNCTION public.claim_chat_room(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.claim_chat_room(uuid) TO authenticated;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname='supabase_realtime' AND schemaname='public' AND tablename='chat_rooms') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_rooms;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname='supabase_realtime' AND schemaname='public' AND tablename='chat_participants') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_participants;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname='supabase_realtime' AND schemaname='public' AND tablename='chat_messages') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_messages;
  END IF;
END $$;

COMMIT;
