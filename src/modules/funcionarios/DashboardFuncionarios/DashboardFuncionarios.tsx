/**
 * Dashboard analítico da célula Funcionários — "Meu painel".
 *
 * IDENTIDADE: a célula do colaborador é analítica e pessoal, não
 * administrativa. O RH responde "quantos colaboradores, quantas admissões,
 * quantos contratos"; este painel responde "como está a MINHA situação
 * funcional". Por isso o acento é teal (distinto de RH, azul/esmeralda, e de
 * Recrutamento, índigo/violeta) e todos os indicadores derivam do vínculo do
 * próprio usuário.
 *
 * FONTE DE DADOS: `useFuncionarios()` → `buildFuncionariosStats(vinculo, ...)`
 * (serviço puro). Nada aqui é constante de demonstração: sem vínculo, o painel
 * declara a ausência (ver `FuncionariosStateGate`).
 */

import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  BadgeCheck,
  CalendarDays,
  CircleAlert,
  Clock3,
  FileSignature,
  FolderCheck,
  IdCard,
  RefreshCw,
  Route,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/fallback/EmptyState';
import { useFuncionarios } from '@/modules/funcionarios/FuncionariosContext';
import {
  FuncionariosPageHeader,
  FuncionariosStatusBadge,
} from '@/modules/funcionarios/components/FuncionariosPageHeader';
import { FuncionariosStateGate } from '@/modules/funcionarios/components/FuncionariosStates';
import {
  DOCUMENTO_SITUACAO_COLOR,
  DOCUMENTO_SITUACAO_LABEL,
  DOCUMENTO_SITUACAO_ORDER,
  FUNCIONARIOS_BASE_ROUTE,
  STATUS_COLOR,
  nomeStatus,
  statusTone,
  type DocumentoSituacao,
} from '@/modules/funcionarios/constants';
import { formatarData } from '@/modules/funcionarios/services';
import type { AlertaFuncionario, FuncionariosDashboardStats } from '@/modules/funcionarios/types';

/** Saudação por faixa do dia (horário local do navegador). */
function saudacao(): string {
  const hora = new Date().getHours();
  if (hora < 12) return 'Bom dia';
  if (hora < 18) return 'Boa tarde';
  return 'Boa noite';
}

function percentual(parte: number, total: number): number {
  return total > 0 ? Math.round((parte / total) * 100) : 0;
}

function TituloSecao({
  titulo,
  descricao,
  acao,
}: {
  titulo: string;
  descricao: string;
  acao?: { label: string; href: string };
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div>
        <h2 className="text-foreground text-sm font-semibold">{titulo}</h2>
        <p className="text-muted-foreground mt-0.5 text-xs">{descricao}</p>
      </div>
      {acao && (
        <Link
          to={acao.href}
          className="text-muted-foreground hover:text-foreground inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold"
        >
          {acao.label}
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      )}
    </div>
  );
}

