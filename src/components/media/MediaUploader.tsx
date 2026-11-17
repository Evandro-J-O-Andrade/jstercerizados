import { useState, useCallback, useEffect, useRef } from 'react';
import { AlertCircle, Loader2, FileText } from 'lucide-react';
import { X } from 'lucide-react';
import { cn } from '@/utils';
import { DropZone } from './DropZone';
import { Preview } from './Preview';
import { GalleryGrid } from './GalleryGrid';
import { useMediaUpload } from '@/hooks/useMediaUpload';
import type {
  MediaAsset,
  MediaUploaderProps,
  PendingMediaAsset,
} from './MediaUploader.types';

const EMPTY_ASSETS: MediaAsset[] = [];

export function MediaUploader(props: MediaUploaderProps) {
  const {
    entityType,
    entityId,
    purpose,
    onUploaded,
    onUploadComplete,
    onError,
    onDelete,
    disabled = false,
    maxFiles,
    accept,
    maxSizeMB = 10,
    showPreview = true,
    className,
    existingAssets = EMPTY_ASSETS,
  } = props;
  // Para logo/hero: maxFiles padrão é 1. Para gallery: 10.
  const defaultMaxFiles = purpose === 'gallery' ? 10 : 1;
  const effectiveMaxFiles = maxFiles ?? defaultMaxFiles;

  const [pendingAssets, setPendingAssets] = useState<PendingMediaAsset[]>([]);
  const [assets, setAssets] = useState<MediaAsset[]>(existingAssets);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [replacingAssetId, setReplacingAssetId] = useState<string | null>(null);
  const previewUrlsRef = useRef<Set<string>>(new Set());

  const {
    uploading,
    progress,
    errors,
    uploadFile,
    deleteAsset: deleteAssetHook,
    setPrimaryAsset,
    reorderAssets,
  } = useMediaUpload({
    entityType,
    entityId: entityId ?? '',
    purpose,
    maxSizeMB,
    tenantId: props.tenantId,
    altText: props.altText,
    title: props.title,
    description: props.description,
    onUploadComplete: (asset) => {
      if (entityId) {
        setAssets((prev) =>
          purpose === 'gallery'
            ? [...prev, asset]
            : [{ ...asset, is_primary: true }],
        );
        onUploaded?.([asset]);
        onUploadComplete?.(asset);
      }
    },
    onError: (err) => {
      onError?.(err);
    },
    onDelete: (assetId) => {
      onDelete?.(assetId);
    },
  });

  // Sync existingAssets prop (quando o pai recarrega do servidor)
  useEffect(() => {
    setAssets(existingAssets);
  }, [existingAssets]);

  // Limpar preview URLs ao desmontar
  useEffect(() => {
    const urls = previewUrlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  const validateFile = useCallback(
    (file: File): string | null => {
      // Qualquer formato é aceito; o único critério é o tamanho.
      const maxSize = maxSizeMB * 1024 * 1024;
      if (file.size > maxSize) {
        return `Arquivo muito grande. Máximo ${maxSizeMB} MB.`;
      }
      return null;
    },
    [maxSizeMB],
  );

  const handleFilesSelected = useCallback(
    (files: File[]) => {
      setValidationError(null);
      const newPending: PendingMediaAsset[] = [];

      for (const file of files) {
        const validationError = validateFile(file);
        if (validationError) {
          setValidationError(validationError);
          continue;
        }

        // Para logo/hero (maxFiles=1): se já existe asset ou pending, substituir
        if (effectiveMaxFiles === 1) {
          const previewUrl = URL.createObjectURL(file);
          previewUrlsRef.current.add(previewUrl);
          newPending.push({ file, purpose, previewUrl });
          // Limpar pendentes anteriores e asset atual (será substituído após upload)
          setPendingAssets((prev) => {
            prev.forEach((p) => {
              previewUrlsRef.current.delete(p.previewUrl);
              URL.revokeObjectURL(p.previewUrl);
            });
            return newPending;
          });
          if (assets.length > 0) {
            setReplacingAssetId(assets[0].id);
          }
          return;
        }

        // Para gallery: adicionar até o limite
        const remainingSlots =
          effectiveMaxFiles - assets.length - pendingAssets.length;
        if (remainingSlots <= 0) {
          setValidationError(
            `Limite de ${effectiveMaxFiles} imagens atingido.`,
          );
          break;
        }

        const previewUrl = URL.createObjectURL(file);
        previewUrlsRef.current.add(previewUrl);
        newPending.push({ file, purpose, previewUrl });
      }

      if (newPending.length > 0) {
        setPendingAssets((prev) => [...prev, ...newPending]);
      }
    },
    [validateFile, effectiveMaxFiles, assets, pendingAssets.length, purpose],
  );

  const handleValidationError = useCallback((error: string | null) => {
    setValidationError(error);
  }, []);

  const removePendingAsset = useCallback(
    (index: number) => {
      setPendingAssets((prev) => {
        const removed = prev[index];
        if (removed) {
          previewUrlsRef.current.delete(removed.previewUrl);
          URL.revokeObjectURL(removed.previewUrl);
        }
        return prev.filter((_, i) => i !== index);
      });
      if (pendingAssets.length === 1) {
        setReplacingAssetId(null);
      }
    },
    [pendingAssets.length],
  );

  const handleUploadAll = useCallback(async () => {
    if (!entityId) {
      // Em cadastro (entityId null), não faz upload - apenas notifica o pai
      onUploaded?.([]);
      return;
    }

    let hadError = false;
    for (const pending of pendingAssets) {
      try {
        await uploadFile(pending.file, props.tenantId);
      } catch {
        hadError = true;
      }
    }
    if (!hadError) {
      setPendingAssets([]);
      setReplacingAssetId(null);
    }
  }, [entityId, pendingAssets, uploadFile, onUploaded, props.tenantId]);

  const handleRemoveAsset = useCallback(
    async (assetId: string) => {
      if (replacingAssetId === assetId) {
        setReplacingAssetId(null);
        setPendingAssets([]);
        return;
      }

      try {
        await deleteAssetHook(assetId, props.tenantId);
        setAssets((prev) => prev.filter((a) => a.id !== assetId));
      } catch (err) {
        onError?.(
          err instanceof Error ? err : new Error('Falha ao remover mídia'),
        );
      }
    },
    [deleteAssetHook, replacingAssetId, props.tenantId, onError],
  );

  const handleSetPrimary = useCallback(
    async (assetId: string) => {
      try {
        await setPrimaryAsset(assetId, props.tenantId);
        setAssets((prev) =>
          prev.map((a) => ({ ...a, is_primary: a.id === assetId })),
        );
      } catch (err) {
        onError?.(
          err instanceof Error
            ? err
            : new Error('Falha ao definir mídia principal'),
        );
      }
    },
    [setPrimaryAsset, props.tenantId, onError],
  );

  const handleReorder = useCallback(
    async (assetId: string, newSortOrder: number) => {
      try {
        await reorderAssets(assetId, newSortOrder, props.tenantId);
        setAssets((prev) =>
          prev.map((a) =>
            a.id === assetId ? { ...a, sort_order: newSortOrder } : a,
          ),
        );
      } catch (err) {
        onError?.(
          err instanceof Error ? err : new Error('Falha ao reordenar mídia'),
        );
      }
    },
    [reorderAssets, props.tenantId, onError],
  );

  const hasPrimary = assets.some((a) => a.is_primary);
  const primaryAsset = assets.find((a) => a.is_primary);

  // Para finalidades não-gallery, mostrar apenas o principal (ou primeiro) como preview principal
  const showMainPreview =
    purpose !== 'gallery' && showPreview && assets.length > 0;
  const showGallery = purpose === 'gallery' && showPreview;

  // Mostrar dropzone se:
  // - Não é gallery E (não tem assets OU não tem principal OU está substituindo)
  // - É gallery E tem espaço
  const showDropZone =
    purpose !== 'gallery'
      ? !assets.length || !hasPrimary || replacingAssetId !== null
      : assets.length < effectiveMaxFiles;

  const dropZoneMaxFiles =
    purpose !== 'gallery'
      ? effectiveMaxFiles - assets.length - pendingAssets.length
      : effectiveMaxFiles - assets.length;

  return (
    <div className={cn('space-y-4', className)}>
      {validationError && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 dark:border-red-800 dark:bg-red-900/20">
          <div className="flex items-start gap-2">
            <AlertCircle className="h-5 w-5 flex-shrink-0 text-red-600 dark:text-red-400" />
            <p className="text-sm text-red-800 dark:text-red-200">
              {validationError}
            </p>
          </div>
        </div>
      )}

      {/* Drop Zone / Upload Area */}
      {showDropZone && (
        <DropZone
          onFilesSelected={handleFilesSelected}
          onError={handleValidationError}
          accept={accept}
          maxFiles={Math.max(1, dropZoneMaxFiles)}
          maxSizeMB={maxSizeMB}
          disabled={disabled || uploading}
          multiple={purpose === 'gallery' || effectiveMaxFiles > 1}
        />
      )}

      {/* Selected Files Queue (before upload) - apenas quando entityId existe */}
      {entityId && pendingAssets.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100">
            Aguardando upload ({pendingAssets.length})
          </h4>
          <div className="space-y-2">
            {pendingAssets.map((pending, index) => (
              <div
                key={`${pending.file.name}-${index}`}
                className="flex items-center gap-3 rounded-lg bg-gray-50 p-3 dark:bg-gray-800"
              >
                <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-lg bg-gray-200 dark:bg-gray-700">
                  {pending.file.type.startsWith('image/') ? (
                    <img
                      src={pending.previewUrl}
                      alt={pending.file.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <FileText
                      className="h-6 w-6 text-gray-500 dark:text-gray-400"
                      aria-hidden
                    />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-gray-900 dark:text-gray-100">
                    {pending.file.name}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {(pending.file.size / 1024 / 1024).toFixed(2)} MB •{' '}
                    {pending.file.type}
                  </p>
                  {errors[pending.file.name] && (
                    <p className="flex items-center gap-1 text-xs text-red-600 dark:text-red-400">
                      <AlertCircle className="h-3 w-3" />
                      {errors[pending.file.name]}
                    </p>
                  )}
                  {progress[pending.file.name] !== undefined && (
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
                      <div
                        className="bg-primary h-full transition-all duration-300"
                        style={{ width: `${progress[pending.file.name]}%` }}
                      />
                    </div>
                  )}
                </div>
                <button
                  onClick={() => removePendingAsset(index)}
                  disabled={uploading}
                  className="p-1.5 text-gray-400 transition-colors hover:text-red-600 disabled:opacity-50"
                  aria-label="Remover arquivo"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
          {!uploading && (
            <button
              onClick={handleUploadAll}
              disabled={pendingAssets.length === 0 || uploading}
              className="bg-primary hover:bg-primary/90 flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2 text-white transition-colors disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Loader2 className="h-4 w-4 animate-spin" />
              Enviar {pendingAssets.length} arquivo(s)
            </button>
          )}
        </div>
      )}

      {/* Preview dos arquivos selecionados durante cadastro (entityId null) */}
      {!entityId && pendingAssets.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100">
            Selecionado para{' '}
            {purpose === 'logo'
              ? 'Logo'
              : purpose === 'hero'
                ? 'Hero'
                : 'Galeria'}
          </h4>
          <div className="space-y-2">
            {pendingAssets.map((pending, index) => (
              <div
                key={`${pending.file.name}-${index}`}
                className="flex items-center gap-3 rounded-lg bg-gray-50 p-3 dark:bg-gray-800"
              >
                <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-lg bg-gray-200 dark:bg-gray-700">
                  {pending.file.type.startsWith('image/') ? (
                    <img
                      src={pending.previewUrl}
                      alt={pending.file.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <FileText
                      className="h-6 w-6 text-gray-500 dark:text-gray-400"
                      aria-hidden
                    />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-gray-900 dark:text-gray-100">
                    {pending.file.name}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {(pending.file.size / 1024 / 1024).toFixed(2)} MB •{' '}
                    {pending.file.type}
                  </p>
                </div>
                <button
                  onClick={() => removePendingAsset(index)}
                  disabled={uploading}
                  className="p-1.5 text-gray-400 transition-colors hover:text-red-600 disabled:opacity-50"
                  aria-label="Remover arquivo"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Preview (logo/hero) - mostra o asset atual ou indica substituição pendente */}
      {showMainPreview && (
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100">
            {replacingAssetId
              ? 'Nova imagem (substituirá a atual)'
              : 'Imagem atual'}
          </h4>
          {replacingAssetId && pendingAssets.length > 0 && (
            <Preview
              asset={
                {
                  ...primaryAsset!,
                  file_url: pendingAssets[0].previewUrl,
                  file_name: pendingAssets[0].file.name,
                } satisfies MediaAsset
              }
              purpose={purpose}
              isPrimary={true}
              onRemove={handleRemoveAsset}
              onSetPrimary={undefined}
              disabled={disabled || uploading}
            />
          )}
          {!replacingAssetId && primaryAsset && (
            <Preview
              asset={primaryAsset}
              purpose={purpose}
              isPrimary={true}
              onRemove={handleRemoveAsset}
              onSetPrimary={undefined}
              disabled={disabled || uploading}
            />
          )}
        </div>
      )}

      {/* Gallery Grid */}
      {showGallery && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100">
              Galeria ({assets.filter((a) => !a.metadata?.archived).length}/
              {effectiveMaxFiles})
            </h4>
            {assets.length < effectiveMaxFiles && !uploading && (
              <DropZone
                onFilesSelected={handleFilesSelected}
                onError={handleValidationError}
                accept={accept}
                maxFiles={effectiveMaxFiles - assets.length}
                maxSizeMB={maxSizeMB}
                disabled={disabled || uploading}
                multiple={true}
                className="w-48"
              />
            )}
          </div>
          <GalleryGrid
            assets={assets.filter((a) => !a.metadata?.archived)}
            primaryAssetId={primaryAsset?.id || null}
            onRemove={handleRemoveAsset}
            onSetPrimary={handleSetPrimary}
            onReorder={handleReorder}
            disabled={disabled || uploading}
          />
        </div>
      )}

      {/* Upload Status */}
      {uploading && (
        <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
          <Loader2 className="text-primary h-4 w-4 animate-spin" />
          Enviando...
        </div>
      )}

      {/* Global Error */}
      {Object.keys(errors).length > 0 && !pendingAssets.length && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 dark:border-red-800 dark:bg-red-900/20">
          <div className="flex items-start gap-2">
            <AlertCircle className="h-5 w-5 flex-shrink-0 text-red-600 dark:text-red-400" />
            <div>
              <p className="text-sm font-medium text-red-800 dark:text-red-200">
                Erros no upload
              </p>
              <ul className="mt-1 space-y-1 text-xs text-red-700 dark:text-red-300">
                {Object.entries(errors).map(([fileName, msg]) => (
                  <li key={fileName} className="flex items-center gap-1">
                    <span className="font-mono">{fileName}:</span>
                    {msg}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
