import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { z } from 'zod';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { Badge } from '@/components/ui/Badge';
import { servicesRepository } from '@/repositories/services.repository';
import {
  serviceAreasRepository,
  ServiceAreasUnavailableError,
} from '@/repositories/service-areas.repository';
import { SERVICOS_PERMISSIONS } from '@/modules/servicos/permissions';
import type { Service } from '@/types/domain/service';
import type {
  ServiceArea,
  ServiceAreaStatus,
} from '@/types/domain/service-area';

const formSchema = z.object({
  serviceId: z.string().uuid('Selecione um serviço válido.'),
  city: z.string().trim().min(2, 'Informe o município.'),
  uf: z
    .string()
    .regex(/^[A-Z]{2}$/, 'Informe a UF com duas letras.')
    .transform((value) => value.toUpperCase()),
});

type FormState = {
  serviceId: string;
  city: string;
  uf: string;
  headline: string;
  description: string;
  highlights: string;
  seoTitle: string;
  seoDescription: string;
};
const EMPTY_FORM: FormState = {
  serviceId: '',
  city: '',
  uf: '',
  headline: '',
  description: '',
  highlights: '',
  seoTitle: '',
  seoDescription: '',
};
const STATUS_LABELS: Record<ServiceAreaStatus, string> = {
  draft: 'Rascunho',
  published: 'Publicado',
  archived: 'Arquivado',
};
const STATUS_CLASS: Record<ServiceAreaStatus, string> = {
  draft: 'bg-amber-100 text-amber-800',
  published: 'bg-emerald-100 text-emerald-800',
  archived: 'bg-muted text-muted-foreground',
};

