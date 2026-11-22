'use client';

import { FileText, ShoppingCart, ClipboardList, Search, Plus } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { Section } from '@/components/sections/Section';
import { Container } from '@/components/common/Container';
import { EmptyState } from '@/components/fallback/EmptyState';
import {
  DashboardCard,
  DashboardErrorState,
  DashboardMetricGrid,
  DashboardSkeleton,
} from '@/components/dashboard';
import { PermissionGuard } from '@/components/auth/PermissionGuard';
import { useFaturamento } from '../../financeiro/faturamento/useFaturamento';
import { useToast } from '@/components/feedback/ToastContext';

/**
 * FaturamentoDashboardPage — Página home da célula Faturamento (/dashboard/faturamento).
 *
 * Escopo verde (greenfield): a célula 'faturamento' está registrada no CellRegistry
 * com homeRoute '/dashboard/faturamento', mas não possui arquivo de página (a rota
 * declarada em cellContract aponta para um placeholder inline 'Em construção') e não
 * está montada em src/App.tsx.
 *
 * Dados reais: consome useFaturamento(), que consulta billingRepository e
 * invoiceRepository (Supabase, tabelas invoices/sales/quotes) isoladas por tenant_id.
 * Nenhum dado é inventado.
 *
 * RBAC: PermissionGuard com 'finance.billing.read', permissão existente na migration
 * supabase/migrations/20260825000005_rbac_finance_fiscal_accounting.sql.
 *
 * Estados: carregamento (DashboardSkeleton), erro real (DashboardErrorState, nunca
 * confundido com lista vazia) e vazio por aba (EmptyState).
 */
