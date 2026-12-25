'use server';

import { findOverlappingBooking, isSlotTakenError } from '@/app/_lib/booking-conflicts';
import { ForbiddenError, requireManagedEstablishment } from '@/app/_lib/permissions';
import { db } from '@/app/_lib/prisma';
import {
  UNAVAILABLE_MESSAGES,
  formatShopHours,
  getUnavailableReason,
  isOnTimeGrid,
  toDateKey,
  toTimeKey
} from '@/app/_lib/schedule';
import { revalidatePath } from 'next/cache';

export interface CreateOwnerBookingInput {
  establishmentId: string;
  serviceId: string;
  employeeId: string;
  /** ISO do horário escolhido */
  date: string;
  guestName?: string;
  guestPhone?: string;
  /** Cliente já atendido (só para horários que já começaram) */
  completed?: boolean;
}

export type CreateOwnerBookingResult =
  | { ok: true; bookingId: string }
  | { ok: false; error: string };

const DEFAULT_GUEST_NAME = 'Cliente no balcão';

/**
 * O dono registra um agendamento para um cliente sem conta (balcão,
 * telefone, WhatsApp). Segue as mesmas regras da reserva online (grade de
 * horários, barbearia fechada, folga do profissional, horário ocupado),
 * mas aceita horários de hoje que já passaram, para registrar quem foi
 * atendido sem reserva.
 */
export const createOwnerBooking = async (
  input: CreateOwnerBookingInput
): Promise<CreateOwnerBookingResult> => {
  try {
    const { establishment } = await requireManagedEstablishment(input.establishmentId);

    const date = new Date(input.date);
    if (Number.isNaN(date.getTime())) {
      return { ok: false, error: 'Horário inválido.' };
    }
    const now = new Date();
    if (toDateKey(date) < toDateKey(now)) {
      return { ok: false, error: 'Não é possível registrar em dias que já passaram.' };
    }

    const guestName = (input.guestName ?? '').trim().slice(0, 80) || DEFAULT_GUEST_NAME;
    const guestPhone = (input.guestPhone ?? '').trim();
    if (guestPhone && !/^[\d\s()+-]{8,20}$/.test(guestPhone)) {
      return { ok: false, error: 'Telefone inválido.' };
    }

    const [shop, employee, service] = await Promise.all([
      db.establishment.findUnique({
        where: { id: establishment.id },
        select: {
          closedWeekdays: true,
          openingMinutes: true,
          closingMinutes: true,
          closures: { select: { date: true } }
        }
      }),
      db.employee.findFirst({
        where: { id: input.employeeId, establishmentID: establishment.id },
        include: { timeOffs: { select: { date: true } } }
      }),
      db.service.findFirst({
        where: { id: input.serviceId, establishmentID: establishment.id }
      })
    ]);
    if (!shop || !employee || !service) {
      return { ok: false, error: 'Profissional ou serviço inválido para este estabelecimento.' };
    }
    if (!isOnTimeGrid(date, service.durationMinutes, shop)) {
      return {
        ok: false,
        error: `Horário fora do atendimento (${formatShopHours(shop)}): o serviço precisa caber até o fechamento.`
      };
    }

    const unavailable = getUnavailableReason(
      {
        active: employee.active,
        offWeekdays: employee.offWeekdays,
        timeOffDates: employee.timeOffs.map(timeOff => timeOff.date)
      },
      toDateKey(date),
      {
        closedWeekdays: shop.closedWeekdays,
        closedDates: shop.closures.map(closure => closure.date)
      }
    );
    if (unavailable) return { ok: false, error: UNAVAILABLE_MESSAGES[unavailable] };

    const conflictMessage = `${employee.name} já tem um agendamento neste horário.`;
    const conflict = await findOverlappingBooking(employee.id, date, service.durationMinutes);
    if (conflict) {
      return {
        ok: false,
        error: `${employee.name} já tem um agendamento às ${toTimeKey(conflict.date)} que bate com este horário.`
      };
    }

    const completed = Boolean(input.completed) && date.getTime() <= now.getTime();

    try {
      const booking = await db.booking.create({
        data: {
          establishmentId: establishment.id,
          serviceId: service.id,
          employeeId: employee.id,
          date,
          price: service.price,
          durationMinutes: service.durationMinutes,
          guestName,
          guestPhone: guestPhone || null,
          source: 'ESTABLISHMENT',
          status: completed ? 'COMPLETED' : 'CONFIRMED',
          statusChangedAt: completed ? now : null
        },
        select: { id: true }
      });

      revalidatePath('/dashboard/bookings');
      revalidatePath('/dashboard/reports');
      revalidatePath(`/establishments/${establishment.id}`);
      return { ok: true, bookingId: booking.id };
    } catch (error) {
      if (isSlotTakenError(error)) {
        return { ok: false, error: conflictMessage };
      }
      throw error;
    }
  } catch (error) {
    if (error instanceof ForbiddenError) return { ok: false, error: error.message };
    throw error;
  }
};