function KpiCard({
  label,
  valor,
  detalhe,
  icone: Icone,
  tom,
  href,
}: {
  label: string;
  valor: string;
  detalhe: string;
  icone: React.ComponentType<{ className?: string }>;
  tom: string;
  href: string;
}) {
  return (
    <Card className="min-w-0 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-muted-foreground truncate text-xs font-medium">
            {label}
          </p>
          <p className="text-foreground mt-2 truncate text-xl font-bold tabular-nums">
            {valor}
          </p>
          <p className="text-muted-foreground mt-1 truncate text-[11px]">{detalhe}</p>
        </div>
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tom}`}
        >
          <Icone className="h-5 w-5" aria-hidden="true" />
        </span>
      </div>
      <Link
        to={href}
        className="text-muted-foreground hover:text-foreground mt-3 inline-block text-[11px] font-medium"
      >
        Ver detalhes
      </Link>
    </Card>
  );
}

/** Donut de documentos por situação de validade. */
function DonutDocumentos({ stats }: { stats: FuncionariosDashboardStats }) {
  const total = stats.documentos.length;
  const valores = DOCUMENTO_SITUACAO_ORDER.map(
    (situacao) => stats.documentosPorSituacao[situacao],
  );
  const soma = valores.reduce((acc, valor) => acc + valor, 0);

  let cursor = 0;
  const gradiente =
    soma > 0
      ? DOCUMENTO_SITUACAO_ORDER.map((situacao, index) => {
          const inicio = cursor;
          cursor += (valores[index] / soma) * 360;
          return `${DOCUMENTO_SITUACAO_COLOR[situacao]} ${inicio}deg ${cursor}deg`;
        }).join(',')
      : 'var(--muted) 0deg 360deg';

  return (
    <Card className="p-4">
      <TituloSecao
        titulo="Documentos por situação"
        descricao="Validade calculada sobre a data registrada"
      />

      <div className="mt-5 flex flex-col items-center gap-5 sm:flex-row">
        <div
          className="relative h-32 w-32 shrink-0 rounded-full"
          style={{ background: `conic-gradient(${gradiente})` }}
          role="img"
          aria-label={`Total de ${total} documentos`}
        >
          <div className="bg-card absolute inset-7 flex flex-col items-center justify-center rounded-full">
            <span className="text-foreground text-xl font-bold tabular-nums">
              {total}
            </span>
            <span className="text-muted-foreground text-[10px]">
              {total === 1 ? 'documento' : 'documentos'}
            </span>
          </div>
        </div>

        <ul className="w-full space-y-2">
          {DOCUMENTO_SITUACAO_ORDER.map((situacao: DocumentoSituacao) => (
            <li key={situacao} className="flex items-center gap-2 text-xs">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ background: DOCUMENTO_SITUACAO_COLOR[situacao] }}
                aria-hidden="true"
              />
              <span className="text-foreground flex-1 truncate">
                {DOCUMENTO_SITUACAO_LABEL[situacao]}
              </span>
              <span className="text-muted-foreground tabular-nums">
                {stats.documentosPorSituacao[situacao]}
              </span>
              <span className="text-muted-foreground w-9 text-right tabular-nums">
                {percentual(stats.documentosPorSituacao[situacao], soma)}%
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-4">
        <Button
          to={`${FUNCIONARIOS_BASE_ROUTE}/documentos`}
          variant="outline"
          size="sm"
        >
          <FolderCheck className="mr-2 h-4 w-4" />
          Abrir meus documentos
        </Button>
      </div>
    </Card>
  );
}

/** Checklist de completude do cadastro funcional. */
function CompletudeCadastro({
  stats,
}: {
  stats: FuncionariosDashboardStats;
}) {
  const { completude } = stats;

  return (
    <Card className="p-4">
      <TituloSecao
        titulo="Completude do meu cadastro"
        descricao={`${completude.concluidas} de ${completude.total} etapas concluídas`}
      />

      <div className="mt-4">
        <div
          className="bg-muted h-2 w-full overflow-hidden rounded-full"
          role="progressbar"
          aria-valuenow={completude.percentual}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Completude do cadastro funcional"
        >
          <div
            className="h-full rounded-full bg-teal-500 transition-all"
            style={{ width: `${completude.percentual}%` }}
          />
        </div>
        <p className="text-muted-foreground mt-1.5 text-[11px]">
          {completude.percentual}% concluído
        </p>
      </div>

      <ul className="mt-4 space-y-2">
        {completude.etapas.map((etapa) => (
          <li key={etapa.key} className="flex items-start gap-2.5">
            <span
              className={
                etapa.concluida
                  ? 'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-teal-500/15 text-teal-600 dark:text-teal-300'
                  : 'border-border mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border'
              }
              aria-hidden="true"
            >
              {etapa.concluida ? <BadgeCheck className="h-3 w-3" /> : null}
            </span>
            <div className="min-w-0">
              <p className="text-foreground truncate text-xs font-medium">
                {etapa.label}
              </p>
              <p className="text-muted-foreground truncate text-[11px]">
                {etapa.detalhe}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

const TOM_ALERTA: Record<AlertaFuncionario['tom'], string> = {
  danger: 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300',
  warning: 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300',
  info: 'border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300',
};

/** Lista de pendências acionáveis do colaborador. */
function Alertas({ stats }: { stats: FuncionariosDashboardStats }) {
  if (stats.alertas.length === 0) {
    return (
      <Card className="p-4">
        <TituloSecao
          titulo="Pendências"
          descricao="Nenhum item requer sua atenção"
        />
        <div className="mt-4 flex items-center gap-3 rounded-lg border border-teal-500/25 bg-teal-500/10 p-3">
          <ShieldCheck className="h-5 w-5 shrink-0 text-teal-600 dark:text-teal-300" />
          <p className="text-foreground text-xs">
            Seu cadastro está regular: sem documentos vencidos, contrato vigente
            e etapas de admissão concluídas.
          </p>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-4">
      <TituloSecao
        titulo="Pendências"
        descricao={`${stats.alertas.length} ${
          stats.alertas.length === 1 ? 'item requer' : 'itens requerem'
        } sua atenção`}
      />
      <ul className="mt-4 space-y-2">
        {stats.alertas.map((alerta) => (
          <li key={alerta.id}>
            <Link
              to={alerta.href}
              className="flex items-start gap-3 rounded-lg border p-3 transition-colors hover:brightness-105"
            >
              <span
                className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${TOM_ALERTA[alerta.tom]}`}
              >
                <CircleAlert className="h-4 w-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="text-foreground block text-xs font-semibold">
                  {alerta.titulo}
                </span>
                <span className="text-muted-foreground mt-0.5 block text-[11px]">
                  {alerta.descricao}
                </span>
              </span>
              <ArrowUpRight className="text-muted-foreground mt-1 h-3.5 w-3.5 shrink-0" />
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/** Cargo, lotação e contrato vigente. */
function MeuCargo({ stats }: { stats: FuncionariosDashboardStats }) {
  const cargo = stats.cargoAtual;
  const contrato = stats.contratoAtivo;

  return (
    <Card className="p-4">
      <TituloSecao
        titulo="Meu cargo e meu contrato"
        descricao="Dados funcionais registrados pelo RH"
      />

      <dl className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="border-border bg-card/60 rounded-lg border p-3">
          <dt className="text-muted-foreground text-[11px]">Cargo</dt>
          <dd className="text-foreground mt-0.5 text-sm font-semibold">
            {cargo?.cargo ?? 'Cargo não disponível'}
          </dd>
          <p className="text-muted-foreground mt-0.5 text-[11px]">
            {cargo?.departamento ?? 'Departamento não informado'}
          </p>
        </div>

        <div className="border-border bg-card/60 rounded-lg border p-3">
          <dt className="text-muted-foreground text-[11px]">Contrato</dt>
          <dd className="text-foreground mt-0.5 text-sm font-semibold">
            {contrato?.tipoRotulo ?? 'Sem contrato vigente'}
          </dd>
          <p className="text-muted-foreground mt-0.5 text-[11px]">
            {contrato
              ? contrato.end_date
                ? `Vigência até ${formatarData(contrato.end_date)}`
                : 'Sem data de encerramento'
              : 'Nenhum contrato registrado'}
          </p>
        </div>
      </dl>

      <div className="mt-3 flex flex-wrap gap-2">
        <Button to={`${FUNCIONARIOS_BASE_ROUTE}/dados`} variant="outline" size="sm">
          <IdCard className="mr-2 h-4 w-4" />
          Meus dados
        </Button>
        <Button
          to={`${FUNCIONARIOS_BASE_ROUTE}/contrato`}
          variant="outline"
          size="sm"
        >
          <FileSignature className="mr-2 h-4 w-4" />
          Meu contrato
        </Button>
      </div>
    </Card>
  );
}

