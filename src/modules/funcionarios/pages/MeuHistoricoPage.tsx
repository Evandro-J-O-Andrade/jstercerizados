/**
 * Minha jornada — linha do tempo da situação funcional do próprio colaborador.
 *
 * A fonte é `employee_status_history`. Não há cálculo de "tempo em cada
 * situação" porque o histórico pode ter lacunas; exibir isso exigiria
 * interpolação, que seria dado inventado.
 */

import { Route } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { useFuncionarios } from '@/modules/funcionarios/FuncionariosContext';
import { FuncionariosPageHeader } from '@/modules/funcionarios/components/FuncionariosPageHeader';
import {
  FuncionariosStateGate,
  FuncionariosVazio,
} from '@/modules/funcionarios/components/FuncionariosStates';
import { STATUS_COLOR, nomeStatus } from '@/modules/funcionarios/constants';
import { formatarData } from '@/modules/funcionarios/services';

function Conteudo() {
  const { stats } = useFuncionarios();

  if (!stats) return null;

  if (stats.historico.length === 0) {
    return (
      <FuncionariosVazio
        titulo="Sem histórico registrado"
        descricao="As mudanças de situação funcional aparecem aqui após o registro da admissão."
        icone={Route}
      />
    );
  }

  return (
    <div className="space-y-3">
      {stats.vinculo.hire_date && (
        <Card className="p-4">
          <p className="text-muted-foreground text-xs">
            Admissão registrada em{' '}
            <span className="text-foreground font-semibold">
              {formatarData(stats.vinculo.hire_date)}
            </span>
            {stats.tempoDeCasa ? ` · ${stats.tempoDeCasa.rotulo} de casa` : ''}
          </p>
        </Card>
      )}

      <Card className="p-4">
        <ol className="space-y-4">
          {stats.historico.map((registro) => (
            <li key={registro.id} className="relative flex gap-3 pl-1">
              <span className="relative flex flex-col items-center">
                <span
                  className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{
                    background: STATUS_COLOR[registro.status] ?? '#94a3b8',
                  }}
                  aria-hidden="true"
                />
                <span className="bg-border mt-1 w-px flex-1" aria-hidden="true" />
              </span>

              <div className="min-w-0 pb-1">
                <p className="text-foreground text-sm font-semibold">
                  {registro.statusRotulo}
                  {registro.atual && (
                    <span className="text-muted-foreground ml-2 text-[10px] font-normal">
                      situação atual
                    </span>
                  )}
                </p>
                <p className="text-muted-foreground text-[11px]">
                  {formatarData(registro.start_date)}
                  {registro.end_date
                    ? ` até ${formatarData(registro.end_date)}`
                    : ' em diante'}
                </p>
                {registro.notes && (
                  <p className="text-muted-foreground mt-1 text-[11px]">
                    {registro.notes}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ol>
      </Card>

      <p className="text-muted-foreground text-[11px]">
        Situação atual: {nomeStatus(stats.vinculo.status)}.
      </p>
    </div>
  );
}

export function MeuHistoricoPage() {
  return (
    <div>
      <FuncionariosPageHeader
        title="Minha jornada"
        description="Histórico da sua situação funcional."
        icon={Route}
        breadcrumb
      />
      <FuncionariosStateGate>
        <Conteudo />
      </FuncionariosStateGate>
    </div>
  );
}

export default MeuHistoricoPage;