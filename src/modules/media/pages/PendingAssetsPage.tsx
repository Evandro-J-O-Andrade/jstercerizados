import { useEffect, useState } from 'react';
import { Check, FileImage } from 'lucide-react';
import {
  midasReconciliationRepository,
  type PendingStorageObject,
} from '../services/midas-reconciliation.repository';
import { useAuth } from '@/contexts/AuthContext';

export default function PendingAssetsPage() {
  const { currentTenantId } = useAuth();
  const [objects, setObjects] = useState<PendingStorageObject[]>([]);
  const [selected, setSelected] = useState<PendingStorageObject | null>(null);
  const [entityType, setEntityType] = useState<'company' | 'job' | 'service'>(
    'job',
  );
  const [entityId, setEntityId] = useState('');
  const [altText, setAltText] = useState('');
  const [purpose, setPurpose] = useState('gallery');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      setObjects(await midasReconciliationRepository.listPending());
      setError(null);
    } catch (cause: unknown) {
      setError(
        cause instanceof Error ? cause.message : 'Falha ao carregar MIDAS.',
      );
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    void load();
  }, []);

  const approve = async () => {
    if (
      !selected ||
      !currentTenantId ||
      !entityId.trim() ||
      !altText.trim() ||
      saving
    )
      return;
    setSaving(true);
    setError(null);
    try {
      await midasReconciliationRepository.catalog({
        storagePath: selected.name,
        tenantId: currentTenantId,
        entityType,
        entityId: entityId.trim(),
        purpose,
        altText: altText.trim(),
      });
      setSelected(null);
      setEntityId('');
      setAltText('');
      await load();
    } catch (cause: unknown) {
      setError(
        cause instanceof Error ? cause.message : 'Falha ao catalogar mídia.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="space-y-6 p-6" aria-labelledby="midas-pending-title">
      <header>
        <p className="text-primary text-sm font-medium">MIDAS</p>
        <h1 id="midas-pending-title" className="text-2xl font-semibold">
          Reconciliação de mídias
        </h1>
        <p className="text-muted-foreground text-sm">
          Objetos sem catálogo. Nenhuma associação é inferida pelo nome.
        </p>
      </header>
      {error && (
        <p
          role="alert"
          className="border-destructive/30 bg-destructive/10 text-destructive rounded-lg border p-3 text-sm"
        >
          {error}
        </p>
      )}
      {loading ? (
        <p>Carregando objetos pendentes…</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {objects.map((object) => (
            <button
              key={`${object.bucketId}/${object.name}`}
              type="button"
              onClick={() => setSelected(object)}
              className="border-border bg-card hover:border-primary overflow-hidden rounded-xl border text-left"
            >
              <img
                src={object.publicUrl}
                alt="Prévia pendente de catalogação"
                className="h-44 w-full object-cover"
              />
              <span className="block p-3">
                <strong className="block truncate">{object.name}</strong>
                <small className="text-muted-foreground">
                  {String(object.metadata.mimetype ?? 'MIME desconhecido')} ·{' '}
                  {String(object.metadata.size ?? 'tamanho desconhecido')}
                </small>
              </span>
            </button>
          ))}
        </div>
      )}
      {!loading && objects.length === 0 && (
        <p className="border-border text-muted-foreground rounded-lg border p-6 text-sm">
          Nenhuma mídia pendente encontrada.
        </p>
      )}
      {selected && (
        <section
          className="border-border bg-card rounded-xl border p-5"
          aria-label="Aprovar catalogação"
        >
          <div className="flex items-center gap-2">
            <FileImage className="text-primary h-5 w-5" />
            <h2 className="font-semibold">Confirmar catalogação</h2>
          </div>
          <p className="text-muted-foreground mt-2 text-sm break-all">
            {selected.name}
          </p>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <select
              value={entityType}
              onChange={(event) =>
                setEntityType(event.target.value as typeof entityType)
              }
              className="border-border bg-background rounded-lg border px-3 py-2"
            >
              <option value="job">Vaga</option>
              <option value="company">Empresa</option>
              <option value="service">Serviço</option>
            </select>
            <input
              value={entityId}
              onChange={(event) => setEntityId(event.target.value)}
              placeholder="UUID da entidade"
              className="border-border bg-background rounded-lg border px-3 py-2"
            />
            <input
              value={purpose}
              onChange={(event) => setPurpose(event.target.value)}
              placeholder="Finalidade"
              className="border-border bg-background rounded-lg border px-3 py-2"
            />
            <input
              required
              value={altText}
              onChange={(event) => setAltText(event.target.value)}
              placeholder="Texto alternativo obrigatório"
              className="border-border bg-background rounded-lg border px-3 py-2"
            />
          </div>
          <button
            type="button"
            onClick={() => void approve()}
            disabled={saving || !entityId.trim() || !altText.trim()}
            className="bg-primary text-primary-foreground mt-4 inline-flex items-center gap-2 rounded-lg px-4 py-2 disabled:opacity-50"
          >
            <Check className="h-4 w-4" />
            {saving ? 'Salvando…' : 'Aprovar catalogação'}
          </button>
        </section>
      )}
    </main>
  );
}
