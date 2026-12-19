-- F5: minimal public-support session metadata on the canonical chat room.
BEGIN;

ALTER TABLE public.chat_rooms
  ADD COLUMN IF NOT EXISTS visitor_token_hash text,
  ADD COLUMN IF NOT EXISTS visitor_token_expires_at timestamptz,
  ADD COLUMN IF NOT EXISTS visitor_name text,
  ADD COLUMN IF NOT EXISTS visitor_email text,
  ADD COLUMN IF NOT EXISTS public_protocol text;

ALTER TABLE public.chat_rooms
  DROP CONSTRAINT IF EXISTS chat_rooms_visitor_name_length,
  ADD CONSTRAINT chat_rooms_visitor_name_length CHECK (visitor_name IS NULL OR char_length(visitor_name) BETWEEN 1 AND 160),
  DROP CONSTRAINT IF EXISTS chat_rooms_visitor_email_length,
  ADD CONSTRAINT chat_rooms_visitor_email_length CHECK (visitor_email IS NULL OR char_length(visitor_email) <= 320);

CREATE UNIQUE INDEX IF NOT EXISTS uq_chat_rooms_visitor_token_hash
  ON public.chat_rooms (visitor_token_hash)
  WHERE visitor_token_hash IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_chat_rooms_public_protocol
  ON public.chat_rooms (public_protocol)
  WHERE public_protocol IS NOT NULL;

COMMENT ON COLUMN public.chat_rooms.visitor_token_hash IS 'SHA-256 hash of the anonymous support session token; plaintext never persists.';
COMMENT ON COLUMN public.chat_rooms.visitor_token_expires_at IS 'Expiry of the anonymous support session token.';
COMMENT ON COLUMN public.chat_rooms.visitor_name IS 'Visitor-provided support name; readable only through authorized chat backends/operators.';
COMMENT ON COLUMN public.chat_rooms.visitor_email IS 'Optional visitor email for follow-up; never exposed to anonymous table reads.';
COMMENT ON COLUMN public.chat_rooms.public_protocol IS 'Server-generated support protocol for follow-up.';

COMMIT;
