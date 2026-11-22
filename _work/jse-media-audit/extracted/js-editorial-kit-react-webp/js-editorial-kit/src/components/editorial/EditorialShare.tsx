import { useState } from 'react';
import { Instagram, Share2 } from 'lucide-react';

interface Props {
  title: string;
  instagramProfileUrl?: string;
  url?: string;
}
/** A web não oferece publicação direta genérica no feed do Instagram. */
export function EditorialShare({ title, instagramProfileUrl, url }: Props) {
  const [feedback, setFeedback] = useState('');
  const shareUrl = () => url ?? window.location.href;

  async function share() {
    try {
      if (navigator.share) {
        await navigator.share({ title, url: shareUrl() });
        return;
      }
      await navigator.clipboard.writeText(shareUrl());
      setFeedback('Link copiado. Compartilhe no aplicativo desejado.');
    } catch (error) {
      if ((error as DOMException)?.name !== 'AbortError') {
        setFeedback('Não foi possível compartilhar. Copie o endereço da página.');
      }
    }
  }

  async function instagram() {
    try {
      await navigator.clipboard.writeText(shareUrl());
      setFeedback('Link copiado. Cole em seu Story, mensagem ou publicação no Instagram.');
    } catch {
      setFeedback('Abra o Instagram e compartilhe o endereço desta página manualmente.');
    }
    window.open(instagramProfileUrl ?? 'https://www.instagram.com/', '_blank', 'noopener,noreferrer');
  }

  return (
    <div className="js-ed-share" aria-label="Compartilhamento">
      <div className="js-ed-share__buttons">
        <button type="button" onClick={() => void share()}><Share2 size={17} aria-hidden="true" /> Compartilhar</button>
        <button type="button" onClick={() => void instagram()}><Instagram size={17} aria-hidden="true" /> Compartilhar no Instagram</button>
      </div>
      {feedback && <p role="status" className="js-ed-note">{feedback}</p>}
    </div>
  );
}
