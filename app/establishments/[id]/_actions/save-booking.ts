'use server';

import { authOptions } from '@/app/_lib/auth';
import { db } from '@/app/_lib/prisma';
import { Prisma } from '@prisma/client';
import { isPast } from 'date-fns';
import { getServerSession } from 'next-auth';
import { revalidatePath } from 'next/cache';
import {
  UNAVAILABLE_MESSAGES,
  getUnavailableReason,
  toDateKey
} from '@/app/_lib/schedule';

interface SaveBookingParams {
  establishmentId: string;
  serviceId: string;
  employeeId: string;
  date: Date;
}

export type SaveBookingResult = { ok: true } | { ok: false; error: string };

// Retorna o erro em vez de lançar: em produção o Next esconde a mensagem
// de erros lançados por server actions.
export const saveBooking = async (
  params: SaveBookingParams
): Promise<SaveBookingResult> => {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string } | undefined)?.id;

  if (!userId) {
    return { ok: false, error: 'Você precisa estar logado para reservar.' };
  }

  if (isPast(params.date)) {
    return { ok: false, error: 'Não é possível reservar um horário no passado.' };
  }

  const [employee, service] = await Promise.all([
    db.employee.findFirst({
      where: { id: params.employeeId, establishmentID: params.establishmentId },
      include: { timeOffs: { select: { date: true } } }
    }),
    db.service.findFirst({
      where: { id: params.serviceId, establishmentID: params.establishmentId }
    })
  ]);

  if (!employee || !service) {
    return { ok: false, error: 'Profissional ou serviço inválido para este estabelecimento.' };
  }

  // Folga semanal, folga em dia específico ou profissional desativado
  const unavailable = getUnavailableReason(
    {
      active: employee.active,
      offWeekdays: employee.offWeekdays,
      timeOffDates: employee.timeOffs.map(timeOff => timeOff.date)
    },
    toDateKey(params.date)
  );
  if (unavailable) {
    return { ok: false, error: UNAVAILABLE_MESSAGES[unavailable] };
  }

  const conflictMessage =
    'Este horário acabou de ser reservado com este profissional. Escolha outro.';

  const conflict = await db.booking.findFirst({
    where: { employeeId: params.employeeId, date: params.date }
  });

  if (conflict) {
    return { ok: false, error: conflictMessage };
  }

  try {
    await db.booking.create({
      data: {
        serviceId: params.serviceId,
        userId,
        date: params.date,
        establishmentId: params.establishmentId,
        // O valor cobrado fica gravado: mudar o preço do serviço depois
        // não altera o histórico do caixa
        price: service.price,
        status: 'CONFIRMED',
        employeeId: params.employeeId
      }
    });
  } catch (error) {
    // Índice único (employeeId, date): duas reservas simultâneas
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      return { ok: false, error: conflictMessage };
    }
    throw error;
  }

  revalidatePath('/');
  revalidatePath('/bookings');
  revalidatePath('/dashboard/reports');
  revalidatePath('/dashboard/bookings');
  revalidatePath(`/establishments/${params.establishmentId}`);

  return { ok: true };
};