/** Linha do tempo da situação funcional. */
function MinhaJornada({ stats }: { stats: FuncionariosDashboardStats }) {
  if (stats.historico.length === 0) {
    return (
      <Card className="p-4">
        <TituloSecao
          titulo="Minha jornada"
          descricao="Histórico de situação funcional"
        />
        <div className="mt-4">
          <EmptyState
            icon={Route}
            title="Sem histórico registrado"
            description="As mudanças de situação funcional aparecem aqui assim que o RH registrar a admissão."
          />
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-4">
      <TituloSecao
        titulo="Minha jornada"
        descricao="Histórico de situação funcional"
        acao={{
          label: 'Ver jornada completa',
          href: `${FUNCIONARIOS_BASE_ROUTE}/historico`,
        }}
      />

      <ol className="mt-4 space-y-3">
        {stats.historico.slice(0, 5).map((registro) => (
          <li key={registro.id} className="flex items-start gap-3">
            <span
              className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ background: STATUS_COLOR[registro.status] ?? '#94a3b8' }}
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="text-foreground text-xs font-medium">
                {registro.statusRotulo}
                {registro.atual && (
                  <span className="text-muted-foreground ml-2 text-[10px]">
                    situação atual
                  </span>
                )}
              </p>
              <p className="text-muted-foreground text-[11px]">
                Desde {formatarData(registro.start_date)}
                {registro.notes ? ` · ${registro.notes}` : ''}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </Card>
  );
}

/** Conteúdo do painel, renderizado apenas quando `state === 'ready'`. */
function PainelConteudo({ stats }: { stats: FuncionariosDashboardStats }) {
  const inicioSituacao = useMemo(() => {
    const atual = stats.historico.find((registro) => registro.atual);
    return atual?.start_date ?? stats.vinculo.hire_date;
  }, [stats.historico, stats.vinculo.hire_date]);

  const documentosValidos = stats.documentosPorSituacao.valid;
  const totalDocumentos = stats.documentos.length;
  const vencidos = stats.documentosPorSituacao.expired;
  const aVencer = stats.documentosPorSituacao.expiring;

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Minha situação"
          valor={nomeStatus(stats.vinculo.status)}
          detalhe={
            inicioSituacao
              ? `desde ${formatarData(inicioSituacao)}`
              : 'sem data registrada'
          }
          icone={UserRound}
          tom="bg-teal-500/10 text-teal-600 dark:text-teal-300"
          href={`${FUNCIONARIOS_BASE_ROUTE}/dados`}
        />
        <KpiCard
          label="Tempo de casa"
          valor={stats.tempoDeCasa?.rotulo ?? '—'}
          detalhe={
            stats.vinculo.hire_date
              ? `admissão em ${formatarData(stats.vinculo.hire_date)}`
              : 'admissão não informada'
          }
          icone={CalendarDays}
          tom="bg-sky-500/10 text-sky-600 dark:text-sky-300"
          href={`${FUNCIONARIOS_BASE_ROUTE}/historico`}
        />
        <KpiCard
          label="Documentos válidos"
          valor={`${documentosValidos}/${totalDocumentos}`}
          detalhe={
            totalDocumentos === 0
              ? 'nenhum documento registrado'
              : `${aVencer} a vencer · ${vencidos} vencidos`
          }
          icone={FolderCheck}
          tom="bg-violet-500/10 text-violet-600 dark:text-violet-300"
          href={`${FUNCIONARIOS_BASE_ROUTE}/documentos`}
        />
        <KpiCard
          label="Contrato vigente"
          valor={stats.contratoAtivo?.tipoRotulo ?? 'Sem contrato'}
          detalhe={
            stats.contratoAtivo?.diasParaTermino != null
              ? `termina em ${stats.contratoAtivo.diasParaTermino} dias`
              : stats.contratoAtivo
                ? 'sem data de encerramento'
                : 'nenhum contrato registrado'
          }
          icone={FileSignature}
          tom="bg-amber-500/10 text-amber-600 dark:text-amber-300"
          href={`${FUNCIONARIOS_BASE_ROUTE}/contrato`}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <DonutDocumentos stats={stats} />
        <CompletudeCadastro stats={stats} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Alertas stats={stats} />
        <MeuCargo stats={stats} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <MinhaJornada stats={stats} />
        <Card className="p-4">
          <TituloSecao
            titulo="Meus atalhos"
            descricao="Acesso direto às telas do autoatendimento"
          />
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <Button
              to={`${FUNCIONARIOS_BASE_ROUTE}/dados`}
              variant="outline"
              size="sm"
            >
              <UserRound className="mr-2 h-4 w-4" />
              Meus dados
            </Button>
            <Button
              to={`${FUNCIONARIOS_BASE_ROUTE}/documentos`}
              variant="outline"
              size="sm"
            >
              <FolderCheck className="mr-2 h-4 w-4" />
              Meus documentos
            </Button>
            <Button
              to={`${FUNCIONARIOS_BASE_ROUTE}/contrato`}
              variant="outline"
              size="sm"
            >
              <FileSignature className="mr-2 h-4 w-4" />
              Meu contrato
            </Button>
            <Button
              to={`${FUNCIONARIOS_BASE_ROUTE}/historico`}
              variant="outline"
              size="sm"
            >
              <Route className="mr-2 h-4 w-4" />
              Minha jornada
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}

export function DashboardFuncionarios() {
  const { state, stats, nome, vinculo, refetch } = useFuncionarios();
  const status = vinculo?.status ?? null;

  return (
    <div>
      <FuncionariosPageHeader
        title={`${saudacao()}, ${nome}`}
        description="Seus dados funcionais, documentos e jornada em um só lugar."
        icon={UserRound}
        breadcrumb={false}
        badge={
          status ? (
            <FuncionariosStatusBadge
              label={nomeStatus(status)}
              tone={statusTone(status)}
            />
          ) : undefined
        }
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => void refetch()}
            disabled={state === 'loading'}
          >
            <RefreshCw
              className={`mr-2 h-4 w-4 ${state === 'loading' ? 'animate-spin' : ''}`}
            />
            Atualizar
          </Button>
        }
      />

      <FuncionariosStateGate>
        {stats ? <PainelConteudo stats={stats} /> : null}
      </FuncionariosStateGate>

      {state === 'ready' && (
        <p className="text-muted-foreground mt-6 flex items-center gap-1.5 text-[11px]">
          <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
          Indicadores calculados a partir do seu vínculo funcional registrado.
        </p>
      )}
    </div>
  );
}

export default DashboardFuncionarios;