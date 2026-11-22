/**
 * Meu contrato — contrato(s) de trabalho do próprio colaborador.
 *
 * A remuneração é exibida oculta por padrão, com revelação explícita pelo
 * próprio colaborador. É dado pessoal sensível: não deve aparecer em captura de
 * tela nem em projeção sem ação do usuário.
 */

import { useState } from 'react';
import { Eye, EyeOff, FileSignature } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useFuncionarios } from '@/modules/funcionarios/FuncionariosContext';
import { FuncionariosPageHeader } from '@/modules/funcionarios/components/FuncionariosPageHeader';
import {
  FuncionariosStateGate,
  FuncionariosVazio,
} from '@/modules/funcionarios/components/FuncionariosStates';
import { formatarData } from '@/modules/funcionarios/services';

/** Formata remuneração em BRL; `null` quando não há valor registrado. */
function formatarMoeda(valor: number | null): string | null {
  if (valor === null || Number.isNaN(valor)) return null;
  return valor.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

function Remuneracao({ valor }: { valor: number | null }) {
  const [visivel, setVisivel] = useState(false);
  const formatado = formatarMoeda(valor);

  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <span className="text-muted-foreground text-[11px]">Remuneração</span>
      <span className="text-foreground text-sm font-semibold tabular-nums">
        {formatado === null ? 'Não informada' : visivel ? formatado : '•••••'}
      </span>
      {formatado !== null && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setVisivel((atual) => !atual)}
          aria-label={visivel ? 'Ocultar remuneração' : 'Mostrar remuneração'}
        >
          {visivel ? (
            <EyeOff className="h-3.5 w-3.5" />
          ) : (
            <Eye className="h-3.5 w-3.5" />
          )}
        </Button>
      )}
    </div>
  );
}

function Conteudo() {
  const { stats } = useFuncionarios();

  if (!stats) return null;

  if (stats.contratos.length === 0) {
    return (
      <FuncionariosVazio
        titulo="Nenhum contrato registrado"
        descricao="O contrato de trabalho aparece aqui assim que o RH registrar o vínculo contratual."
        icone={FileSignature}
      />
    );
  }

  return (
    <div className="space-y-3">
      {stats.contratos.map((contrato) => {
        const vigente =
          contrato.vigente && stats.contratoAtivo?.id === contrato.id;

        return (
          <Card key={contrato.id} className="p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="text-foreground text-sm font-semibold">
                  {contrato.tipoRotulo}
                </h2>
                <p className="text-muted-foreground mt-0.5 text-[11px]">
                  Início em {formatarData(contrato.start_date)} ·{' '}
                  {contrato.end_date
                    ? `término em ${formatarData(contrato.end_date)}`
                    : 'sem data de encerramento'}
                </p>
              </div>
              <Badge variant={contrato.vigente ? 'success' : 'secondary'}>
                {contrato.vigente ? 'Vigente' : 'Encerrado'}
              </Badge>
            </div>

            <Remuneracao valor={contrato.salary} />

            {vigente && contrato.diasParaTermino !== null && (
              <p className="text-muted-foreground mt-2 text-[11px]">
                {contrato.diasParaTermino <= 0
                  ? 'Contrato com término previsto para hoje ou já encerrado.'
                  : `Término previsto em ${contrato.diasParaTermino} ${
                      contrato.diasParaTermino === 1 ? 'dia' : 'dias'
                    }.`}
              </p>
            )}
          </Card>
        );
      })}

      <Card className="border-sky-500/25 bg-sky-500/5 p-4">
        <p className="text-muted-foreground text-xs leading-5">
          Este é o contrato registrado no RH. Alterações contratuais são feitas
          pelo RH e passam a valer após a atualização do registro.
        </p>
      </Card>
    </div>
  );
}

export function MeuContratoPage() {
  return (
    <div>
      <FuncionariosPageHeader
        title="Meu contrato"
        description="Contrato de trabalho registrado e vigência."
        icon={FileSignature}
        breadcrumb
      />
      <FuncionariosStateGate>
        <Conteudo />
      </FuncionariosStateGate>
    </div>
  );
}

export default MeuContratoPage;