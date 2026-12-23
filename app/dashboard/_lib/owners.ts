import 'server-only';
import { db } from '@/app/_lib/prisma';

/** Usuários que podem ser donos de um estabelecimento (para o admin escolher). */
export const getOwnerOptions = () =>
  db.user.findMany({
    where: { role: { in: ['OWNER', 'ADMIN'] } },
    orderBy: [{ role: 'asc' }, { name: 'asc' }],
    select: { id: true, name: true, email: true }
  });
