'use server';

import { getCurrentUser } from '@/app/_lib/permissions';
import { db } from '@/app/_lib/prisma';
import { revalidatePath } from 'next/cache';

export type ReviewResult = { ok: true } | { ok: false; error: string };

const MAX_COMMENT_LENGTH = 500;

const revalidate = (establishmentId: string) => {
  revalidatePath(`/establishments/${establishmentId}`);
  revalidatePath('/');
  revalidatePath('/establishments');
};

/**
 * Cria ou atualiza a avaliação do usuário. Cada usuário tem no máximo uma
 * por estabelecimento (índice único userId + establishmentId): avaliar de
 * novo substitui a anterior.
 */
export const saveReview = async (params: {
  establishmentId: string;
  rating: number;
  comment?: string;
}): Promise<ReviewResult> => {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: 'Entre na sua conta para avaliar.' };

  const rating = Math.round(Number(params.rating));
  if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
    return { ok: false, error: 'Escolha de 1 a 5 estrelas.' };
  }

  const comment = params.comment?.trim() ?? '';
  if (comment.length > MAX_COMMENT_LENGTH) {
    return {
      ok: false,
      error: `O comentário pode ter até ${MAX_COMMENT_LENGTH} caracteres.`
    };
  }

  const establishment = await db.establishment.findUnique({
    where: { id: params.establishmentId },
    select: { ownerId: true }
  });
  if (!establishment) return { ok: false, error: 'Barbearia não encontrada.' };
  if (establishment.ownerId === user.id) {
    return { ok: false, error: 'Você não pode avaliar a própria barbearia.' };
  }

  await db.review.upsert({
    where: {
      userId_establishmentId: {
        userId: user.id,
        establishmentId: params.establishmentId
      }
    },
    create: {
      userId: user.id,
      establishmentId: params.establishmentId,
      rating,
      comment: comment || null
    },
    update: { rating, comment: comment || null }
  });

  revalidate(params.establishmentId);
  return { ok: true };
};

export const deleteReview = async (
  establishmentId: string
): Promise<ReviewResult> => {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: 'Entre na sua conta.' };

  await db.review.deleteMany({
    where: { userId: user.id, establishmentId }
  });

  revalidate(establishmentId);
  return { ok: true };
};
