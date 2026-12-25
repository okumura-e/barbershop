'use server';

import {
  allowedOwnerTransitions,
  isCanceledStatus
} from '@/app/_lib/booking-status';
import {
  ForbiddenError,
  managedEstablishmentsWhere,
  requireManager
} from '@/app/_lib/permissions';
import { db } from '@/app/_lib/prisma';
import { BookingStatus } from '@prisma/client';
import { revalidatePath } from 'next/cache';

export type UpdateBookingStatusResult =
  | { ok: true }
  | { ok: false; error: string };

/**
 * O dono marca o agendamento como atendido, não compareceu, cancelado
 * pela barbearia, ou desfaz (volta a confirmado). As regras de transição
 * estão em allowedOwnerTransitions.
 */
export const updateBookingStatus = async (
  bookingId: string,
  status: BookingStatus
): Promise<UpdateBookingStatusResult> => {
  try {
    const user = await requireManager();

    const booking = await db.booking.findFirst({
      where: { id: bookingId, establishment: managedEstablishmentsWhere(user) },
      select: { id: true, status: true, date: true }
    });
    if (!booking) return { ok: false, error: 'Agendamento não encontrado.' };

    if (!allowedOwnerTransitions(booking.status, booking.date).includes(status)) {
      return { ok: false, error: 'Essa mudança de status não é permitida para este agendamento.' };
    }

    // Só muda se o status ainda for o lido (evita corrida entre dois cliques)
    const { count } = await db.booking.updateMany({
      where: { id: bookingId, status: booking.status },
      data: {
        status,
        statusChangedAt: new Date(),
        // Cancelado libera o horário (ver Booking.slotActive)
        slotActive: isCanceledStatus(status) ? null : true
      }
    });
    if (count === 0) {
      return { ok: false, error: 'O agendamento mudou enquanto isso. Atualize a página.' };
    }

    revalidatePath('/dashboard/bookings');
    revalidatePath('/dashboard/reports');
    revalidatePath('/bookings');
    revalidatePath('/');
    return { ok: true };
  } catch (error) {
    if (error instanceof ForbiddenError) return { ok: false, error: error.message };
    throw error;
  }
};
