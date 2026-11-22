/**
 * Meus documentos — documentos do próprio colaborador com situação de validade.
 *
 * SOMENTE leitura. Esta tela não faz upload: `employee_documents` é gerenciado
 * pelo RH e o bucket de documentos é privado. Listar aqui não expõe o arquivo
 * (não há link de download), apenas o registro e a validade.
 */

import { FolderCheck } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { useFuncionarios } from '@/modules/funcionarios/FuncionariosContext';
import {
  FuncionariosPageHeader,
} from '@/modules/funcionarios/components/FuncionariosPageHeader';
import {
  FuncionariosStateGate,
  FuncionariosVazio,
} from '@/modules/funcionarios/components/FuncionariosStates';
import {
  DIAS_ALERTA_DOCUMENTO,
  DOCUMENTO_SITUACAO_COLOR,
  DOCUMENTO_SITUACAO_LABEL,
  type DocumentoSituacao,
} from '@/modules/funcionarios/constants';
import { formatarData } from '@/modules/funcionarios/services';

const TOM_SITUACAO: Record<DocumentoSituacao, 'success' | 'warning' | 'danger' | 'secondary'> = {
  valid: 'success',
  expiring: 'warning',
  expired: 'danger',
  undated: 'secondary',
};

function Conteudo() {
  const { stats } = useFuncionarios();

  if (!stats) return null;

  if (stats.documentos.length === 0) {
    return (
      <FuncionariosVazio
        titulo="Nenhum documento registrado"
        descricao="Assim que o RH anexar seus documentos, eles aparecem aqui com a situação de validade."
        icone={FolderCheck}
      />
    );
  }

  return (
    <div className="space-y-3">
      <Card className="p-4">
        <p className="text-muted-foreground text-xs leading-5">
          A validade é calculada sobre a data registrada pelo RH. Documentos com
          vencimento em até {DIAS_ALERTA_DOCUMENTO} dias são sinalizados como
          "a vencer". Documentos sem data de validade aparecem como "sem data" —
          eles existem, mas não são verificáveis por data.
        </p>
      </Card>

      <Card className="overflow-hidden p-0">
        <ul className="divide-border divide-y">
          {stats.documentos.map((documento) => (
            <li
              key={documento.id}
              className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 items-start gap-3">
                <span
                  className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{
                    background: DOCUMENTO_SITUACAO_COLOR[documento.situacao],
                  }}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="text-foreground truncate text-sm font-semibold">
                    {documento.tipoRotulo}
                  </p>
                  <p className="text-muted-foreground mt-0.5 text-[11px]">
                    Emitido em {formatarData(documento.issue_date)} · Validade{' '}
                    {formatarData(documento.expiry_date)}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <Badge variant={TOM_SITUACAO[documento.situacao]}>
                  {DOCUMENTO_SITUACAO_LABEL[documento.situacao]}
                </Badge>
                {documento.diasParaVencer !== null && (
                  <span className="text-muted-foreground text-[11px] tabular-nums">
                    {documento.diasParaVencer < 0
                      ? `venceu há ${Math.abs(documento.diasParaVencer)} dias`
                      : `vence em ${documento.diasParaVencer} dias`}
                  </span>
                )}
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

export function MeusDocumentosPage() {
  return (
    <div>
      <FuncionariosPageHeader
        title="Meus documentos"
        description="Documentos registrados e situação de validade."
        icon={FolderCheck}
        breadcrumb
      />
      <FuncionariosStateGate>
        <Conteudo />
      </FuncionariosStateGate>
    </div>
  );
}

export default MeusDocumentosPage;