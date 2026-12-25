'use server';

import { ForbiddenError, requireManagedEstablishment } from '@/app/_lib/permissions';
import { db } from '@/app/_lib/prisma';
import {
  isValidDateKey,
  isValidShopHours,
  timeKeyToMinutes,
  toDateKey,
  toTimeKey,
  weekdayOfKey,
  type ShopHours
} from '@/app/_lib/schedule';
import { revalidatePath } from 'next/cache';

type Result =
  | { ok: true; conflicts: { date: string; clientName: string }[] }
  | { ok: false; error: string };

/**
 * Funcionamento da barbearia: dias da semana em que fecha e fechamentos em
 * dias específicos (substitui os futuros). Nesses dias ninguém reserva,
 * com nenhum profissional. Agendamentos que já existiam não são apagados:
 * voltam como conflitos para o dono avisar ou cancelar.
 */
export const saveEstablishmentSchedule = async (
  establishmentId: string,
  schedule: { weekdays: number[]; dates: string[] }
): Promise<Result> => {
  try {
    await requireManagedEstablishment(establishmentId);

    const closedWeekdays = Array.from(new Set(schedule.weekdays))
      .filter(day => Number.isInteger(day) && day >= 0 && day <= 6)
      .sort();
    if (closedWeekdays.length === 7) {
      return { ok: false, error: 'A barbearia precisa abrir em pelo menos um dia da semana.' };
    }

    const todayKey = toDateKey(new Date());
    const dates = Array.from(new Set(schedule.dates)).filter(
      date => isValidDateKey(date) && date >= todayKey
    );

    await db.$transaction([
      db.establishment.update({ where: { id: establishmentId }, data: { closedWeekdays } }),
      // Fechamentos passados ficam como registro; os futuros são substituídos
      db.establishmentClosure.deleteMany({
        where: { establishmentId, date: { gte: todayKey } }
      }),
      db.establishmentClosure.createMany({
        data: dates.map(date => ({ establishmentId, date })),
        skipDuplicates: true
      })
    ]);

    const futureBookings = await db.booking.findMany({
      where: { establishmentId, status: 'CONFIRMED', date: { gte: new Date() } },
      orderBy: { date: 'asc' },
      select: { date: true, guestName: true, user: { select: { name: true, email: true } } }
    });
    const dateSet = new Set(dates);
    const conflicts = futureBookings
      .filter(booking => {
        const key = toDateKey(booking.date);
        return closedWeekdays.includes(weekdayOfKey(key)) || dateSet.has(key);
      })
      .map(booking => ({
        date: booking.date.toISOString(),
        clientName: booking.user?.name ?? booking.user?.email ?? booking.guestName ?? 'Cliente'
      }));

    revalidatePath(`/establishments/${establishmentId}`);
    revalidatePath(`/dashboard/establishments/${establishmentId}/edit`);
    revalidatePath(`/dashboard/establishments/${establishmentId}/schedule`);
    return { ok: true, conflicts };
  } catch (error) {
    if (error instanceof ForbiddenError) return { ok: false, error: error.message };
    throw error;
  }
};

/**
 * Horário de atendimento (abertura e fechamento, de 15 em 15 min). Vale
 * para novas reservas; as que já existem fora do novo horário não são
 * apagadas: voltam como conflitos para o dono avisar ou cancelar.
 */
export const saveEstablishmentHours = async (
  establishmentId: string,
  hours: ShopHours
): Promise<Result> => {
  try {
    await requireManagedEstablishment(establishmentId);

    const openingMinutes = Number(hours.openingMinutes);
    const closingMinutes = Number(hours.closingMinutes);
    if (!isValidShopHours({ openingMinutes, closingMinutes })) {
      return { ok: false, error: 'O horário de abertura precisa ser antes do fechamento.' };
    }

    await db.establishment.update({
      where: { id: establishmentId },
      data: { openingMinutes, closingMinutes }
    });

    const futureBookings = await db.booking.findMany({
      where: { establishmentId, status: 'CONFIRMED', date: { gte: new Date() } },
      orderBy: { date: 'asc' },
      select: {
        date: true,
        durationMinutes: true,
        guestName: true,
        user: { select: { name: true, email: true } }
      }
    });
    const conflicts = futureBookings
      .filter(booking => {
        const start = timeKeyToMinutes(toTimeKey(booking.date));
        return start < openingMinutes || start + booking.durationMinutes > closingMinutes;
      })
      .map(booking => ({
        date: booking.date.toISOString(),
        clientName: booking.user?.name ?? booking.user?.email ?? booking.guestName ?? 'Cliente'
      }));

    revalidatePath(`/establishments/${establishmentId}`);
    revalidatePath(`/dashboard/establishments/${establishmentId}/schedule`);
    revalidatePath('/dashboard/bookings/new');
    return { ok: true, conflicts };
  } catch (error) {
    if (error instanceof ForbiddenError) return { ok: false, error: error.message };
    throw error;
  }
};
