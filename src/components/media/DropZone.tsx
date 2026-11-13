import { useCallback, useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import { cn } from '@/utils';

interface DropZoneProps {
  onFilesSelected: (files: File[]) => void;
  onError?: (error: string | null) => void;
  accept?: string;
  maxFiles?: number;
  maxSizeMB?: number;
  disabled?: boolean;
  className?: string;
  multiple?: boolean;
}

export function DropZone({
  onFilesSelected,
  onError,
  // Sem `accept` = aceita qualquer arquivo. A restrição de tipo foi removida por
  // decisão de produto; apenas o tamanho limita o upload.
  accept,
  maxFiles = 1,
  maxSizeMB = 10,
  disabled = false,
  className,
  multiple = false,
}: DropZoneProps) {
  const [isDragActive, setIsDragActive] = useState(false);
  const [dragError, setDragError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const validateFiles = useCallback(
    (files: FileList | File[]): File[] => {
      const fileArray = Array.from(files);
      const validFiles: File[] = [];
      const errors: string[] = [];

      for (const file of fileArray) {
        // Qualquer formato é aceito; o único critério é o tamanho.
        if (file.size > maxSizeMB * 1024 * 1024) {
          errors.push(
            `${file.name}: arquivo muito grande (máx. ${maxSizeMB} MB)`,
          );
          continue;
        }
        validFiles.push(file);
      }

      const errorMessage = errors.length > 0 ? errors.join('; ') : null;
      setDragError(errorMessage);
      onError?.(errorMessage);

      return validFiles.slice(0, maxFiles);
    },
    [maxFiles, maxSizeMB, onError],
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragActive(false);

      if (disabled) return;

      const validFiles = validateFiles(e.dataTransfer.files);
      if (validFiles.length > 0) {
        onFilesSelected(validFiles);
      }
    },
    [disabled, onFilesSelected, validateFiles],
  );

  const handleDragOver = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (!disabled) setIsDragActive(true);
    },
    [disabled],
  );

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
  }, []);

  const handleFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (disabled) return;
      const validFiles = validateFiles(e.target.files!);
      if (validFiles.length > 0) {
        onFilesSelected(validFiles);
      }
      e.target.value = '';
    },
    [disabled, onFilesSelected, validateFiles],
  );

  const handleClick = useCallback(() => {
    if (disabled) return;
    const input = inputRef.current;
    if (input) {
      input.click();
    }
  }, [disabled]);

  return (
    <div
      className={cn(
        'relative cursor-pointer rounded-xl border-2 transition-colors',
        isDragActive
          ? 'border-primary bg-primary/5'
          : 'border-gray-200 hover:border-gray-300 dark:border-gray-700 dark:hover:border-gray-600',
        disabled && 'cursor-not-allowed opacity-50',
        className,
      )}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onClick={handleClick}
      role="button"
      tabIndex={disabled ? -1 : 0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          // Espaço não deve rolar a página ao acionar o seletor.
          e.preventDefault();
          handleClick();
        }
      }}
    >
      {/*
        O input fica fora do fluxo de ponteiro (sr-only) e interrompe a propagação do
        clique. Antes ele cobria o contêiner com opacity-0: o clique chegava ao input,
        borbulhava até o contêiner e chamava input.click() de novo, abrindo o seletor
        duas vezes e disparando "File chooser dialog can only be shown with a user
        activation". Agora existe um único acionador: o contêiner, via gesto real do
        usuário (mouse ou teclado).
      */}
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={handleFileSelect}
        onClick={(e) => e.stopPropagation()}
        className="sr-only"
        disabled={disabled}
        tabIndex={-1}
      />

      <div className="flex flex-col items-center justify-center p-8 text-center">
        <div className="mb-3">
          <Upload className="h-12 w-12 text-gray-400" />
        </div>
        <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
          {multiple
            ? 'Arraste e solte ou clique para selecionar'
            : 'Clique ou arraste uma imagem'}
        </p>
        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
          Até {maxSizeMB} MB
          {multiple ? ` • Até ${maxFiles} arquivos` : ''}
        </p>

        {dragError && (
          <p
            className="mt-2 text-xs text-red-600 dark:text-red-400"
            role="alert"
          >
            {dragError}
          </p>
        )}
      </div>
    </div>
  );
}
