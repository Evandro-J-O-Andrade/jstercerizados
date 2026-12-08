import { useState } from 'react';
import { getSupabaseClient } from '@/lib/supabase';
import { useToast } from '@/components/feedback/ToastContext';
import { Upload, Image, Trash2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

interface AvatarUploadProps {
  candidateId: string;
  currentUrl: string | null;
  onConfirm: (avatarUrl: string | null) => Promise<void>;
  isLoading?: boolean;
}

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

export function AvatarUpload({
  candidateId: _candidateId,
  currentUrl,
  onConfirm,
  isLoading = false,
}: AvatarUploadProps) {
  const { addToast } = useToast();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    // Qualquer formato é aceito; o único critério é o tamanho.
    if (file.size > MAX_FILE_SIZE) {
      addToast({
        type: 'error',
        message: 'Arquivo muito grande. Máximo 5 MB.',
      });
      return;
    }
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleUpload = async () => {
    if (!selectedFile) return;
    setUploading(true);
    const supabase = getSupabaseClient();
    if (!supabase) {
      addToast({ type: 'error', message: 'Serviço indisponível.' });
      setUploading(false);
      return;
    }

    try {
      const fileExt =
        selectedFile.name.split('.').pop()?.toLowerCase() ?? 'png';
      const safeName = `${crypto.randomUUID()}.${fileExt}`;

      // A RLS do bucket avatars exige que a primeira pasta corresponda ao auth.uid().
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user?.id) {
        throw new Error('Sessão não encontrada. Faça login novamente.');
      }
      const filePath = `${user.id}/avatar/${safeName}`;

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, selectedFile, {
          cacheControl: '3600',
          upsert: true,
          // `type` pode vir vazio; o Storage exige um content-type.
          contentType: selectedFile.type || 'application/octet-stream',
        });

      if (uploadError) throw new Error(uploadError.message);

      const { data: urlData } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);

      await onConfirm(urlData.publicUrl);
      addToast({
        type: 'success',
        message: 'Avatar atualizado com sucesso!',
      });
      setPreviewUrl(null);
      setSelectedFile(null);
    } catch (error) {
      addToast({
        type: 'error',
        message:
          error instanceof Error
            ? error.message
            : 'Erro ao enviar avatar. Tente novamente.',
      });
    } finally {
      setUploading(false);
    }
  };

  const handleRemove = async () => {
    try {
      await onConfirm(null);
      setPreviewUrl(null);
      setSelectedFile(null);
      addToast({ type: 'success', message: 'Avatar removido.' });
    } catch {
      addToast({ type: 'error', message: 'Erro ao remover avatar.' });
    }
  };

  return (
    <Card className="p-6">
      <div className="flex flex-col items-center gap-4">
        <div className="group relative">
          {currentUrl && !previewUrl ? (
            <img
              src={currentUrl}
              alt="Avatar"
              className="border-primary/20 h-24 w-24 rounded-full border-4 object-cover"
            />
          ) : previewUrl ? (
            <img
              src={previewUrl}
              alt="Pré-visualização"
              className="border-primary/20 h-24 w-24 rounded-full border-4 object-cover"
            />
          ) : (
            <div className="bg-muted border-muted flex h-24 w-24 items-center justify-center rounded-full border-4 border-dashed">
              <Image className="text-muted-foreground h-10 w-10" />
            </div>
          )}
          {!isLoading && (
            <button
              type="button"
              onClick={
                selectedFile || previewUrl
                  ? undefined
                  : () => {
                      const input = document.getElementById(
                        'avatar-file-input',
                      ) as HTMLInputElement | null;
                      input?.click();
                    }
              }
              disabled={uploading || isLoading}
              className="bg-primary text-primary-foreground hover:bg-primary/90 absolute right-0 bottom-0 rounded-full p-1.5 transition-colors"
              aria-label="Alterar avatar"
            >
              <Upload className="h-4 w-4" />
            </button>
          )}
          {currentUrl && !isLoading && !previewUrl && (
            <button
              type="button"
              onClick={handleRemove}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90 absolute top-0 right-0 rounded-full p-1.5 transition-colors"
              aria-label="Remover avatar"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          )}
        </div>

        <input
          id="avatar-file-input"
          type="file"
          accept="*/*"
          onChange={handleFileChange}
          className="hidden"
        />

        {!previewUrl && !currentUrl && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              const input = document.getElementById(
                'avatar-file-input',
              ) as HTMLInputElement | null;
              input?.click();
            }}
            disabled={isLoading || uploading}
          >
            <Upload className="mr-2 h-4 w-4" />
            Enviar foto
          </Button>
        )}

        {previewUrl && !isLoading && (
          <div className="flex gap-2">
            <Button
              variant="primary"
              size="sm"
              onClick={handleUpload}
              disabled={uploading}
            >
              {uploading ? (
                <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Image className="mr-2 h-4 w-4" />
              )}
              Salvar avatar
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setPreviewUrl(null);
                setSelectedFile(null);
              }}
            >
              Cancelar
            </Button>
          </div>
        )}
      </div>
    </Card>
  );
}