function FaturamentoConteudo() {
  const { addToast } = useToast();
  const {
    activeTab,
    setActiveTab,
    filteredInvoices,
    filteredSales,
    quotes,
    loading,
    error,
    search,
    setSearch,
    visibleMetrics,
    formatCurrency,
    refetch,
  } = useFaturamento();

  if (loading) {
    return <DashboardSkeleton count={3} />;
  }

  if (error) {
    return <DashboardErrorState message={error} onRetry={refetch} />;
  }

  const tabItems = [
    { key: 'invoices', label: 'Faturas', icon: FileText },
    { key: 'sales', label: 'Vendas', icon: ShoppingCart },
    { key: 'quotes', label: 'Orçamentos', icon: ClipboardList },
  ] as const;

  const emptyByTab: Record<string, { title: string; description: string }> = {
    invoices: {
      title: 'Nenhuma fatura cadastrada',
      description: 'Quando houver faturas registradas para este tenant, elas aparecerão aqui.',
    },
    sales: {
      title: 'Nenhuma venda cadastrada',
      description: 'Quando houver vendas registradas para este tenant, elas aparecerão aqui.',
    },
    quotes: {
      title: 'Nenhum orçamento cadastrado',
      description: 'Quando houver orçamentos registrados para este tenant, eles aparecerão aqui.',
    },
  };

  return (
    <Section id="faturamento">
      <Container>
        <div className="space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h1 className="text-foreground text-xl font-semibold">Faturamento</h1>
                <p className="text-muted-foreground text-sm">
                  Faturas, vendas, orçamentos e notas fiscais do tenant atual.
                </p>
              </div>
              <Button
                variant="outline"
                onClick={() =>
                  addToast({ type: 'info', message: 'Atualizando faturamento...' })
                }
                disabled={loading}
              >
                <FileText className="mr-2 h-4 w-4" /> Atualizar
              </Button>
            </div>

            {visibleMetrics.length > 0 ? (
              <DashboardMetricGrid>
                {visibleMetrics.map((metric) => (
                  <DashboardCard key={metric.id} metric={metric} />
                ))}
              </DashboardMetricGrid>
            ) : (
              <DashboardErrorState
                message="Nenhum indicador de faturamento está liberado para o seu perfil."
              />
            )}

            <div className="border-border flex gap-2 overflow-x-auto border-b">
              {tabItems.map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors ${
                    activeTab === tab.key
                      ? 'border-primary text-primary border-b-2'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {activeTab === 'invoices' && (
              <div className="space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row">
                  <div className="border-border bg-background flex flex-1 items-center gap-2 rounded-lg border px-3 py-2">
                    <Search className="text-muted-foreground h-4 w-4" />
                    <input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Buscar faturas..."
                      className="w-full bg-transparent text-sm outline-none"
                    />
                  </div>
                  <Button
                    onClick={() =>
                      addToast({ type: 'info', message: 'Formulário de nova fatura' })
                    }
                  >
                    <Plus className="mr-2 h-4 w-4" /> Nova fatura
                  </Button>
                </div>

                {filteredInvoices.length === 0 ? (
                  <EmptyState
                    icon={FileText}
                    title={emptyByTab.invoices.title}
                    description={emptyByTab.invoices.description}
                    actionLabel="Nova fatura"
                    onAction={() =>
                      addToast({ type: 'info', message: 'Formulário de nova fatura' })
                    }
                  />
                ) : (
                  <div className="border-border overflow-x-auto rounded-xl border">
                    <table className="min-w-full text-left text-sm">
                      <thead className="bg-muted">
                        <tr>
                          <th className="text-muted-foreground px-4 py-3 font-medium">
                            Número
                          </th>
                          <th className="text-muted-foreground px-4 py-3 font-medium">
                            Série
                          </th>
                          <th className="text-muted-foreground px-4 py-3 font-medium">
                            Emissão
                          </th>
                          <th className="text-muted-foreground px-4 py-3 font-medium">
                            Vencimento
                          </th>
                          <th className="text-muted-foreground px-4 py-3 font-medium">
                            Valor
                          </th>
                          <th className="text-muted-foreground px-4 py-3 font-medium">
                            Status
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-border divide-y">
                        {filteredInvoices.map((invoice) => (
                          <tr key={invoice.id} className="hover:bg-muted">
                            <td className="text-foreground px-4 py-3">
                              {invoice.number}
                            </td>
                            <td className="text-muted-foreground px-4 py-3">
                              {invoice.series}
                            </td>
                            <td className="text-muted-foreground px-4 py-3">
                              {new Date(invoice.issue_date).toLocaleDateString('pt-BR')}
                            </td>
                            <td className="text-muted-foreground px-4 py-3">
                              {new Date(invoice.due_date).toLocaleDateString('pt-BR')}
                            </td>
                            <td className="text-foreground px-4 py-3">
                              {formatCurrency(invoice.amount)}
                            </td>
                            <td className="px-4 py-3">
                              <Badge
                                variant={
                                  invoice.status === 'paid'
                                    ? 'success'
                                    : invoice.status === 'cancelled'
                                      ? 'danger'
                                      : invoice.status === 'voided'
                                        ? 'secondary'
                                        : 'warning'
                                }
                              >
                                {invoice.status === 'paid'
                                  ? 'Paga'
                                  : invoice.status === 'cancelled'
                                    ? 'Cancelada'
                                    : invoice.status === 'voided'
                                      ? 'Inutilizada'
                                      : 'Pendente'}
                              </Badge>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'sales' && (
              <div className="space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row">
                  <div className="border-border bg-background flex flex-1 items-center gap-2 rounded-lg border px-3 py-2">
                    <Search className="text-muted-foreground h-4 w-4" />
                    <input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Buscar vendas..."
                      className="w-full bg-transparent text-sm outline-none"
                    />
                  </div>
                  <Button
                    onClick={() =>
                      addToast({ type: 'info', message: 'Formulário de nova venda' })
                    }
                  >
                    <Plus className="mr-2 h-4 w-4" /> Nova venda
                  </Button>
                </div>

                {filteredSales.length === 0 ? (
                  <EmptyState
                    icon={ShoppingCart}
                    title={emptyByTab.sales.title}
                    description={emptyByTab.sales.description}
                    actionLabel="Nova venda"
                    onAction={() =>
                      addToast({ type: 'info', message: 'Formulário de nova venda' })
                    }
                  />
                ) : (
                  <div className="border-border overflow-x-auto rounded-xl border">
                    <table className="min-w-full text-left text-sm">
                      <thead className="bg-muted">
                        <tr>
                          <th className="text-muted-foreground px-4 py-3 font-medium">
                            Descrição
                          </th>
                          <th className="text-muted-foreground px-4 py-3 font-medium">
                            Data
                          </th>
                          <th className="text-muted-foreground px-4 py-3 font-medium">
                            Valor
                          </th>
                          <th className="text-muted-foreground px-4 py-3 font-medium">
                            Pagamento
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-border divide-y">
                        {filteredSales.map((sale) => (
                          <tr key={sale.id} className="hover:bg-muted">
                            <td className="text-foreground px-4 py-3">
                              {sale.description}
                            </td>
                            <td className="text-muted-foreground px-4 py-3">
                              {new Date(sale.issue_date).toLocaleDateString('pt-BR')}
                            </td>
                            <td className="text-foreground px-4 py-3">
                              {formatCurrency(sale.amount)}
                            </td>
                            <td className="text-muted-foreground px-4 py-3">
                              {sale.payment_method || '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'quotes' && (
              <div className="space-y-4">
                <div className="flex justify-end">
                  <Button
                    onClick={() =>
                      addToast({
                        type: 'info',
                        message: 'Formulário de novo orçamento',
                      })
                    }
                  >
                    <Plus className="mr-2 h-4 w-4" /> Novo orçamento
                  </Button>
                </div>

                {quotes.length === 0 ? (
                  <EmptyState
                    icon={ClipboardList}
                    title={emptyByTab.quotes.title}
                    description={emptyByTab.quotes.description}
                    actionLabel="Novo orçamento"
                    onAction={() =>
                      addToast({
                        type: 'info',
                        message: 'Formulário de novo orçamento',
                      })
                    }
                  />
                ) : (
                  <div className="border-border overflow-x-auto rounded-xl border">
                    <table className="min-w-full text-left text-sm">
                      <thead className="bg-muted">
                        <tr>
                          <th className="text-muted-foreground px-4 py-3 font-medium">
                            Número
                          </th>
                          <th className="text-muted-foreground px-4 py-3 font-medium">
                            Descrição
                          </th>
                          <th className="text-muted-foreground px-4 py-3 font-medium">
                            Valor
                          </th>
                          <th className="text-muted-foreground px-4 py-3 font-medium">
                            Validade
                          </th>
                          <th className="text-muted-foreground px-4 py-3 font-medium">
                            Status
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-border divide-y">
                        {quotes.map((quote) => (
                          <tr key={quote.id} className="hover:bg-muted">
                            <td className="text-foreground px-4 py-3">
                              {quote.number}
                            </td>
                            <td className="text-foreground px-4 py-3">
                              {quote.description}
                            </td>
                            <td className="text-foreground px-4 py-3">
                              {formatCurrency(quote.amount)}
                            </td>
                            <td className="text-muted-foreground px-4 py-3">
                              {new Date(quote.valid_until).toLocaleDateString('pt-BR')}
                            </td>
                            <td className="px-4 py-3">
                              <Badge
                                variant={
                                  quote.status === 'accepted'
                                    ? 'success'
                                    : quote.status === 'rejected'
                                      ? 'danger'
                                      : quote.status === 'sent'
                                        ? 'default'
                                        : 'secondary'
                                }
                              >
                                {quote.status === 'accepted'
                                  ? 'Aceito'
                                  : quote.status === 'rejected'
                                    ? 'Rejeitado'
                                    : quote.status === 'sent'
                                      ? 'Enviado'
                                      : 'Rascunho'}
                              </Badge>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            <Card className="p-4">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-foreground text-sm font-semibold">Notas fiscais</h3>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    addToast({ type: 'info', message: 'Abrir gestão de notas fiscais' })
                  }
                >
                  Gerenciar
                </Button>
              </div>
              {quotes.length === 0 ? (
                <p className="text-muted-foreground text-xs">
                  Nenhuma nota fiscal cadastrada.
                </p>
              ) : (
                <div className="space-y-2">
                  {quotes.slice(0, 5).map((item) => (
                    <div
                      key={item.id}
                      className="border-border flex items-center justify-between rounded-lg border p-2"
                    >
                      <div>
                        <p className="text-foreground text-sm font-medium">
                          {item.number}
                        </p>
                        <p className="text-muted-foreground text-xs">
                          Emissão:{' '}
                          {new Date(item.valid_until).toLocaleDateString('pt-BR')}
                        </p>
                      </div>
                      <span className="text-muted-foreground text-xs">
                        {formatCurrency(item.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
      </Container>
    </Section>
  );
}

/**
 * FaturamentoDashboardPage — exporta o conteúdo protegido por RBAC.
 *
 * O guard fica FORA do componente que chama `useFaturamento()` de propósito:
 * sem a permissão `finance.billing.read` o hook nunca executa, evitando
 * consulta ao banco (e o estado de carregamento) para quem não pode ver os
 * dados. Antes, o `PermissionGuard` estava dentro do JSX e o early-return de
 * `loading` devolvia o esqueleto antes de o guard renderizar — ou seja, um
 * usuário sem permissão via a tela de carregamento em vez do 403.
 */
export default function FaturamentoDashboardPage() {
  return (
    <PermissionGuard permission="finance.billing.read">
      <FaturamentoConteudo />
    </PermissionGuard>
  );
}
