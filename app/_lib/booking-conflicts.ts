import 'server-only';

import { db } from '@/app/_lib/prisma';
import { MAX_SERVICE_DURATION, intervalsOverlap } from '@/app/_lib/schedule';
import { Prisma } from '@prisma/client';

/**
 * Primeiro agendamento ativo do profissional que se sobrepõe a
 * [start, start + durationMinutes). `excludeBookingId` ignora a própria
 * reserva (troca de serviço).
 */
export const findOverlappingBooking = async (
  employeeId: string,
  start: Date,
  durationMinutes: number,
  excludeBookingId?: string
) => {
  const startMs = start.getTime();
  const endMs = startMs + durationMinutes * 60_000;
  // Nenhum atendimento dura mais que MAX_SERVICE_DURATION: basta olhar
  // essa janela para trás
  const candidates = await db.booking.findMany({
    where: {
      employeeId,
      slotActive: true,
      id: excludeBookingId ? { not: excludeBookingId } : undefined,
      date: {
        gte: new Date(startMs - MAX_SERVICE_DURATION * 60_000),
        lt: new Date(endMs)
      }
    },
    orderBy: { date: 'asc' },
    select: { id: true, date: true, durationMinutes: true }
  });
  return (
    candidates.find(booking => {
      const bookingStart = booking.date.getTime();
      return intervalsOverlap(
        startMs,
        endMs,
        bookingStart,
        bookingStart + booking.durationMinutes * 60_000
      );
    }) ?? null
  );
};

/**
 * Erro do banco por horário já ocupado: índice único (mesmo início) ou a
 * EXCLUDE constraint `Booking_no_overlap` (intervalos sobrepostos), que
 * pega duas reservas simultâneas que passaram juntas pela checagem acima.
 */
export const isSlotTakenError = (error: unknown) => {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
    return true;
  }
  const message = error instanceof Error ? error.message : '';
  return message.includes('Booking_no_overlap') || message.includes('23P01');
};
