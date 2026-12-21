// @vitest-environment node
import { readFileSync } from 'node:fs';
import { Readable } from 'node:stream';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';
import { describe, expect, it, vi } from 'vitest';

const endpoint = '/api/create-chat-room';
const tenantId = '11111111-1111-4111-8111-111111111111';
const body = {
  visitorId: 'visitor-1',
  subject: 'Assunto enviado',
  tenant_id: 'other-tenant',
  status: 'active',
  area: 'financeiro',
  assigned_to: 'visitor-chosen-agent',
};
const room = {
  id: '22222222-2222-4222-8222-222222222222',
  tenant_id: tenantId,
  visitor_id: body.visitorId,
  subject: 'Assunto persistido',
  status: 'waiting',
  area: 'central',
  assigned_to: null,
  created_at: '2026-12-10T12:00:00Z',
};

const runtimeFiles = {
  Edge: '../../supabase/functions/create-chat-room/index.ts',
  Node: '../../server.js',
};
const codeByRuntime = Object.fromEntries(
  Object.entries(runtimeFiles).map(([runtime, file]) => [
    runtime,
    ts.transpileModule(readFileSync(new URL(file, import.meta.url), 'utf8'), {
      fileName: file,
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2020,
      },
    }).outputText,
  ]),
);

function setup(runtime: keyof typeof runtimeFiles) {
  const maybeSingle = vi
    .fn()
    .mockResolvedValue({ data: { id: tenantId }, error: null });
  const eq = vi.fn(() => ({ maybeSingle }));
  let selectedFields: string[] = [];
  const single = vi.fn(
    async (): Promise<{ data: unknown; error: unknown }> => ({
      data: Object.fromEntries(
        Object.entries(room).filter(([field]) =>
          selectedFields.includes(field),
        ),
      ),
      error: null,
    }),
  );
  const select = vi.fn((projection: string) => {
    selectedFields = projection.split(',').map((field) => field.trim());
    return { single };
  });
  const insert = vi.fn(() => ({ select }));
  const createClient = () => ({
    from(table: string) {
      if (table === 'tenants') return { select: () => ({ eq }) };
      if (table === 'chat_rooms') return { insert };
      throw new Error(`Unexpected table: ${table}`);
    },
  });
  const env: Record<string, string> = {
    SUPABASE_URL: 'https://database.example.test',
    SUPABASE_SERVICE_ROLE_KEY: 'test-key',
  };
  let post: (() => Promise<Response>) | undefined;

  // Run the real entry points, replacing runtime registration and the SDK.
  // No real port, environment files, credentials or database are used.
  const modules: Record<string, unknown> = {
    'https://deno.land/std@0.168.0/http/server.ts': {
      serve(handler: (request: Request) => Promise<Response>) {
        post = () =>
          handler(
            new Request(`https://edge.example.test${endpoint}`, {
              method: 'POST',
              body: JSON.stringify(body),
            }),
          );
      },
    },
    'https://esm.sh/@supabase/supabase-js@2': { createClient },
    '@supabase/supabase-js': { createClient },
    './scripts/seo-rebuild-auth.mjs': {
      authorizeSeoRebuildRequest: vi.fn(() => ({
        authorized: false,
        status: 401,
        error: 'Internal authorization required.',
      })),
    },
    http: {
      createServer(handler: (req: Readable, res: unknown) => Promise<void>) {
        post = async () => {
          const req = Object.assign(Readable.from([JSON.stringify(body)]), {
            method: 'POST',
            url: endpoint,
            headers: { host: 'localhost' },
          });
          let status = 0;
          let payload: string | undefined;
          await handler(req, {
            writeHead: (value: number) => {
              status = value;
            },
            end: (value: string) => {
              payload = value;
            },
          });
          return new Response(payload, { status });
        };
        return { listen() {} };
      },
    },
    fs: {},
    path: {},
  };
  runInNewContext(codeByRuntime[runtime], {
    exports: {},
    require(name: string) {
      if (Object.hasOwn(modules, name)) return modules[name];
      throw new Error(`Unexpected module: ${name}`);
    },
    Deno: { env: { get: (name: string) => env[name] } },
    process: { env },
    console: { error: vi.fn() },
    URL,
    Response,
  });
  if (!post) throw new Error(`No handler registered: ${runtime}`);
  return { post, eq, maybeSingle, insert, select, single };
}

