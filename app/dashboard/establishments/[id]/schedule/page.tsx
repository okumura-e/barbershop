import { Button } from '@/app/_components/ui/button';
import {
  managedEstablishmentsWhere,
  requireManagerPage
} from '@/app/_lib/permissions';
import { db } from '@/app/_lib/prisma';
import { toDateKey } from '@/app/_lib/schedule';
import DaysOffForm from '@/app/dashboard/_components/days-off-form';
import {
  saveEstablishmentHours,
  saveEstablishmentSchedule
} from '@/app/dashboard/establishments/_actions/establishment-schedule';
import BusinessHoursForm from './business-hours-form';
import { ChevronLeftIcon } from 'lucide-react';
import Link from 'next/link';
import { notFound } from 'next/navigation';

interface EstablishmentSchedulePageProps {
  params: Promise<{ id: string }>;
}

/** Dias em que a barbearia inteira não abre. */
const EstablishmentSchedulePage = async (props: EstablishmentSchedulePageProps) => {
  const { id } = await props.params;
  const user = await requireManagerPage();

  const establishment = await db.establishment.findFirst({
    where: { id, ...managedEstablishmentsWhere(user) },
    select: {
      id: true,
      name: true,
      closedWeekdays: true,
      openingMinutes: true,
      closingMinutes: true,
      closures: {
        where: { date: { gte: toDateKey(new Date()) } },
        orderBy: { date: 'asc' },
        select: { date: true }
      }
    }
  });

  if (!establishment) notFound();

  return (
    <div className="flex flex-col gap-6 px-5 py-6">
      <Button variant="ghost" className="w-fit px-0" asChild>
        <Link href={`/dashboard/establishments/${establishment.id}/edit`}>
          <ChevronLeftIcon size={18} className="mr-1" />
          Voltar para {establishment.name}
        </Link>
      </Button>

      <div>
        <h1 className="text-xl font-bold">Funcionamento</h1>
        <p className="text-sm text-gray-400">
          Horário de atendimento e dias em que a barbearia fecha. Fora disso
          ninguém consegue reservar, com nenhum profissional.
        </p>
      </div>

      <BusinessHoursForm
        initialHours={{
          openingMinutes: establishment.openingMinutes,
          closingMinutes: establishment.closingMinutes
        }}
        onSave={saveEstablishmentHours.bind(null, establishment.id)}
      />

      <hr className="border-secondary" />

      <DaysOffForm
        initialWeekdays={establishment.closedWeekdays}
        initialDates={establishment.closures.map(closure => closure.date)}
        onSave={saveEstablishmentSchedule.bind(null, establishment.id)}
        texts={{
          weekdaysTitle: 'Dias da semana em que fecha',
          weekdaysHint: 'Repete toda semana. Ex.: fechado aos domingos.',
          datesTitle: 'Fechamentos em dias específicos',
          datesHint: 'Toque nos dias para marcar ou desmarcar (feriados, reformas, eventos...).',
          offLabel: 'Fechado',
          onLabel: 'Abre',
          saved: 'Os clientes já veem os novos dias de funcionamento.'
        }}
      />
    </div>
  );
};

export default EstablishmentSchedulePage;
