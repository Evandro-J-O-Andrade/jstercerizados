
-- Canonical permission catalog for the new Courses module.
-- Only platform/tenant administrators receive management permissions initially;
-- other roles are mapped after the module-specific RBAC matrix is reviewed.
INSERT INTO public.permissions (resource, action, code, description)
VALUES
  ('courses', 'read',   'courses.read',   'Visualizar catálogo e gestão de cursos conforme escopo'),
  ('courses', 'create', 'courses.create', 'Criar cursos, provedores e aulas no tenant autorizado'),
  ('courses', 'update', 'courses.update', 'Editar cursos, provedores e aulas no tenant autorizado'),
  ('courses', 'delete', 'courses.delete', 'Arquivar ou excluir registros do módulo de cursos conforme política'),
  ('courses', 'enroll', 'courses.enroll', 'Gerenciar matrículas de cursos no tenant autorizado')
ON CONFLICT (resource, action) DO NOTHING;

INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r
CROSS JOIN public.permissions p
WHERE r.name IN ('admin_master', 'tenant_admin')
  AND p.resource = 'courses'
  AND p.action IN ('read','create','update','delete','enroll')
ON CONFLICT DO NOTHING;