describe.each(['Edge', 'Node'] as const)(
  '%s create-chat-room contract',
  (runtime) => {
    it('returns the persisted DTO and writes only server-authorized fields', async () => {
      const { post, eq, insert, select } = setup(runtime);
      const response = await post();
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({
        ok: true,
        room: {
          id: room.id,
          tenantId,
          visitorId: room.visitor_id,
          subject: room.subject,
          status: room.status,
          area: room.area,
          assignedTo: null,
          createdAt: room.created_at,
        },
      });
      expect(eq).toHaveBeenCalledExactlyOnceWith('slug', 'js-empregos');
      expect(insert).toHaveBeenCalledExactlyOnceWith({
        tenant_id: tenantId,
        visitor_id: body.visitorId,
        subject: body.subject,
        status: 'waiting',
        area: 'central',
      });
      expect(select).toHaveBeenCalledTimes(1);
      expect(
        select.mock.calls[0][0]
          .split(',')
          .map((field) => field.trim())
          .sort(),
      ).toEqual(Object.keys(room).sort());
    });

    it.each([
      { code: 'PGRST204', message: 'Private schema cache detail' },
      { code: '42703', message: 'Private undefined field detail' },
      { message: 'Column "assigned_to" does not exist' },
    ])(
      'returns a generic 503 for missing columns without a minimal INSERT: %j',
      async (error) => {
        const { post, single, insert } = setup(runtime);
        // If a fallback retries, the stub would accept an unlinked row.
        single.mockResolvedValueOnce({ data: null, error }).mockResolvedValue({
          data: {
            id: room.id,
            tenant_id: tenantId,
            status: 'waiting',
            created_at: room.created_at,
          },
          error: null,
        });
        const response = await post();
        expect(response.status).toBe(503);
        expect(await response.json()).toEqual({
          ok: false,
          error: 'chat_schema_unavailable',
        });
        expect(insert).toHaveBeenCalledTimes(1);
      },
    );

    it.each(Object.keys(room))(
      'rejects a returned row without %s',
      async (field) => {
        const { post, single, insert } = setup(runtime);
        const partial: Partial<typeof room> = { ...room };
        delete partial[field as keyof typeof room];
        single.mockResolvedValueOnce({ data: partial, error: null });
        const response = await post();
        expect(response.status).toBe(503);
        expect(await response.json()).toEqual({
          ok: false,
          error: 'chat_schema_unavailable',
        });
        expect(insert).toHaveBeenCalledTimes(1);
      },
    );

    it.each([
      null,
      { ...room, visitor_id: null },
      { ...room, tenant_id: 'other-tenant' },
    ])(
      'does not confirm a missing row or unverified visitor/tenant linkage: %j',
      async (data) => {
        const { post, single, insert } = setup(runtime);
        single.mockResolvedValueOnce({ data, error: null });
        expect((await post()).status).toBe(503);
        expect(insert).toHaveBeenCalledTimes(1);
      },
    );

    it('does not expose details of an unrelated INSERT error', async () => {
      const { post, single, insert } = setup(runtime);
      single.mockResolvedValueOnce({
        data: null,
        error: {
          code: '23502',
          message: 'null value in column violates constraint',
        },
      });
      const response = await post();
      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({
        ok: false,
        error: 'failed_to_create_room',
      });
      expect(insert).toHaveBeenCalledTimes(1);
    });

    it('does not expose details of a thrown database error', async () => {
      const { post, single } = setup(runtime);
      single.mockRejectedValueOnce(new Error('private connection detail'));
      const response = await post();
      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({
        ok: false,
        error: 'failed_to_create_room',
      });
    });

    it.each([
      { data: null, error: null },
      {
        data: null,
        error: { code: 'PGRST116', message: 'Multiple tenant rows' },
      },
    ])(
      'rejects absent or ambiguous tenant without writing: %j',
      async (lookup) => {
        const { post, maybeSingle, insert } = setup(runtime);
        maybeSingle.mockResolvedValueOnce(lookup);
        const response = await post();
        expect(response.status).toBe(500);
        expect(await response.json()).toEqual({
          ok: false,
          error: 'tenant_not_found',
        });
        expect(insert).not.toHaveBeenCalled();
      },
    );

    it.each([
      {},
      { id: null },
      { id: '' },
      { id: '   ' },
      { id: 123 },
      { id: 'not-a-uuid' },
    ])(
      'rejects a malformed tenant before INSERT even if the room echoes its ID: %j',
      async (tenant) => {
        const { post, maybeSingle, insert, single } = setup(runtime);
        maybeSingle.mockResolvedValueOnce({ data: tenant, error: null });
        single.mockResolvedValueOnce({
          data: { ...room, tenant_id: tenant.id },
          error: null,
        });
        const response = await post();
        expect(response.status).toBe(503);
        expect(await response.json()).toEqual({
          ok: false,
          error: 'tenant_not_found',
        });
        expect(insert).not.toHaveBeenCalled();
      },
    );
  },
);
