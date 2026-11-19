import { useState, type FormEvent } from 'react';
import { MessageCircle, ShieldCheck } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Button } from '@/components/ui/Button';
import { COMPANY, CONTACTS, getWhatsAppUrl } from '@/config';

interface JobApplicationWhatsAppFallbackProps {
  jobTitle: string;
  city?: string;
  state?: string;
  tenantId?: string;
}

/**
 * Candidatura por WhatsApp para visitante sem conta.
 *
 * POR QUE EXISTE: o fluxo persistido exige login (RLS de `applications`). Sem
 * uma alternativa honesta, o visitante que vem do anúncio não tem por onde
 * começar. Este caminho monta a mensagem e abre o aplicativo — nada é gravado
 * no sistema e nada é confirmado como recebido: o envio acontece na conversa.
 */
export function JobApplicationWhatsAppFallback({
  jobTitle,
  city,
  state,
  tenantId,
}: JobApplicationWhatsAppFallbackProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [cityField, setCityField] = useState(city ?? '');
  const [message, setMessage] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [preparedUrl, setPreparedUrl] = useState<string | null>(null);

  const location = [city, state].filter(Boolean).join('/');
  const reference = tenantId ? `\nRef. interna: ${tenantId.slice(0, 8)}` : '';

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!name.trim() || !phone.trim()) {
      setFieldError('Informe seu nome e um telefone para contato.');
      return;
    }

    setFieldError(null);

    const text = [
      `Olá! Quero me candidatar à vaga de ${jobTitle}${location ? ` (${location})` : ''}.`,
      '',
      `Nome: ${name.trim()}`,
      `Telefone: ${phone.trim()}`,
      cityField.trim() ? `Cidade: ${cityField.trim()}` : '',
      message.trim() ? `Mensagem: ${message.trim()}` : '',
      '',
      `Declaro estar de acordo com o uso dos meus dados para este processo seletivo (LGPD).${reference}`,
    ]
      .filter((line) => line !== '')
      .join('\n');

    const url = getWhatsAppUrl(CONTACTS.whatsapp, text);
    setPreparedUrl(url);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <Card variant="default" className="rounded-2xl p-6 sm:p-8">
      <div className="flex items-start gap-4">
        <div className="bg-primary/10 text-primary rounded-xl p-3">
          <MessageCircle aria-hidden="true" className="h-5 w-5" />
        </div>
        <div>
          <h3 className="text-foreground text-xl font-bold">
            Prefere não criar conta agora?
          </h3>
          <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
            Preencha os dados abaixo e continue no WhatsApp da {COMPANY.name}.
            Sua mensagem é montada aqui e enviada por você na conversa — ela não
            é registrada no sistema e não gera protocolo até que você a envie.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 grid gap-4 sm:grid-cols-2">
        <Input
          id="wa-application-name"
          label="Nome completo *"
          value={name}
          onChange={(event) => setName(event.target.value)}
          autoComplete="name"
          required
        />
        <Input
          id="wa-application-phone"
          label="Telefone com DDD *"
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          inputMode="tel"
          autoComplete="tel"
          required
        />
        <Input
          id="wa-application-city"
          label="Cidade"
          value={cityField}
          onChange={(event) => setCityField(event.target.value)}
          autoComplete="address-level2"
        />
        <div className="sm:col-span-2">
          <Textarea
            id="wa-application-message"
            label="Mensagem (opcional)"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            rows={3}
            maxLength={600}
            placeholder="Conte rapidamente sua experiência com a função."
          />
        </div>

        {fieldError && (
          <p role="alert" className="text-destructive text-sm sm:col-span-2">
            {fieldError}
          </p>
        )}

        <div className="flex flex-col gap-3 sm:col-span-2">
          <Button type="submit" variant="primary" size="lg">
            <MessageCircle className="mr-2 h-4 w-4" aria-hidden="true" />
            Continuar no WhatsApp
          </Button>

          <p className="text-muted-foreground flex items-start gap-2 text-xs leading-relaxed">
            <ShieldCheck
              aria-hidden="true"
              className="mt-0.5 h-4 w-4 shrink-0"
            />
            Seus dados só saem do navegador quando você envia a mensagem no
            aplicativo. Para acompanhar candidaturas e guardar o currículo no
            sistema, use a conta de candidato.
          </p>

          {preparedUrl && (
            <p role="status" className="text-muted-foreground text-xs">
              Mensagem preparada. Se o WhatsApp não abriu,{' '}
              <a
                className="text-primary font-semibold underline"
                href={preparedUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                abra a conversa manualmente
              </a>
              .
            </p>
          )}
        </div>
      </form>
    </Card>
  );
}
