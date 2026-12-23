'use server';

import { db } from '@/app/_lib/prisma';
import { endOfDay, startOfDay } from 'date-fns';

// Horários já ocupados de um profissional no dia. Devolve só as datas:
// o cliente não precisa (nem deve) ver quem fez as outras reservas.
export const getDayBookings = async (
  employeeId: string,
  date: Date
): Promise<Date[]> => {
  const bookings = await db.booking.findMany({
    where: {
      employeeId,
      date: {
        lte: endOfDay(date),
        gte: startOfDay(date)
      }
    },
    select: { date: true }
  });

  return bookings.map(booking => booking.date);
};
