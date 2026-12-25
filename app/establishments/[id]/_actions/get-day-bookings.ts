'use server';

import { db } from '@/app/_lib/prisma';
import type { BusySlot } from '@/app/_lib/schedule';
import { endOfDay, startOfDay } from 'date-fns';

// Horários já ocupados de um profissional no dia (cancelados não ocupam).
// Devolve só início e duração: o cliente não precisa (nem deve) ver quem
// fez as outras reservas.
export const getDayBookings = async (
  employeeId: string,
  date: Date
): Promise<BusySlot[]> => {
  const bookings = await db.booking.findMany({
    where: {
      employeeId,
      slotActive: true,
      date: {
        lte: endOfDay(date),
        gte: startOfDay(date)
      }
    },
    select: { date: true, durationMinutes: true }
  });

  return bookings;
};
