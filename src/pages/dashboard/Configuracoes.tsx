'use client';

import { ModuleWorkspace } from '@/components/legacy/portal/ModuleWorkspace';
import { Card } from '@/components/ui/Card';
import { Settings } from 'lucide-react';
import { EmptyState } from '@/components/fallback';

const settingsGroups = [
  {
    id: 'general',
    name: 'Geral',
    description: 'Dados da empresa, identidade e horários.',
  },
  {
    id: 'notifications',
    name: 'Notificações',
    description: 'Canais, templates e regras de envio.',
  },
  {
    id: 'security',
    name: 'Segurança',
    description: 'Senha, 2FA e sessões ativas.',
  },
];

export default function Configuracoes() {
  return (
    <ModuleWorkspace
      title="Configurações"
      description="Central de parâmetros e preferências. Exibe apenas domínios com contrato e persistência real confirmados."
      icon={Settings}
      breadcrumbItems={[{ label: 'Configurações' }]}
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {settingsGroups.map((item) => (
          <Card key={item.id} className="p-4">
            <div>
              <p className="text-foreground text-sm font-medium">{item.name}</p>
              <p className="text-muted-foreground text-xs">
                {item.description}
              </p>
              <p className="text-muted-foreground mt-3 text-[11px]">
                Contrato/persistência auditável: pendente de integração verificada para este domínio.
              </p>
            </div>
          </Card>
        ))}
      </div>

      <Card className="p-6">
        <EmptyState
          title="Nenhuma configuração persistida disponível"
          description="A criação/edição só será habilitada quando houver repository, RBAC e auditoria confirmados. Sem CTAs ou valores fictícios."
        />
      </Card>
    </ModuleWorkspace>
  );
}
