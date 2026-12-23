import { redirect } from 'next/navigation';
import { Prisma, UserRole } from '@prisma/client';
import { getSession } from './auth';
import { db } from './prisma';

/**
 * Regras de acesso
 * - CLIENT: reserva, cancela as próprias reservas e avalia.
 * - OWNER: tudo do cliente + gerencia os próprios estabelecimentos.
 * - ADMIN: gerencia todos os estabelecimentos e define quem é OWNER.
 */

export interface CurrentUser {
  id: string;
  role: UserRole;
}

export const isManagerRole = (role?: UserRole) =>
  role === 'OWNER' || role === 'ADMIN';

export const getCurrentUser = async (): Promise<CurrentUser | null> => {
  const session = await getSession();
  if (!session?.user?.id) return null;
  return { id: session.user.id, role: session.user.role };
};

/** Filtro de estabelecimentos que o usuário pode gerenciar. */
export const managedEstablishmentsWhere = (
  user: CurrentUser
): Prisma.EstablishmentWhereInput =>
  user.role === 'ADMIN' ? {} : { ownerId: user.id };

export class ForbiddenError extends Error {
  constructor(message = 'Você não tem permissão para fazer isso.') {
    super(message);
  }
}

/** Para server actions: exige dono ou admin. */
export const requireManager = async () => {
  const user = await getCurrentUser();
  if (!user || !isManagerRole(user.role)) throw new ForbiddenError();
  return user;
};

/** Para server actions: exige o admin. */
export const requireAdmin = async () => {
  const user = await getCurrentUser();
  if (!user || user.role !== 'ADMIN') throw new ForbiddenError();
  return user;
};

/** Garante que o usuário gerencia este estabelecimento e devolve ele. */
export const requireManagedEstablishment = async (establishmentId: string) => {
  const user = await requireManager();
  const establishment = await db.establishment.findFirst({
    where: { id: establishmentId, ...managedEstablishmentsWhere(user) }
  });
  if (!establishment) throw new ForbiddenError('Estabelecimento não encontrado.');
  return { user, establishment };
};

/** Garante que o usuário gerencia o estabelecimento deste profissional. */
export const requireManagedEmployee = async (employeeId: string) => {
  const user = await requireManager();
  const employee = await db.employee.findFirst({
    where: {
      id: employeeId,
      establishment: managedEstablishmentsWhere(user)
    }
  });
  if (!employee) throw new ForbiddenError('Profissional não encontrado.');
  return { user, employee };
};

/**
 * Para páginas do painel: manda visitantes e clientes para a home.
 * Cada página chama isto (não basta o layout: layout e página do App
 * Router renderizam em paralelo).
 */
export const requireManagerPage = async () => {
  const user = await getCurrentUser();
  if (!user || !isManagerRole(user.role)) redirect('/');
  return user;
};

export const requireAdminPage = async () => {
  const user = await getCurrentUser();
  if (!user || user.role !== 'ADMIN') redirect('/dashboard/reports');
  return user;
};
