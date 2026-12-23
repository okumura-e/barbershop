import {
  Avatar,
  AvatarFallback,
  AvatarImage
} from '@/app/_components/ui/avatar';
import { Card, CardContent } from '@/app/_components/ui/card';
import { requireAdminPage } from '@/app/_lib/permissions';
import { db } from '@/app/_lib/prisma';
import { getInitials } from '@/app/_lib/utils';
import { Prisma } from '@prisma/client';
import { FilterChip, FilterRow } from '../_components/filter-chip';
import RoleSelect from './role-select';

const FILTERS = {
  all: { label: 'Todos', where: {} },
  OWNER: { label: 'Donos', where: { role: 'OWNER' } },
  CLIENT: { label: 'Clientes', where: { role: 'CLIENT' } }
} satisfies Record<string, { label: string; where: Prisma.UserWhereInput }>;

type FilterKey = keyof typeof FILTERS;

interface UsersPageProps {
  searchParams: Promise<{ role?: string; q?: string }>;
}

/** Só o admin: define quem é dono. Todo usuário novo entra como cliente. */
const UsersPage = async (props: UsersPageProps) => {
  await requireAdminPage();
  const searchParams = await props.searchParams;

  const filter: FilterKey =
    searchParams.role && searchParams.role in FILTERS
      ? (searchParams.role as FilterKey)
      : 'all';
  const q = searchParams.q?.trim() ?? '';

  const users = await db.user.findMany({
    where: {
      ...FILTERS[filter].where,
      ...(q && {
        OR: [
          { name: { contains: q, mode: 'insensitive' } },
          { email: { contains: q, mode: 'insensitive' } }
        ]
      })
    },
    // Ordem estável: mudar o papel não muda a posição na lista
    orderBy: [{ name: 'asc' }, { email: 'asc' }],
    take: 200,
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
      role: true,
      _count: { select: { establishments: true, bookings: true } }
    }
  });

  const href = (role: FilterKey) => {
    const query = new URLSearchParams();
    if (role !== 'all') query.set('role', role);
    if (q) query.set('q', q);
    const qs = query.toString();
    return `/dashboard/users${qs ? `?${qs}` : ''}`;
  };

  return (
    <div className="flex flex-col gap-6 px-5 py-6">
      <div>
        <h1 className="text-xl font-bold">Usuários</h1>
        <p className="text-sm text-gray-400">
          Todo usuário novo entra como cliente. Só você pode torná-lo dono.
        </p>
      </div>

      <form className="flex gap-2" action="/dashboard/users">
        {filter !== 'all' && <input type="hidden" name="role" value={filter} />}
        <input
          name="q"
          defaultValue={q}
          placeholder="Buscar por nome ou e-mail"
          className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
        />
      </form>

      <FilterRow>
        {(Object.keys(FILTERS) as FilterKey[]).map(key => (
          <FilterChip key={key} href={href(key)} active={filter === key}>
            {FILTERS[key].label}
          </FilterChip>
        ))}
      </FilterRow>

      {users.length === 0 ? (
        <p className="text-sm text-gray-400">Nenhum usuário encontrado.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {users.map(user => {
            const name = user.name ?? user.email ?? 'Sem nome';
            return (
              <Card key={user.id}>
                <CardContent className="flex items-center gap-3 p-4">
                  <Avatar className="h-10 w-10">
                    {user.image && (
                      <AvatarImage src={user.image} alt={name} referrerPolicy="no-referrer" />
                    )}
                    <AvatarFallback>{getInitials(name)}</AvatarFallback>
                  </Avatar>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <p className="truncate font-bold">{name}</p>
                    {user.email && (
                      <p className="truncate text-xs text-gray-400">{user.email}</p>
                    )}
                    <p className="text-xs text-gray-400">
                      {user._count.bookings} reserva(s)
                      {user._count.establishments > 0 &&
                        ` · dono de ${user._count.establishments} estabelecimento(s)`}
                    </p>
                  </div>
                  <RoleSelect userId={user.id} userName={name} role={user.role} />
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default UsersPage;
