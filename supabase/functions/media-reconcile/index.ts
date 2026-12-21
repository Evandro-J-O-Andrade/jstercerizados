import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const ORIGINS = [
  'https://jsempregos.com.br',
  'https://www.jsempregos.com.br',
  'http://localhost:3000',
];
const ENTITY_TABLES: Record<string, string> = {
  company: 'companies',
  job: 'jobs',
  service: 'services',
};

function cors(req: Request) {
  const origin = req.headers.get('origin') ?? '';
  return {
    'Access-Control-Allow-Origin': ORIGINS.includes(origin)
      ? origin
      : ORIGINS[0],
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers':
      'authorization, x-client-info, apikey, content-type',
  };
}
function json(data: unknown, status: number, req: Request) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...cors(req) },
  });
}
function publicUrl(base: string, bucket: string, name: string) {
  return `${base}/storage/v1/object/public/${bucket}/${name.split('/').map(encodeURIComponent).join('/')}`;
}

serve(async (req) => {
  if (req.method === 'OPTIONS')
    return new Response(null, { status: 204, headers: cors(req) });
  if (req.method !== 'POST')
    return json({ ok: false, error: 'method_not_allowed' }, 405, req);
  const url = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const authorization = req.headers.get('Authorization');
  if (!url || !anonKey || !serviceKey || !authorization)
    return json({ ok: false, error: 'unauthorized' }, 401, req);

  const userClient = createClient(url, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false },
  });
  const adminClient = createClient(url, serviceKey, {
    auth: { persistSession: false },
  });
  try {
    const { data: authData, error: authError } =
      await userClient.auth.getUser();
    if (authError || !authData.user)
      return json({ ok: false, error: 'unauthorized' }, 401, req);
    const { data: isAdmin, error: adminError } =
      await userClient.rpc('is_admin_master');
    if (adminError || isAdmin !== true)
      return json({ ok: false, error: 'forbidden' }, 403, req);
    const body = await req.json().catch(() => ({}));

    if (body.action === 'list_unregistered') {
      const { data: objects, error: objectsError } = await adminClient
        .from('storage.objects')
        .select('name,bucket_id,metadata,created_at,updated_at')
        .eq('bucket_id', 'public-media')
        .order('created_at', { ascending: false })
        .limit(500);
      if (objectsError)
        return json(
          { ok: false, error: 'storage_inventory_unavailable' },
          503,
          req,
        );
      const { data: assets, error: assetsError } = await adminClient
        .from('media_assets')
        .select('bucket_id,storage_path')
        .eq('bucket_id', 'public-media');
      if (assetsError)
        return json(
          { ok: false, error: 'media_catalog_unavailable' },
          503,
          req,
        );
      const catalog = new Set(
        (assets ?? []).map(
          (asset) => `${asset.bucket_id}\u0000${asset.storage_path}`,
        ),
      );
      const pending = (objects ?? [])
        .filter(
          (object) => !catalog.has(`${object.bucket_id}\u0000${object.name}`),
        )
        .map((object) => ({
          name: object.name,
          bucketId: object.bucket_id,
          metadata: object.metadata ?? {},
          createdAt: object.created_at,
          updatedAt: object.updated_at,
          publicUrl: publicUrl(url, object.bucket_id, object.name),
        }));
      return json({ ok: true, objects: pending }, 200, req);
    }

    if (body.action !== 'catalog')
      return json({ ok: false, error: 'invalid_action' }, 400, req);
    const bucketId = body.bucketId === 'public-media' ? body.bucketId : null;
    const storagePath =
      typeof body.storagePath === 'string' ? body.storagePath.trim() : '';
    const tenantId = typeof body.tenantId === 'string' ? body.tenantId : '';
    const entityType =
      typeof body.entityType === 'string' ? body.entityType : '';
    const entityId = typeof body.entityId === 'string' ? body.entityId : '';
    const altText =
      typeof body.altText === 'string' ? body.altText.trim().slice(0, 500) : '';
    if (
      !bucketId ||
      !storagePath ||
      !tenantId ||
      !ENTITY_TABLES[entityType] ||
      !entityId ||
      !altText
    )
      return json({ ok: false, error: 'invalid_catalog_payload' }, 400, req);

    const { data: person } = await userClient
      .from('people')
      .select('id')
      .eq('auth_user_id', authData.user.id)
      .maybeSingle();
    if (!person?.id)
      return json({ ok: false, error: 'person_not_found' }, 403, req);
    const { data: object, error: objectError } = await adminClient
      .from('storage.objects')
      .select('name,bucket_id,metadata,created_at')
      .eq('bucket_id', bucketId)
      .eq('name', storagePath)
      .maybeSingle();
    if (objectError || !object)
      return json({ ok: false, error: 'storage_object_not_found' }, 404, req);
    const { data: existing } = await adminClient
      .from('media_assets')
      .select('id')
      .eq('bucket_id', bucketId)
      .eq('storage_path', storagePath)
      .maybeSingle();
    if (existing?.id)
      return json(
        { ok: true, alreadyCataloged: true, mediaId: existing.id },
        200,
        req,
      );

    const table = ENTITY_TABLES[entityType];
    const { data: entity, error: entityError } = await adminClient
      .from(table)
      .select('id,tenant_id')
      .eq('id', entityId)
      .maybeSingle();
    if (entityError || !entity || entity.tenant_id !== tenantId)
      return json({ ok: false, error: 'entity_tenant_mismatch' }, 403, req);

    const metadata =
      object.metadata && typeof object.metadata === 'object'
        ? (object.metadata as Record<string, unknown>)
        : {};
    const { data: asset, error: insertError } = await adminClient
      .from('media_assets')
      .insert({
        tenant_id: tenantId,
        bucket_id: bucketId,
        storage_path: storagePath,
        file_url: publicUrl(url, bucketId, storagePath),
        file_name: storagePath.split('/').pop() ?? storagePath,
        mime_type:
          typeof metadata.mimetype === 'string' ? metadata.mimetype : null,
        file_size_bytes:
          typeof metadata.size === 'number' ? metadata.size : null,
        entity_type: entityType,
        entity_id: entityId,
        uploaded_by: person.id,
        alt_text: altText,
        title:
          typeof body.title === 'string'
            ? body.title.trim().slice(0, 300)
            : null,
        description:
          typeof body.description === 'string'
            ? body.description.trim().slice(0, 1000)
            : null,
        metadata: {
          ...metadata,
          purpose:
            typeof body.purpose === 'string' ? body.purpose.slice(0, 80) : null,
          reconciled_by_midas: true,
        },
        is_primary: body.isPrimary === true,
      })
      .select(
        'id,bucket_id,storage_path,file_url,file_name,mime_type,file_size_bytes,entity_type,entity_id,alt_text,title,description,metadata',
      )
      .single();
    if (insertError)
      return json(
        { ok: false, error: 'media_catalog_insert_failed' },
        500,
        req,
      );
    return json({ ok: true, alreadyCataloged: false, asset }, 201, req);
  } catch {
    return json({ ok: false, error: 'internal_error' }, 500, req);
  }
});
