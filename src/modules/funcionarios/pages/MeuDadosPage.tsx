/**
 * Meus dados — tela de leitura dos dados cadastrais e funcionais do próprio
 * colaborador.
 *
 * Escopo: SOMENTE leitura. A edição de dados de `people` pertence ao RH
 * (`people.update`), que é a fonte autorizada; o autoatendimento não deve
 * escrever na base funcional do tenant. Quando a edição limitada de contato
 * (`account.update`) for liberada por decisão de produto, ela entra aqui com
 * formulário e repository próprios — não por edição direta nesta tela.
 */

import { IdCard } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { useFuncionarios } from '@/modules/funcionarios/FuncionariosContext';
import {
  FuncionariosPageHeader,
  FuncionariosStatusBadge,
} from '@/modules/funcionarios/components/FuncionariosPageHeader';
import { FuncionariosStateGate } from '@/modules/funcionarios/components/FuncionariosStates';
import { InfoGrid, InfoItem } from '@/modules/funcionarios/components/FuncionariosInfo';
import { nomeStatus, statusTone } from '@/modules/funcionarios/constants';
import { formatarData } from '@/modules/funcionarios/services';

function Conteudo() {
  const { vinculo } = useFuncionarios();

  if (!vinculo) return null;

  const pessoa = vinculo.person;
  const admissao = formatarData(vinculo.hire_date);
  const desligamento = vinculo.termination_date
    ? formatarData(vinculo.termination_date)
    : null;

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-foreground text-sm font-semibold">
              Dados funcionais
            </h2>
            <p className="text-muted-foreground mt-0.5 text-xs">
              Registrados pelo RH a partir da admissão
            </p>
          </div>
          <FuncionariosStatusBadge
            label={nomeStatus(vinculo.status)}
            tone={statusTone(vinculo.status)}
          />
        </div>

        <InfoGrid>
          <InfoItem
            label="Matrícula"
            value={vinculo.employee_code}
            hint="Código funcional único"
          />
          <InfoItem
            label="Data de admissão"
            value={admissao}
            hint={vinculo.hire_date ? undefined : 'Admissão não registrada'}
          />
          <InfoItem
            label="Situação"
            value={nomeStatus(vinculo.status)}
            hint={
              vinculo.status === 'terminated'
                ? 'Vínculo encerrado'
                : 'Situação atual do vínculo'
            }
          />
          <InfoItem
            label="Data de desligamento"
            value={desligamento ?? 'Não se aplica'}
            hint={
              vinculo.termination_date
                ? undefined
                : 'Nenhum desligamento registrado'
            }
          />
        </InfoGrid>
      </Card>

      <Card className="p-4">
        <div className="mb-4">
          <h2 className="text-foreground text-sm font-semibold">Meus dados</h2>
          <p className="text-muted-foreground mt-0.5 text-xs">
            Como seu cadastro está registrado hoje
          </p>
        </div>

        <InfoGrid>
          <InfoItem
            label="Nome completo"
            value={pessoa?.full_name ?? 'Não informado'}
          />
          <InfoItem
            label="E-mail"
            value={pessoa?.email ?? 'Não informado'}
            hint="Canal usado para contato e convites"
          />
          <InfoItem
            label="Telefone"
            value={pessoa?.phone ?? 'Não informado'}
          />
          <InfoItem
            label="Situação do cadastro"
            value={pessoa?.status ?? 'Não informada'}
          />
        </InfoGrid>
      </Card>

      <Card className="border-sky-500/25 bg-sky-500/5 p-4">
        <div className="flex items-start gap-3">
          <Badge variant="outline" className="mt-0.5 shrink-0">
            Como corrigir
          </Badge>
          <p className="text-muted-foreground text-xs leading-5">
            Para alterar qualquer dado desta tela, fale com o RH. A área do
            colaborador é de leitura: os dados funcionais vêm da admissão e as
            alterações passam pela mesma trilha de auditoria do RH.
          </p>
        </div>
      </Card>
    </div>
  );
}

export function MeuDadosPage() {
  return (
    <div>
      <FuncionariosPageHeader
        title="Meus dados"
        description="Seus dados funcionais e cadastrais, exatamente como estão registrados."
        icon={IdCard}
        breadcrumb
      />
      <FuncionariosStateGate>
        <Conteudo />
      </FuncionariosStateGate>
    </div>
  );
}

export default MeuDadosPage;