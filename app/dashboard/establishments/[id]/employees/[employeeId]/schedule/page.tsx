import {
  Avatar,
  AvatarFallback,
  AvatarImage
} from '@/app/_components/ui/avatar';
import { Badge } from '@/app/_components/ui/badge';
import { Button } from '@/app/_components/ui/button';
import {
  managedEstablishmentsWhere,
  requireManagerPage
} from '@/app/_lib/permissions';
import { db } from '@/app/_lib/prisma';
import { toDateKey } from '@/app/_lib/schedule';
import { getInitials } from '@/app/_lib/utils';
import { ChevronLeftIcon } from 'lucide-react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import ScheduleForm from './schedule-form';

interface SchedulePageProps {
  params: Promise<{ id: string; employeeId: string }>;
}

const EmployeeSchedulePage = async (props: SchedulePageProps) => {
  const { id, employeeId } = await props.params;
  const user = await requireManagerPage();

  const employee = await db.employee.findFirst({
    where: {
      id: employeeId,
      establishmentID: id,
      establishment: managedEstablishmentsWhere(user)
    },
    include: {
      establishment: { select: { name: true } },
      timeOffs: {
        where: { date: { gte: toDateKey(new Date()) } },
        orderBy: { date: 'asc' },
        select: { date: true }
      }
    }
  });

  if (!employee) notFound();

  return (
    <div className="flex flex-col gap-6 px-5 py-6">
      <Button variant="ghost" className="w-fit px-0" asChild>
        <Link href={`/dashboard/establishments/${id}/edit`}>
          <ChevronLeftIcon size={18} className="mr-1" />
          Voltar para {employee.establishment.name}
        </Link>
      </Button>

      <div className="flex items-center gap-4">
        <Avatar className="h-14 w-14">
          {employee.imageUrl && (
            <AvatarImage src={employee.imageUrl} alt={employee.name} className="object-cover" />
          )}
          <AvatarFallback>{getInitials(employee.name)}</AvatarFallback>
        </Avatar>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold">Agenda de {employee.name}</h1>
            {!employee.active && <Badge variant="secondary">Inativo</Badge>}
          </div>
          <p className="text-sm text-gray-400">
            Nos dias marcados aqui os clientes não conseguem reservar com{' '}
            {employee.name}.
          </p>
        </div>
      </div>

      <ScheduleForm
        employeeId={employee.id}
        employeeName={employee.name}
        initialOffWeekdays={employee.offWeekdays}
        initialTimeOffDates={employee.timeOffs.map(timeOff => timeOff.date)}
      />
    </div>
  );
};

export default EmployeeSchedulePage;
