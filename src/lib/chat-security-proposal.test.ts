import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const proposal = readFileSync(
  resolve(
    process.cwd(),
    'supabase/proposals/20261212000001_chat_authorship_rls.sql',
  ),
  'utf8',
);

describe('proposta local de segurança do chat', () => {
  it('define leitura por participante, não apenas por tenant', () => {
    expect(proposal).toContain('chat_user_is_participant_of_room');
    expect(proposal).toMatch(
      /CREATE POLICY "Chat messages canonical select"[\s\S]*?chat_user_is_participant_of_room\(room_id, auth\.uid\(\)\)/,
    );
    expect(proposal).toMatch(
      /CREATE POLICY "Chat rooms canonical select"[\s\S]*?chat_user_is_participant_of_room\(id, auth\.uid\(\)\)/,
    );
  });

  it('não permite inclusão direta de participante por usuário autenticado', () => {
    expect(proposal).toMatch(
      /CREATE POLICY "Chat participants canonical insert"[\s\S]*?WITH CHECK \(false\)/,
    );
  });

  it('deriva o remetente autenticado e limita os tipos de mensagem', () => {
    expect(proposal).toMatch(
      /sender_type IN \('user', 'agent'\)[\s\S]*?sender_person_id = public\.chat_current_person_id\(\)/,
    );
  });
});
