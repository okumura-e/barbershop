'use server';

import { revalidatePath } from 'next/cache';
import { getSession } from '../_lib/auth';
import { db } from '../_lib/prisma';
import { RATE_LIMIT_MESSAGE, consumeRateLimit } from '../_lib/rate-limit';

/**
 * O cliente cancela uma reserva futura dele. A reserva fica no histórico
 * como "Cancelado pelo cliente" e o horário é liberado (slotActive = null).
 */
export const cancelBooking = async (bookingId: string) => {
  const session = await getSession();
  const userId = session?.user?.id;

  if (!userId) {
    throw new Error('Não autenticado.');
  }

  if (!(await consumeRateLimit('cancel', userId))) {
    throw new Error(RATE_LIMIT_MESSAGE);
  }

  const { count } = await db.booking.updateMany({
    where: {
      id: bookingId,
      userId,
      status: 'CONFIRMED',
      date: { gt: new Date() }
    },
    data: {
      status: 'CANCELED_BY_CLIENT',
      statusChangedAt: new Date(),
      slotActive: null
    }
  });

  if (count === 0) {
    throw new Error('Reserva não encontrada ou não pode mais ser cancelada.');
  }

  revalidatePath('/');
  revalidatePath('/bookings');
  revalidatePath('/dashboard/reports');
  revalidatePath('/dashboard/bookings');
};
