-- F5.2: queue visibility must not imply message-content visibility.
BEGIN;

DROP POLICY IF EXISTS chat_messages_participant_or_support_read ON public.chat_messages;

CREATE POLICY chat_messages_participant_read
  ON public.chat_messages FOR SELECT TO authenticated
  USING (public.chat_is_participant(room_id));

COMMIT;
