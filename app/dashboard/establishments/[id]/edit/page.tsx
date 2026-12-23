import { Button } from '@/app/_components/ui/button';
import {
  managedEstablishmentsWhere,
  requireManagerPage
} from '@/app/_lib/permissions';
import { db } from '@/app/_lib/prisma';
import { ChevronLeftIcon } from 'lucide-react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import EditEstablishmentForm from '../../_components/edit-establishment-form';
import { getOwnerOptions } from '@/app/dashboard/_lib/owners';

interface EditEstablishmentPageProps {
  params: Promise<{
    id: string;
  }>;
}

const EditEstablishmentPage = async (props: EditEstablishmentPageProps) => {
  const params = await props.params;
  const user = await requireManagerPage();
  const scope = managedEstablishmentsWhere(user);

  const establishment = await db.establishment.findFirst({
    where: { id: params.id, ...scope },
    include: {
      // Ativos primeiro; contagem de reservas para os avisos de desativar/excluir
      employees: {
        orderBy: [{ active: 'desc' }, { name: 'asc' }],
        include: {
          _count: { select: { bookings: true } },
          bookings: { where: { date: { gte: new Date() } }, select: { id: true } }
        }
      },
      services: { orderBy: { name: 'asc' } }
    }
  });

  if (!establishment) {
    notFound();
  }

  const employeeMeta = Object.fromEntries(
    establishment.employees.map(employee => [
      employee.id,
      {
        name: employee.name,
        active: employee.active,
        totalBookings: employee._count.bookings,
        futureBookings: employee.bookings.length
      }
    ])
  );
  const owners = user.role === 'ADMIN' ? await getOwnerOptions() : undefined;

  return (
    <>
      <div className="px-5 py-6">
        <Button variant="ghost" className="mb-4 px-0" asChild>
          <Link href="/dashboard/establishments">
            <ChevronLeftIcon size={18} className="mr-1" />
            Voltar
          </Link>
        </Button>

        <h1 className="text-xl font-bold mb-6">Editar estabelecimento</h1>
        <EditEstablishmentForm
          establishmentId={establishment.id}
          employeeMeta={employeeMeta}
          owners={owners}
          defaultValues={{
            ownerId: establishment.ownerId,
            name: establishment.name,
            address: establishment.address,
            imageUrl: establishment.imageUrl,
            employees: establishment.employees.map(employee => ({
              id: employee.id,
              name: employee.name,
              imageUrl: employee.imageUrl ?? ''
            })),
            services: establishment.services.map(service => ({
              id: service.id,
              name: service.name,
              description: service.description,
              price: Number(service.price),
              imageUrl: service.imageUrl ?? ''
            }))
          }}
        />
      </div>
    </>
  );
};

export default EditEstablishmentPage;
