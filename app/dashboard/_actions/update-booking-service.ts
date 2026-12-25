'use server';

import {
  ForbiddenError,
  managedEstablishmentsWhere,
  requireManager
} from '@/app/_lib/permissions';
import { findOverlappingBooking, isSlotTakenError } from '@/app/_lib/booking-conflicts';
import { db } from '@/app/_lib/prisma';
import { formatDuration, toTimeKey } from '@/app/_lib/schedule';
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
      select: {
        id: true,
        establishmentId: true,
        employeeId: true,
        date: true,
        durationMinutes: true,
        slotActive: true
      }
    });
    if (!booking) return { ok: false, error: 'Agendamento não encontrado.' };
    if (!booking.slotActive) {
      return { ok: false, error: 'Agendamento cancelado não pode ser alterado.' };
    }

    // O serviço precisa ser do mesmo estabelecimento da reserva
    const service = await db.service.findFirst({
      where: { id: serviceId, establishmentID: booking.establishmentId }
    });
    if (!service) {
      return { ok: false, error: 'Serviço inválido para este estabelecimento.' };
    }

    // Serviço mais longo não pode invadir o próximo cliente do profissional
    if (service.durationMinutes > booking.durationMinutes) {
      const conflict = await findOverlappingBooking(
        booking.employeeId,
        booking.date,
        service.durationMinutes,
        booking.id
      );
      if (conflict) {
        return {
          ok: false,
          error: `${service.name} dura ${formatDuration(service.durationMinutes)} e bate com o agendamento das ${toTimeKey(conflict.date)}.`
        };
      }
    }

    try {
      await db.booking.update({
        where: { id: booking.id },
        data: {
          serviceId: service.id,
          price: service.price,
          durationMinutes: service.durationMinutes
        }
      });
    } catch (error) {
      if (isSlotTakenError(error)) {
        return { ok: false, error: 'O novo serviço bate com outro agendamento deste profissional.' };
      }
      throw error;
    }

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
