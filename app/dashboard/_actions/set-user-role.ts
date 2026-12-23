'use server';

import { ForbiddenError, requireAdmin } from '@/app/_lib/permissions';
import { db } from '@/app/_lib/prisma';
import { revalidatePath } from 'next/cache';

export type SetUserRoleResult = { ok: true } | { ok: false; error: string };

/**
 * Só o admin muda papéis, e só entre CLIENT e OWNER: ninguém vira ADMIN
 * por aqui (o admin é definido por ADMIN_EMAIL) e o admin não se rebaixa.
 */
export const setUserRole = async (
  userId: string,
  role: 'CLIENT' | 'OWNER'
): Promise<SetUserRoleResult> => {
  try {
    const admin = await requireAdmin();

    if (role !== 'CLIENT' && role !== 'OWNER') {
      return { ok: false, error: 'Papel inválido.' };
    }

    const target = await db.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        role: true,
        _count: { select: { establishments: true } }
      }
    });
    if (!target) return { ok: false, error: 'Usuário não encontrado.' };
    if (target.id === admin.id || target.role === 'ADMIN') {
      return { ok: false, error: 'O papel do administrador não pode ser alterado.' };
    }
    if (role === 'CLIENT' && target._count.establishments > 0) {
      return {
        ok: false,
        error: `Este usuário é dono de ${target._count.establishments} estabelecimento(s). Transfira para outro dono antes de rebaixá-lo.`
      };
    }

    await db.user.update({ where: { id: userId }, data: { role } });
    revalidatePath('/dashboard/users');
    return { ok: true };
  } catch (error) {
    if (error instanceof ForbiddenError) return { ok: false, error: error.message };
    throw error;
  }
};
