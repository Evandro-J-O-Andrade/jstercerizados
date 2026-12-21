// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Artefato PREPARADO em proposals/ — não implantado. O contrato aqui fixa as
// invariantes de segurança que a Edge terá quando o gate de aplicação abrir:
// posse por token, tenant/role derivados no servidor e nenhuma confiança em
// campos do corpo da requisição.
const source = readFileSync(
  new URL(
    '../../supabase/proposals/functions/chat-room-messages/index.ts',
    import.meta.url,
  ),
  'utf8',
);
const canonicalSource = readFileSync(
  new URL(
    '../../supabase/functions/chat-room-messages/index.ts',
    import.meta.url,
  ),
  'utf8',
);

describe('chat-room-messages (proposta) — contrato de segurança do visitante', () => {
  it('exige token de posse por sala no header e compara o hash antes de operar', () => {
    expect(source).toContain("req.headers.get('x-chat-visitor-token')");
    expect(source).toContain('visitor_token_hash');
    expect(source).toContain('sha256Hex(visitorToken)');
    expect(source).toContain(
      'constantTimeEqualHex(presentedHash, storedHash || DUMMY_HASH)',
    );
    expect(source).toContain('visitor_token_expires_at');

    const validationAt = source.indexOf(
      'constantTimeEqualHex(presentedHash, storedHash || DUMMY_HASH)',
    );
    const insertAt = source.indexOf(".from('chat_messages')");
    expect(validationAt).toBeGreaterThan(-1);
    expect(insertAt).toBeGreaterThan(validationAt);
  });

  it('responde o mesmo 401 para sala inexistente e token inválido (sem oráculo)', () => {
    expect(source.match(/error: 'invalid_visitor_token'/g)).toHaveLength(2);
  });

  it('fixa a autoria canônica (sender_type=user, sender_person_id=null) no servidor, ignorando o corpo', () => {
    expect(source).toContain("sender_type: 'user'");
    expect(source).toContain('sender_person_id: null');
    expect(source).not.toContain('tenant_id: room.tenant_id');
    expect(source).not.toContain('role: body');
    expect(source).not.toContain('body?.sender_type');
    expect(source).not.toContain('body?.sender_person_id');
    expect(source).not.toContain('body?.tenant_id');
    expect(source).not.toContain('body?.role');
  });

  it('recusa escrita em sala encerrada e conteúdo fora do limite', () => {
    expect(source).toContain("room.status === 'closed'");
    expect(source).toContain("error: 'room_closed'");
    expect(source).toContain('MAX_CONTENT_LENGTH = 4000');
    expect(source).toContain("error: 'invalid_content'");
  });

  it('não devolve o hash do token na leitura da sala', () => {
    expect(source).toContain('room: { id: room.id, status: room.status }');
  });

  it('usa service_role somente via env, sem segredo embutido no código', () => {
    expect(source).toContain("Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')");
    expect(source).not.toMatch(/eyJhbGciOi[A-Za-z0-9_-]{10,}/);
    expect(source).not.toContain('VITE_');
  });

  it('mapeia schema incompleto para 503 chat_schema_unavailable', () => {
    expect(source).toContain("error: 'chat_schema_unavailable'");
    expect(source).toContain('503');
  });
});

describe('chat-room-messages (canonical function) — deployment gate', () => {
  it('keeps token validation, bounded content and server-side authorship', () => {
    expect(canonicalSource).toContain(
      "req.headers.get('x-chat-visitor-token')",
    );
    expect(canonicalSource).toContain('visitor_token_hash');
    expect(canonicalSource).toContain("sender_type: 'user'");
    expect(canonicalSource).toContain('sender_person_id: null');
    expect(canonicalSource).toContain('MAX_CONTENT = 4000');
    expect(canonicalSource).toContain("error: 'invalid_visitor_token'");
    expect(canonicalSource).toContain("error: 'room_closed'");
    expect(canonicalSource).not.toContain('localStorage');
    expect(canonicalSource).not.toContain('VITE_SUPABASE_SERVICE_ROLE_KEY');
  });
});
