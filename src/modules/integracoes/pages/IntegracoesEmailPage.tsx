'use client';

import { useState } from 'react';
import { DatabaseZap, Mail } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { IntegracoesPageShell } from '../components/IntegracoesPageShell';

type EmailView = 'templates' | 'messages';

/**
 * Modelos de E-mail e mensagens enviadas/pendentes.
 *
 * ESTADO HONESTO — ESTRUTURA NÃO PROVISIONADA.
 *
 * As tabelas `email_templates` e `email_messages` foram referenciadas na
 * especificação da célula, mas NÃO possuem migration em `supabase/migrations/`
 * nem entrada em `supabase/schema.sql`. Consultá-las seria inventar contrato e
 * exibir dado fictício, o que é proibido.
 *
 * Para habilitar esta área é necessário (fora do escopo desta entrega):
 *  1. migration versionada criando `email_templates` e `email_messages`
 *     (com tenant_id, FKs, constraints e RLS por tenant);
 *  2. repository/serviço de envio com service_role + idempotência;
 *  3. provedor de e-mail configurado apenas no servidor.
 */
export default function IntegracoesEmailPage() {
  const [view, setView] = useState<EmailView>('templates');

  return (
    <IntegracoesPageShell
      title="E-mail"
      description="Modelos de e-mail e mensagens enviadas ou pendentes."
      viewKey="email"
      routePattern="/dashboard/integracoes/email"
      loading={false}
      error={null}
      onRetry={() => undefined}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Área de e-mail">
          <Button
            type="button"
            role="tab"
            aria-selected={view === 'templates'}
            variant={view === 'templates' ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setView('templates')}
          >
            Modelos de e-mail
          </Button>
          <Button
            type="button"
            role="tab"
            aria-selected={view === 'messages'}
            variant={view === 'messages' ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setView('messages')}
          >
            Mensagens
          </Button>
        </div>

        <Card className="space-y-3">
          <div className="flex items-center gap-2">
            <Mail className="text-muted-foreground h-4 w-4" />
            <h2 className="text-sm font-semibold text-foreground">
              {view === 'templates'
                ? 'Modelos de e-mail'
                : 'Mensagens enviadas e pendentes'}
            </h2>
            <Badge variant="warning">Estrutura não provisionada</Badge>
          </div>

          <p className="text-muted-foreground text-sm">
            Esta área depende de tabelas que ainda não existem no schema do
            projeto{' '}
            <strong className="text-foreground">
              {view === 'templates' ? 'email_templates' : 'email_messages'}
            </strong>
            . Nenhum dado é exibido para não simular envios ou mensagens que não
            foram persistidas.
          </p>

          <div className="rounded-lg border border-dashed border-border p-3">
            <p className="text-muted-foreground flex items-start gap-2 text-xs">
              <DatabaseZap className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Para operar esta área: criar a migration versionada da(s)
                tabela(s) com <code>tenant_id</code>, FKs, constraints e RLS por
                tenant; implementar o envio com service_role e idempotência; e
                configurar o provedor apenas no servidor.
              </span>
            </p>
          </div>
        </Card>
      </div>
    </IntegracoesPageShell>
  );
}