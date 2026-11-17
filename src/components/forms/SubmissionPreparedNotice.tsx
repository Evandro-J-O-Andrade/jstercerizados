import { motion } from 'framer-motion';
import { MessageCircle, ArrowRight, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { COMPANY, getWhatsAppUrl, WHATSAPP_MESSAGES } from '@/config';

/**
 * Estado honesto de "mensagem preparada" para formulários públicos.
 *
 * POR QUE EXISTE: os formulários de contato, orçamento e candidatura não têm
 * backend autorizado — o caminho real é abrir uma conversa no WhatsApp com a
 * mensagem já preenchida. Exibir "enviado"/"recebemos sua solicitação" seria
 * confirmar algo que não aconteceu: nada sai do navegador até o visitante
 * apertar "enviar" dentro do aplicativo.
 *
 * Este componente é o espelho de `SubmissionUnavailableNotice`: mesma família,
 * estados opostos. Use este quando a conversa é aberta; use o outro quando o
 * envio não estiver configurado.
 *
 * REGRA: ao existir backend/RPC autorizado, substituir por estado de sucesso
 * verdadeiro — nunca manter os dois em paralelo.
 */
export function SubmissionPreparedNotice({
  contexto,
  onRetry,
}: {
  /** Assunto do formulário, para a mensagem não parecer genérica. */
  contexto: string;
  /** Reabre o formulário para nova mensagem. */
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
      <Card variant="default" className="rounded-2xl p-8 text-center">
        <div className="bg-primary/10 text-primary mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full">
          <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
        </div>
        <h3 className="text-foreground mb-2 text-2xl font-bold">
          Mensagem preparada
        </h3>
        <p className="text-muted-foreground mx-auto mb-6 max-w-xl">
          Abrimos o WhatsApp com {contexto.toLowerCase()} preenchida.{' '}
          <strong>Envie a mensagem no aplicativo</strong> para que nossa equipe
          receba o pedido — nada é transmitido antes disso.
        </p>
        <div className="flex flex-col justify-center gap-2 sm:flex-row">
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
            Abrir WhatsApp novamente
          </Button>
          <Button
            variant="secondary"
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
