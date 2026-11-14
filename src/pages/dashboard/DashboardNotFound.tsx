import { Button } from '@/components/ui/Button';
import { Compass } from 'lucide-react';

/**
 * 404 da shell autenticada (`/dashboard/*`).
 *
 * Antes, uma rota inexistente dentro do dashboard caía no `ModuleRouter` de
 * fallback e renderizava uma tela vazia (ou "Em breve"), o que dava a falsa
 * impressão de que a navegação havia funcionado. Agora toda URL de dashboard
 * sem rota correspondente retorna um 404 explícito, com saída para o catálogo
 * de módulos.
 */
export default function DashboardNotFound() {
  return (
    <main
      data-testid="dashboard-not-found"
      className="flex min-h-[60dvh] items-center justify-center px-4 py-10"
    >
      <div className="max-w-md text-center">
        <div className="bg-muted mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full">
          <Compass className="text-muted-foreground h-10 w-10" />
        </div>
        <h1 className="text-foreground mb-2 text-4xl font-bold">404</h1>
        <h2 className="text-foreground mb-4 text-2xl font-bold">
          Página não encontrada
        </h2>
        <p className="text-muted-foreground mb-6">
          A rota acessada não existe neste painel. Verifique o endereço ou volte
          ao catálogo de módulos autorizados.
        </p>
        <div className="flex flex-col justify-center gap-3 sm:flex-row">
          <Button variant="primary" size="lg" to="/dashboard/modulos">
            Ver módulos
          </Button>
          <Button variant="outline" size="lg" to="/dashboard">
            Ir para o painel
          </Button>
        </div>
        <p className="text-muted-foreground mt-6 text-xs">
          Se você acredita que esta rota deveria existir, fale com o
          administrador. O acesso a dados continua protegido por RBAC e RLS.
        </p>
      </div>
    </main>
  );
}
