import { motion } from 'framer-motion';
import { AlertTriangle, MessageCircle, Mail, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { COMPANY, getWhatsAppUrl, WHATSAPP_MESSAGES } from '@/config';

/**
 * Estado honesto para formulários públicos cujo destino real ainda não existe.
 *
 * POR QUE EXISTE: antes, páginas como /contato, /fornecedores e /parceiros
 * gravavam os dados em `localStorage` e exibiam "recebemos sua solicitação".
 * Isso é uma confirmação falsa: nenhum dado saía do navegador e o visitante
 * acreditava ter sido atendido. Aqui o estado é explícito — nada foi enviado —
 * e o caminho real de contato (WhatsApp/e-mail) fica visível.
 *
 * REGRA DE USO: só usar quando não houver endpoint/RPC autorizado. No dia em que
 * o envio existir, o componente deve ser substituído pelo estado de sucesso
 * verdadeiro, nunca mantido em paralelo.
 */
export function SubmissionUnavailableNotice({
  contexto,
  onRetry,
}: {
  /** Assunto do formulário, para a mensagem não parecer genérica. */
  contexto: string;
  /** Reabre o formulário para nova tentativa. */
  onRetry: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      role="status"
      aria-live="polite"
      className="w-full"
    >
      <Card
        variant="default"
        className="border-warning/40 rounded-2xl p-6 sm:p-8"
      >
        <div className="mb-4 flex items-start gap-3">
          <span className="bg-warning/15 text-warning flex h-11 w-11 shrink-0 items-center justify-center rounded-full">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h3 className="text-foreground text-lg font-bold">
              Não foi possível enviar agora
            </h3>
            <p className="text-muted-foreground mt-1 text-sm">
              {contexto} <strong>não foi enviado</strong> e seus dados não foram
              armazenados. O envio online ainda não está disponível — mas você
              pode falar diretamente com a nossa equipe pelos canais abaixo.
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <Button
            variant="primary"
            onClick={() =>
              window.open(
                getWhatsAppUrl(
                  COMPANY.whatsapp,
                  WHATSAPP_MESSAGES.whatsappButton,
                ),
                '_blank',
                'noopener,noreferrer',
              )
            }
            leftIcon={<MessageCircle className="h-4 w-4" />}
          >
            Falar no WhatsApp
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              window.location.href = `mailto:${COMPANY.email}`;
            }}
            leftIcon={<Mail className="h-4 w-4" />}
          >
            Enviar e-mail
          </Button>
          <Button
            variant="ghost"
            onClick={onRetry}
            leftIcon={<ArrowRight className="h-4 w-4" />}
          >
            Voltar ao formulário
          </Button>
        </div>
      </Card>
    </motion.div>
  );
}
