import { Button } from '@/app/_components/ui/button';
import {
  managedEstablishmentsWhere,
  requireManagerPage
} from '@/app/_lib/permissions';
import { db } from '@/app/_lib/prisma';
import { PlusIcon } from 'lucide-react';
import Link from 'next/link';
import EstablishmentListItem from './_components/establishment-list-item';

const EstablishmentsDashboardPage = async () => {
  const user = await requireManagerPage();
  const scope = managedEstablishmentsWhere(user);

  const isAdmin = user.role === 'ADMIN';
  const establishments = await db.establishment.findMany({
    where: scope,
    orderBy: { name: 'asc' },
    include: { owner: { select: { id: true, name: true, email: true } } }
  });

  return (
    <>
      <div className="px-5 py-6">
        <div className="mb-6 flex items-center justify-between gap-4">
          <h1 className="text-xl font-bold">
            {isAdmin ? 'Estabelecimentos' : 'Meus estabelecimentos'}
          </h1>
          <Button size="sm" asChild>
            <Link href="/dashboard/establishments/new">
              <PlusIcon size={16} className="mr-1" />
              Novo
            </Link>
          </Button>
        </div>

        {establishments.length === 0 ? (
          <p className="text-sm text-gray-400">
            Você ainda não cadastrou nenhum estabelecimento.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {establishments.map(establishment => (
              <EstablishmentListItem
                key={establishment.id}
                establishment={establishment}
                // O admin vê de quem é cada estabelecimento
                ownerLabel={
                  isAdmin && establishment.owner.id !== user.id
                    ? `Dono: ${establishment.owner.name ?? establishment.owner.email}`
                    : undefined
                }
              />
            ))}
          </div>
        )}
      </div>
    </>
  );
};

export default EstablishmentsDashboardPage;
