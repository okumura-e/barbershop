'use server';

import { getSession } from '@/app/_lib/auth';
import { db } from '@/app/_lib/prisma';
import { revalidatePath } from 'next/cache';

export type DeleteAccountResult = { ok: true } | { ok: false; error: string };

/** Nome que fica no histórico da barbearia no lugar do cliente excluído. */
const REMOVED_CLIENT_NAME = 'Cliente removido';

/**
 * Exclui a conta do usuário logado (direito de eliminação, LGPD art. 18):
 * - reservas futuras são canceladas, liberando os horários;
 * - o histórico de reservas fica anônimo ("Cliente removido", sem
 *   vínculo com a pessoa), para os relatórios da barbearia continuarem batendo;
 * - avaliações, sessões, vínculo com o Google e o próprio usuário são
 *   apagados.
 * Dono de estabelecimento e admin não se excluem por aqui.
 */
export const deleteMyAccount = async (confirmation: string): Promise<DeleteAccountResult> => {
  const session = await getSession();
  const userId = session?.user?.id;
  if (!userId) return { ok: false, error: 'Entre na sua conta.' };

  if (confirmation.trim().toUpperCase() !== 'EXCLUIR') {
    return { ok: false, error: 'Digite EXCLUIR para confirmar.' };
  }

  const user = await db.user.findUnique({
    where: { id: userId },
    select: { role: true, _count: { select: { establishments: true } } }
  });
  if (!user) return { ok: false, error: 'Conta não encontrada.' };
  if (user.role === 'ADMIN') {
    return { ok: false, error: 'A conta de administrador não pode ser excluída por aqui.' };
  }
  if (user._count.establishments > 0) {
    return {
      ok: false,
      error:
        'Você é dono de estabelecimentos. Peça ao administrador para transferi-los ou exclua-os antes de excluir a conta.'
    };
  }

  const now = new Date();
  await db.$transaction([
    // Libera os horários futuros
    db.booking.updateMany({
      where: { userId, status: 'CONFIRMED', date: { gt: now } },
      data: { status: 'CANCELED_BY_CLIENT', statusChangedAt: now, slotActive: null }
    }),
    // Histórico anônimo
    db.booking.updateMany({
      where: { userId },
      data: { userId: null, guestName: REMOVED_CLIENT_NAME }
    }),
    db.review.deleteMany({ where: { userId } }),
    db.rateLimit.deleteMany({ where: { key: { endsWith: `:${userId}` } } }),
    // Account (vínculo com o Google) e Session caem em cascata
    db.user.delete({ where: { id: userId } })
  ]);

  revalidatePath('/', 'layout');
  return { ok: true };
};
