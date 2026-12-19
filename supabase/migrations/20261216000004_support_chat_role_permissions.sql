-- F5: grant the chat queue capabilities only to the existing support roles.
BEGIN;

INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r
JOIN public.permissions p
  ON p.code IN ('support_chat.queue.read', 'support_chat.assign')
WHERE r.name IN ('support', 'support_agent')
ON CONFLICT (role_id, permission_id) DO NOTHING;

COMMIT;