export default function ServiceAreasPage() {
  const { currentTenantId, hasAnyPermission } = useAuth();
  const canRead = hasAnyPermission([SERVICOS_PERMISSIONS.servicesRead]);
  const canWrite = hasAnyPermission([
    SERVICOS_PERMISSIONS.serviceAreasCreate,
    SERVICOS_PERMISSIONS.serviceAreasUpdate,
  ]);
  const canPublish = hasAnyPermission([
    SERVICOS_PERMISSIONS.serviceAreasPublish,
  ]);
  const canDelete = hasAnyPermission([SERVICOS_PERMISSIONS.serviceAreasDelete]);
  const [services, setServices] = useState<Service[]>([]);
  const [areas, setAreas] = useState<ServiceArea[]>([]);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ServiceAreaStatus>(
    'all',
  );
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = async () => {
    if (!currentTenantId || !canRead) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const [nextServices, nextAreas] = await Promise.all([
        servicesRepository.findServices(currentTenantId),
        serviceAreasRepository.findByTenant(currentTenantId),
      ]);
      setServices(nextServices);
      setAreas(nextAreas);
      setUnavailable(false);
    } catch (cause) {
      if (cause instanceof ServiceAreasUnavailableError) {
        setUnavailable(true);
        setAreas([]);
        setError(null);
      } else {
        setError(
          cause instanceof Error
            ? cause.message
            : 'Não foi possível carregar as áreas de atendimento.',
        );
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [currentTenantId, canRead]);

  const serviceNames = useMemo(
    () => new Map(services.map((service) => [service.id, service.name])),
    [services],
  );
  const filteredAreas = useMemo(
    () =>
      areas.filter((area) => {
        const query = search.trim().toLowerCase();
        const matchesSearch =
          !query ||
          area.city.toLowerCase().includes(query) ||
          (serviceNames.get(area.service_id) ?? '')
            .toLowerCase()
            .includes(query);
        return (
          matchesSearch &&
          (statusFilter === 'all' || area.status === statusFilter)
        );
      }),
    [areas, search, serviceNames, statusFilter],
  );

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
  };

  const save = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!currentTenantId || !canWrite) return;
    const parsed = formSchema.safeParse(form);
    if (!parsed.success) {
      setError(
        parsed.error.issues[0]?.message ?? 'Revise os campos do formulário.',
      );
      return;
    }
    setIsSaving(true);
    setError(null);
    setNotice(null);
    try {
      const payload = {
        service_id: parsed.data.serviceId,
        city: parsed.data.city,
        uf: parsed.data.uf,
        headline: form.headline.trim() || null,
        description: form.description.trim() || null,
        highlights: form.highlights
          .split('\n')
          .map((item) => item.trim())
          .filter(Boolean),
        seo_title: form.seoTitle.trim() || null,
        seo_description: form.seoDescription.trim() || null,
        status: 'draft' as const,
      };
      if (editingId)
        await serviceAreasRepository.update(
          currentTenantId,
          editingId,
          payload,
        );
      else await serviceAreasRepository.create(currentTenantId, payload);
      resetForm();
      setNotice('Área de atendimento salva como rascunho.');
      await load();
    } catch (cause) {
      if (cause instanceof ServiceAreasUnavailableError) setUnavailable(true);
      setError(
        cause instanceof Error
          ? cause.message
          : 'Não foi possível salvar a área.',
      );
    } finally {
      setIsSaving(false);
    }
  };

  const updateStatus = async (area: ServiceArea, status: ServiceAreaStatus) => {
    const requiresPublishPermission =
      status === 'published' || area.status === 'published';
    if (
      !currentTenantId ||
      !canWrite ||
      (requiresPublishPermission && !canPublish)
    )
      return;
    const service = services.find((item) => item.id === area.service_id);
    if (
      status === 'published' &&
      (service?.status !== 'published' || !area.description?.trim())
    ) {
      setError(
        'Publique somente com serviço publicado e descrição regional preenchida.',
      );
      return;
    }
    setError(null);
    try {
      await serviceAreasRepository.updateStatus(
        currentTenantId,
        area.id,
        status,
      );
      setNotice(
        status === 'published'
          ? 'Área publicada com autorização do backend.'
          : 'Área despublicada.',
      );
      await load();
    } catch (cause) {
      if (cause instanceof ServiceAreasUnavailableError) setUnavailable(true);
      setError(
        cause instanceof Error
          ? cause.message
          : 'Não foi possível atualizar a publicação.',
      );
    }
  };

  const edit = (area: ServiceArea) => {
    setEditingId(area.id);
    setForm({
      serviceId: area.service_id,
      city: area.city,
      uf: area.uf,
      headline: area.headline ?? '',
      description: area.description ?? '',
      highlights: area.highlights.join('\n'),
      seoTitle: area.seo_title ?? '',
      seoDescription: area.seo_description ?? '',
    });
    setNotice(null);
  };

  const remove = async (area: ServiceArea) => {
    if (
      !currentTenantId ||
      !canDelete ||
      !window.confirm(`Excluir a área ${area.city}/${area.uf}?`)
    )
      return;
    try {
      await serviceAreasRepository.remove(currentTenantId, area.id);
      setNotice('Área removida.');
      await load();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Não foi possível remover a área.',
      );
    }
  };

  if (!canRead)
    return (
      <Card className="m-6 p-6">
        <p role="alert">
          Você não possui permissão para consultar áreas de atendimento.
        </p>
      </Card>
    );

  return (
    <div className="bg-background min-h-screen p-6">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-foreground text-3xl font-bold">
              Áreas de Atendimento
            </h1>
            <p className="text-muted-foreground mt-1">
              Publique somente cidades em que o serviço da J&S Empregos LTDA é
              realmente oferecido.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void load()}
            disabled={isLoading}
          >
            <RefreshCw className="mr-2 h-4 w-4" />
            Atualizar
          </Button>
        </header>
        {unavailable && (
          <div
            role="status"
            className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-900"
          >
            <AlertCircle className="mr-2 inline h-4 w-4" />A gestão regional
            está indisponível neste ambiente porque `service_areas` ainda não
            foi aplicada. Nenhum dado foi simulado ou salvo localmente.
          </div>
        )}
        {error && (
          <p
            role="alert"
            className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-700"
          >
            {error}
          </p>
        )}
        {notice && (
          <p
            role="status"
            className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-700"
          >
            {notice}
          </p>
        )}
        <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
          <Card className="p-5">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold">
              <Plus className="h-5 w-5" />
              {editingId ? 'Editar área' : 'Nova área'}
            </h2>
            <form className="space-y-4" onSubmit={(event) => void save(event)}>
              <Select
                label="Serviço"
                value={form.serviceId}
                onChange={(event) =>
                  setForm({ ...form, serviceId: event.target.value })
                }
                disabled={!canWrite || unavailable}
              >
                <option value="">Selecione um serviço</option>
                {services.map((service) => (
                  <option key={service.id} value={service.id}>
                    {service.name}
                  </option>
                ))}
              </Select>
              <Input
                label="Município"
                value={form.city}
                onChange={(event) =>
                  setForm({ ...form, city: event.target.value })
                }
                disabled={!canWrite || unavailable}
                placeholder="Ex.: Poá"
              />
              <Input
                label="UF"
                maxLength={2}
                value={form.uf}
                onChange={(event) =>
                  setForm({ ...form, uf: event.target.value.toUpperCase() })
                }
                disabled={!canWrite || unavailable}
                placeholder="SP"
              />
              <Input
                label="Título regional"
                value={form.headline}
                onChange={(event) =>
                  setForm({ ...form, headline: event.target.value })
                }
                disabled={!canWrite || unavailable}
              />
              <Textarea
                label="Descrição regional"
                value={form.description}
                onChange={(event) =>
                  setForm({ ...form, description: event.target.value })
                }
                disabled={!canWrite || unavailable}
                rows={4}
                helperText="Obrigatória para publicar a página regional."
              />
              <Textarea
                label="Diferenciais"
                value={form.highlights}
                onChange={(event) =>
                  setForm({ ...form, highlights: event.target.value })
                }
                disabled={!canWrite || unavailable}
                rows={3}
                helperText="Um diferencial por linha."
              />
              <Input
                label="Título SEO"
                value={form.seoTitle}
                onChange={(event) =>
                  setForm({ ...form, seoTitle: event.target.value })
                }
                disabled={!canWrite || unavailable}
              />
              <Textarea
                label="Descrição SEO"
                value={form.seoDescription}
                onChange={(event) =>
                  setForm({ ...form, seoDescription: event.target.value })
                }
                disabled={!canWrite || unavailable}
                rows={3}
              />
              <p className="text-muted-foreground text-xs">
                Salvar cria um rascunho. A publicação depende da autorização
                efetiva do backend/RLS; a autoria de publicação não é enviada
                pelo navegador.
              </p>
              <div className="flex gap-2">
                <Button
                  type="submit"
                  loading={isSaving}
                  disabled={!canWrite || unavailable}
                >
                  {editingId ? 'Salvar alterações' : 'Salvar rascunho'}
                </Button>
                {editingId && (
                  <Button type="button" variant="outline" onClick={resetForm}>
                    Cancelar
                  </Button>
                )}
              </div>
            </form>
          </Card>
          <Card className="overflow-hidden">
            <div className="flex flex-col gap-3 border-b p-4 md:flex-row">
              <Input
                aria-label="Buscar área"
                placeholder="Buscar município ou serviço..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              <Select
                aria-label="Filtrar status"
                value={statusFilter}
                onChange={(event) =>
                  setStatusFilter(event.target.value as typeof statusFilter)
                }
              >
                <option value="all">Todos os status</option>
                <option value="draft">Rascunhos</option>
                <option value="published">Publicados</option>
                <option value="archived">Arquivados</option>
              </Select>
            </div>
            {isLoading ? (
              <p className="text-muted-foreground p-8 text-center">
                Carregando dados reais...
              </p>
            ) : filteredAreas.length === 0 ? (
              <div className="text-muted-foreground p-12 text-center">
                <MapPin className="mx-auto mb-3 h-10 w-10" />
                <p>Nenhuma área de atendimento encontrada.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="text-muted-foreground border-b text-left text-sm">
                      <th className="p-4">Serviço</th>
                      <th className="p-4">Município/UF</th>
                      <th className="p-4">Status</th>
                      <th className="p-4">Atualizado</th>
                      <th className="p-4">Ações</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAreas.map((area) => (
                      <tr key={area.id} className="border-b">
                        <td className="p-4 font-medium">
                          {serviceNames.get(area.service_id) ??
                            'Serviço não encontrado'}
                        </td>
                        <td className="p-4">
                          {area.city}/{area.uf}
                        </td>
                        <td className="p-4">
                          <Badge className={STATUS_CLASS[area.status]}>
                            {STATUS_LABELS[area.status]}
                          </Badge>
                        </td>
                        <td className="text-muted-foreground p-4 text-sm">
                          {new Date(area.updated_at).toLocaleDateString(
                            'pt-BR',
                          )}
                        </td>
                        <td className="p-4">
                          <div className="flex flex-wrap gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Editar área"
                              onClick={() => edit(area)}
                              disabled={!canWrite || unavailable}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            {area.status === 'published' ? (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => void updateStatus(area, 'draft')}
                                disabled={!canPublish || unavailable}
                              >
                                Despublicar
                              </Button>
                            ) : (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() =>
                                  void updateStatus(area, 'published')
                                }
                                disabled={!canPublish || unavailable}
                              >
                                Publicar
                              </Button>
                            )}
                            {area.status !== 'archived' && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() =>
                                  void updateStatus(area, 'archived')
                                }
                                disabled={!canWrite || unavailable}
                              >
                                Arquivar
                              </Button>
                            )}
                            {canDelete && (
                              <Button
                                variant="ghost"
                                size="icon"
                                title="Excluir área"
                                onClick={() => void remove(area)}
                                disabled={unavailable}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
