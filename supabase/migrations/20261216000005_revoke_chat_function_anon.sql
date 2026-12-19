-- F5.1: anonymous callers must not execute chat SECURITY DEFINER helpers.
BEGIN;

REVOKE ALL ON FUNCTION public.claim_chat_room(uuid) FROM anon;
REVOKE ALL ON FUNCTION public.chat_current_person_id() FROM anon;
REVOKE ALL ON FUNCTION public.chat_is_participant(uuid) FROM anon;
REVOKE ALL ON FUNCTION public.chat_is_support_operator(uuid, text) FROM anon;

COMMIT;
