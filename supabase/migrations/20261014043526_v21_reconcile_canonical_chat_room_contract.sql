
-- Canonical chat room metadata. Keep sender_type/sender_person_id as the message contract;
-- do not add legacy aliases such as chat_messages.role or chat_rooms.subject.
ALTER TABLE public.chat_rooms
  ADD COLUMN IF NOT EXISTS type text NOT NULL DEFAULT 'human',
  ADD COLUMN IF NOT EXISTS title text,
  ADD COLUMN IF NOT EXISTS created_by_person_id uuid;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid='public.chat_rooms'::regclass
      AND conname='chat_rooms_created_by_person_id_fkey'
  ) THEN
    ALTER TABLE public.chat_rooms
      ADD CONSTRAINT chat_rooms_created_by_person_id_fkey
      FOREIGN KEY (created_by_person_id) REFERENCES public.people(id) ON DELETE SET NULL;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_chat_rooms_tenant_type_status
  ON public.chat_rooms(tenant_id, type, status);
CREATE INDEX IF NOT EXISTS idx_chat_rooms_created_by_person_id
  ON public.chat_rooms(created_by_person_id);
