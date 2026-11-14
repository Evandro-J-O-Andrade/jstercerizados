'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Bot, RefreshCw } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { IntegracoesPageShell } from '../components/IntegracoesPageShell';
import { integrationsRepository } from '@/repositories/integrations.repository';
import type { AiConversation } from '../types';
import { formatDateTime, formatNumber } from '../lib/format';
import { useAuth } from '@/contexts/AuthContext';

/**
 * Configuração de IA e histórico autorizado.
 *
 * Fonte real: `ai_conversations` (tenant, sessão, canal, modelo, tokens).
 * A configuração do provedor (chaves/modelo) é definida no servidor
 * (`OPENROUTER_API_KEY` em serverless), nunca no cliente. Não há tabela de
 * configuração de IA provisionada; por isso a página expõe apenas o histórico
 * e o consumo registrados.
 */
export default function IntegracoesIaPage() {
  const { currentTenantId } = useAuth();
  const [conversations, setConversations] = useState<AiConversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const req = ++requestId.current;
    if (!currentTenantId) {
      setConversations([]);
      setError(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const page = await integrationsRepository.listAiConversations(
        currentTenantId,
        { limit: 100 },
      );
      if (req !== requestId.current) return;
      setConversations(page.rows);
    } catch (err) {
      if (req !== requestId.current) return;
      setConversations([]);
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível carregar o histórico de IA.',
      );
    } finally {
      if (req === requestId.current) setLoading(false);
    }
  }, [currentTenantId]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalTokens = conversations.reduce(
    (total, item) => total + (item.tokens_used ?? 0),
    0,
  );

  return (
    <IntegracoesPageShell
      title="IA — histórico e consumo"
      description="Conversas registradas do assistente de IA e tokens consumidos."
      viewKey="ai"
      routePattern="/dashboard/integracoes/ia"
      loading={loading}
      error={error}
      onRetry={() => void load()}
      isEmpty={!loading && !error && conversations.length === 0}
      emptyTitle="Nenhuma conversa registrada"
      emptyDescription="Não há conversas de IA registradas para este contexto."
      actions={
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void load()}
          disabled={loading}
        >
          <RefreshCw className="mr-2 h-4 w-4" />
          Atualizar
        </Button>
      }
    >
      <div className="space-y-4">
        <Card className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Bot className="text-primary h-4 w-4" />
            <span className="text-sm font-semibold text-foreground">
              {formatNumber(conversations.length)} conversa(s) ·{' '}
              {formatNumber(totalTokens)} tokens
            </span>
          </div>
          <p className="text-muted-foreground text-xs">
            O provedor e o modelo são configurados no servidor; nenhuma chave é
            exposta nesta interface.
          </p>
        </Card>

        <Card className="overflow-x-auto">
          <table className="w-full min-w-[880px] text-left text-sm">
            <thead>
              <tr className="border-border text-muted-foreground border-b text-xs uppercase tracking-wide">
                <th className="px-3 py-2 font-semibold">Sessão</th>
                <th className="px-3 py-2 font-semibold">Canal</th>
                <th className="px-3 py-2 font-semibold">Modelo</th>
                <th className="px-3 py-2 font-semibold">Mensagem</th>
                <th className="px-3 py-2 font-semibold">Tokens</th>
                <th className="px-3 py-2 font-semibold">Quando</th>
              </tr>
            </thead>
            <tbody>
              {conversations.map((conversation) => (
                <tr
                  key={conversation.id}
                  className="border-border border-b last:border-0"
                >
                  <td className="text-muted-foreground px-3 py-3 text-xs">
                    {conversation.session_id}
                  </td>
                  <td className="px-3 py-3">
                    <Badge variant="outline">
                      {conversation.channel ?? '—'}
                    </Badge>
                  </td>
                  <td className="text-muted-foreground px-3 py-3">
                    {conversation.model ?? '—'}
                  </td>
                  <td className="max-w-[320px] truncate px-3 py-3 text-foreground">
                    {conversation.user_message}
                  </td>
                  <td className="text-muted-foreground px-3 py-3">
                    {formatNumber(conversation.tokens_used)}
                  </td>
                  <td className="text-muted-foreground px-3 py-3">
                    {formatDateTime(conversation.created_at)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        <p className="text-muted-foreground text-xs">
          Não há tabela provisionada para configuração de provedor, filas de
          mensagens (`ai_messages`) ou métricas agregadas (`ai_usage`).
        </p>
      </div>
    </IntegracoesPageShell>
  );
}