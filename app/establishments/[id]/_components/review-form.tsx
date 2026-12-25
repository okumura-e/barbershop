'use client';

import { Button } from '@/app/_components/ui/button';
import { Textarea } from '@/app/_components/ui/textarea';
import { cn } from '@/app/_lib/utils';
import { Loader2, StarIcon } from 'lucide-react';
import { signIn } from 'next-auth/react';
import { useState } from 'react';
import { toast } from 'sonner';
import { deleteReview, saveReview } from '../_actions/reviews';
import LoginNotice from '@/app/_components/legal/login-notice';

const LABELS = ['', 'Ruim', 'Regular', 'Bom', 'Muito bom', 'Excelente'];

interface ReviewFormProps {
  establishmentId: string;
  isAuthenticated: boolean;
  isOwner: boolean;
  /** Já foi atendido nesta barbearia (status "Atendido") */
  canReview: boolean;
  /** Avaliação que o usuário já fez, se houver */
  current?: { rating: number; comment: string | null };
}

const ReviewForm = ({
  establishmentId,
  isAuthenticated,
  isOwner,
  canReview,
  current
}: ReviewFormProps) => {
  const [rating, setRating] = useState(current?.rating ?? 0);
  const [hovered, setHovered] = useState(0);
  const [comment, setComment] = useState(current?.comment ?? '');
  const [editing, setEditing] = useState(!current);
  const [isSaving, setIsSaving] = useState(false);

  if (isOwner) return null;

  if (!isAuthenticated) {
    return (
      <div className="flex flex-col gap-2 rounded-lg border border-secondary p-4">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-gray-400">Entre para avaliar esta barbearia.</p>
          <Button size="sm" variant="secondary" onClick={() => signIn('google')}>
            Entrar
          </Button>
        </div>
        <LoginNotice />
      </div>
    );
  }

  if (!canReview && !current) {
    return (
      <div className="rounded-lg border border-secondary p-4">
        <p className="text-sm text-gray-400">
          Você poderá avaliar esta barbearia depois de ser atendido aqui.
        </p>
      </div>
    );
  }

  if (current && !editing) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-lg border border-primary/40 bg-primary/5 p-4">
        <p className="text-sm">
          Você avaliou com <b>{current.rating}</b>{' '}
          {current.rating === 1 ? 'estrela' : 'estrelas'}.
        </p>
        {canReview && (
          <Button size="sm" variant="secondary" onClick={() => setEditing(true)}>
            Editar avaliação
          </Button>
        )}
      </div>
    );
  }

  const handleSubmit = async () => {
    if (!rating) {
      toast.error('Escolha de 1 a 5 estrelas.');
      return;
    }
    setIsSaving(true);
    try {
      const result = await saveReview({ establishmentId, rating, comment });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(current ? 'Avaliação atualizada!' : 'Obrigado pela avaliação!');
      setEditing(false);
    } catch {
      toast.error('Não foi possível salvar a avaliação.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    setIsSaving(true);
    try {
      const result = await deleteReview(establishmentId);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success('Avaliação removida.');
      setRating(0);
      setComment('');
      setEditing(true);
    } finally {
      setIsSaving(false);
    }
  };

  const shown = hovered || rating;

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-secondary p-4">
      <p className="text-sm font-bold">
        {current ? 'Editar sua avaliação' : 'Avalie esta barbearia'}
      </p>

      <div className="flex items-center gap-3">
        <div
          className="flex gap-1"
          role="radiogroup"
          aria-label="Nota"
          onMouseLeave={() => setHovered(0)}
        >
          {[1, 2, 3, 4, 5].map(star => (
            <button
              key={star}
              type="button"
              role="radio"
              aria-checked={rating === star}
              aria-label={`${star} ${star === 1 ? 'estrela' : 'estrelas'}`}
              onMouseEnter={() => setHovered(star)}
              onClick={() => setRating(star)}
              className="rounded p-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <StarIcon
                size={26}
                className={cn(
                  'transition-colors',
                  star <= shown ? 'fill-primary text-primary' : 'text-gray-600'
                )}
              />
            </button>
          ))}
        </div>
        <span className="text-sm text-gray-400">{LABELS[shown]}</span>
      </div>

      <Textarea
        placeholder="Conte como foi (opcional)"
        maxLength={500}
        value={comment}
        onChange={event => setComment(event.target.value)}
      />

      <div className="flex flex-wrap justify-end gap-2">
        {current && (
          <>
            <Button
              variant="ghost"
              size="sm"
              disabled={isSaving}
              onClick={handleDelete}
            >
              Remover
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={isSaving}
              onClick={() => {
                setRating(current.rating);
                setComment(current.comment ?? '');
                setEditing(false);
              }}
            >
              Cancelar
            </Button>
          </>
        )}
        <Button size="sm" disabled={isSaving || !rating} onClick={handleSubmit}>
          {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {current ? 'Salvar' : 'Publicar avaliação'}
        </Button>
      </div>
    </div>
  );
};

export default ReviewForm;
