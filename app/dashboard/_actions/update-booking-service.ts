'use server';

import {
  ForbiddenError,
  managedEstablishmentsWhere,
  requireManager
} from '@/app/_lib/permissions';
import { db } from '@/app/_lib/prisma';
import { revalidatePath } from 'next/cache';

export type UpdateBookingServiceResult =
  | { ok: true; price: number }
  | { ok: false; error: string };

/**
 * O dono troca o serviço feito (ex.: o cliente reservou corte e na hora
 * fez corte + barba). O valor cobrado da reserva passa a ser o preço do
 * novo serviço, para o caixa do dia bater.
 */
export const updateBookingService = async (
  bookingId: string,
  serviceId: string
): Promise<UpdateBookingServiceResult> => {
  try {
    const user = await requireManager();

    const booking = await db.booking.findFirst({
      where: {
        id: bookingId,
        establishment: managedEstablishmentsWhere(user)
      },
      select: { id: true, establishmentId: true }
    });
    if (!booking) return { ok: false, error: 'Agendamento não encontrado.' };

    // O serviço precisa ser do mesmo estabelecimento da reserva
    const service = await db.service.findFirst({
      where: { id: serviceId, establishmentID: booking.establishmentId }
    });
    if (!service) {
      return { ok: false, error: 'Serviço inválido para este estabelecimento.' };
    }

    await db.booking.update({
      where: { id: booking.id },
      data: { serviceId: service.id, price: service.price }
    });

    revalidatePath('/dashboard/bookings');
    revalidatePath('/dashboard/reports');
    revalidatePath('/bookings');
    revalidatePath('/');

    return { ok: true, price: Number(service.price) };
  } catch (error) {
    if (error instanceof ForbiddenError) return { ok: false, error: error.message };
    throw error;
  }
};
