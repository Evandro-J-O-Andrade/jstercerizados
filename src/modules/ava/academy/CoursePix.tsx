import { useEffect, useRef, useState } from 'react';

interface CoursePixProps {
  scope: string;
  title: string;
  amountCents: number;
  expiresAt: string;
  instructions: { ticket: string; copyPaste: string; qrBase64: string };
}

// Render only for the active owner's pending order. The server validates the price and expiration.
function ScopedPix({
  title,
  amountCents,
  expiresAt,
  instructions,
}: CoursePixProps) {
  const code = useRef<HTMLTextAreaElement>(null);
  const [message, setMessage] = useState('');
  const expires = Date.parse(expiresAt);
  const [ended, setEnded] = useState(
    () => !Number.isFinite(expires) || expires <= Date.now(),
  );
  useEffect(() => {
    if (ended) return;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const remaining = expires - Date.now();
      if (remaining <= 0) setEnded(true);
      else timer = setTimeout(tick, Math.min(remaining, 60000));
    };
    tick();
    return () => clearTimeout(timer);
  }, [ended, expires]);
  if (ended)
    return (
      <p role="status">
        Prazo encerrado. Consulte o pagamento antes de gerar outro Pix.
      </p>
    );
  const { qrBase64, ticket, copyPaste } = instructions;
  if (
    !Number.isSafeInteger(amountCents) ||
    amountCents <= 0 ||
    !copyPaste ||
    !/^https:\/\/www\.mercadopago\.com\.br\/(sandbox\/)?payments\/\d+\/ticket(\?[^\s]*)?$/.test(
      ticket,
    ) ||
    !/^[a-z0-9+/]{1,200000}={0,2}$/i.test(qrBase64)
  )
    return <p role="alert">O Pix não está disponível. Consulte seu pedido.</p>;
  async function copy() {
    if (expires <= Date.now()) {
      setEnded(true);
      return;
    }
    try {
      await navigator.clipboard.writeText(copyPaste);
      setMessage('Código Pix copiado.');
    } catch {
      code.current?.focus();
      code.current?.select();
      setMessage('Selecione e copie o código acima.');
    }
  }
  const expiry = new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'America/Sao_Paulo',
  }).format(expires);
  return (
    <section
      aria-label="Pagamento por Pix"
      className="border-border grid gap-5 rounded-2xl border p-5 sm:grid-cols-[13rem_minmax(0,1fr)]"
    >
      <div className="mx-auto w-52 self-center rounded-xl bg-white p-3">
        <img
          width="184"
          height="184"
          alt="QR Code do pedido. O código para copiar está ao lado."
          src={'data:image/png;base64,' + qrBase64}
        />
      </div>
      <div className="min-w-0 space-y-3">
        <h3 className="text-lg font-semibold">{title}</h3>
        <p className="text-2xl font-bold">
          {new Intl.NumberFormat('pt-BR', {
            style: 'currency',
            currency: 'BRL',
          }).format(amountCents / 100)}
        </p>
        <p>
          Válido até <time dateTime={expiresAt}>{expiry}</time> (horário de
          Brasília).
        </p>
        <label className="block text-sm">
          Pix Copia e Cola
          <textarea
            ref={code}
            readOnly
            spellCheck={false}
            value={copyPaste}
            rows={2}
            className="border-border bg-background mt-1 block w-full rounded-lg border p-2 break-all"
          />
        </label>
        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            className="bg-primary text-primary-foreground rounded-xl px-4 py-3 font-semibold"
            onClick={() => void copy()}
          >
            Copiar código Pix
          </button>
          <a
            href={ticket}
            rel="noopener noreferrer"
            target="_blank"
            className="underline underline-offset-4"
          >
            Abrir no Mercado Pago
          </a>
        </div>
        <p role="status">{message}</p>
      </div>
    </section>
  );
}

export function CoursePix(props: CoursePixProps) {
  return <ScopedPix key={props.scope + '|' + props.expiresAt} {...props} />;
}
