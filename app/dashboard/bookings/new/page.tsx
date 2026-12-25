import { Button } from '@/app/_components/ui/button';
import {
  managedEstablishmentsWhere,
  requireManagerPage
} from '@/app/_lib/permissions';
import { db } from '@/app/_lib/prisma';
import { toDateKey } from '@/app/_lib/schedule';
import { ChevronLeftIcon } from 'lucide-react';
import Link from 'next/link';
import NewBookingForm, { OwnerBookingEstablishment } from './new-booking-form';

interface NewOwnerBookingPageProps {
  searchParams: Promise<{ establishment?: string }>;
}

/** O dono registra um agendamento (cliente de balcão, telefone...). */
const NewOwnerBookingPage = async (props: NewOwnerBookingPageProps) => {
  const searchParams = await props.searchParams;
  const user = await requireManagerPage();
  const todayKey = toDateKey(new Date());

  const establishments = await db.establishment.findMany({
    where: managedEstablishmentsWhere(user),
    orderBy: { name: 'asc' },
    include: {
      services: { orderBy: { name: 'asc' } },
      employees: {
        where: { active: true },
        orderBy: { name: 'asc' },
        include: { timeOffs: { where: { date: { gte: todayKey } }, select: { date: true } } }
      },
      closures: { where: { date: { gte: todayKey } }, select: { date: true } }
    }
  });

  // Só o que o formulário precisa, sem Decimal
  const options: OwnerBookingEstablishment[] = establishments.map(establishment => ({
    id: establishment.id,
    name: establishment.name,
    closedWeekdays: establishment.closedWeekdays,
    openingMinutes: establishment.openingMinutes,
    closingMinutes: establishment.closingMinutes,
    closedDates: establishment.closures.map(closure => closure.date),
    services: establishment.services.map(service => ({
      id: service.id,
      name: service.name,
      price: Number(service.price),
      durationMinutes: service.durationMinutes
    })),
    employees: establishment.employees.map(employee => ({
      id: employee.id,
      name: employee.name,
      imageUrl: employee.imageUrl,
      offWeekdays: employee.offWeekdays,
      timeOffDates: employee.timeOffs.map(timeOff => timeOff.date)
    }))
  }));

  return (
    <div className="flex flex-col gap-6 px-5 py-6">
      <Button variant="ghost" className="w-fit px-0" asChild>
        <Link href="/dashboard/bookings">
          <ChevronLeftIcon size={18} className="mr-1" />
          Voltar para a agenda
        </Link>
      </Button>

      <div>
        <h1 className="text-xl font-bold">Novo agendamento</h1>
        <p className="text-sm text-gray-400">
          Para clientes que marcaram por telefone, WhatsApp ou chegaram na hora.
        </p>
      </div>

      {options.length === 0 ? (
        <p className="text-sm text-gray-400">
          Cadastre um estabelecimento para registrar agendamentos.
        </p>
      ) : (
        <NewBookingForm
          establishments={options}
          initialEstablishmentId={
            options.find(option => option.id === searchParams.establishment)?.id ??
            options[0].id
          }
        />
      )}
    </div>
  );
};

export default NewOwnerBookingPage;
