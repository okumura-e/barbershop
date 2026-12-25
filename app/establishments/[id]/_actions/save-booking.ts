'use server';

import { authOptions } from '@/app/_lib/auth';
import { findOverlappingBooking, isSlotTakenError } from '@/app/_lib/booking-conflicts';
import { RATE_LIMIT_MESSAGE, consumeRateLimit } from '@/app/_lib/rate-limit';
import { db } from '@/app/_lib/prisma';
import { isPast } from 'date-fns';
import { getServerSession } from 'next-auth';
import { revalidatePath } from 'next/cache';
import {
  MAX_BOOKING_DAYS_AHEAD,
  UNAVAILABLE_MESSAGES,
  formatShopHours,
  lastBookableDateKey,
  toTimeKey,
  getUnavailableReason,
  isOnTimeGrid,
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
export const saveBooking = async (params: SaveBookingParams): Promise<SaveBookingResult> => {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string } | undefined)?.id;

  if (!userId) {
    return { ok: false, error: 'Você precisa estar logado para reservar.' };
  }

  // Robôs e cliques repetidos: no máximo algumas tentativas por minuto
  if (!(await consumeRateLimit('booking', userId))) {
    return { ok: false, error: RATE_LIMIT_MESSAGE };
  }

  if (isPast(params.date)) {
    return {
      ok: false,
      error: 'Não é possível reservar um horário no passado.'
    };
  }

  if (toDateKey(params.date) > lastBookableDateKey()) {
    return {
      ok: false,
      error: `Dá para reservar com até ${MAX_BOOKING_DAYS_AHEAD} dias de antecedência.`
    };
  }

  const [establishment, employee, service] = await Promise.all([
    db.establishment.findUnique({
      where: { id: params.establishmentId },
      select: {
        closedWeekdays: true,
        openingMinutes: true,
        closingMinutes: true,
        closures: { select: { date: true } }
      }
    }),
    db.employee.findFirst({
      where: { id: params.employeeId, establishmentID: params.establishmentId },
      include: { timeOffs: { select: { date: true } } }
    }),
    db.service.findFirst({
      where: { id: params.serviceId, establishmentID: params.establishmentId }
    })
  ]);

  if (!establishment || !employee || !service) {
    return {
      ok: false,
      error: 'Profissional ou serviço inválido para este estabelecimento.'
    };
  }

  // Precisa começar na grade e terminar até o fechamento da barbearia
  if (!isOnTimeGrid(params.date, service.durationMinutes, establishment)) {
    return {
      ok: false,
      error: `Horário fora do atendimento da barbearia (${formatShopHours(establishment)}).`
    };
  }

  // Barbearia fechada, folga do profissional ou profissional desativado
  const unavailable = getUnavailableReason(
    {
      active: employee.active,
      offWeekdays: employee.offWeekdays,
      timeOffDates: employee.timeOffs.map(timeOff => timeOff.date)
    },
    toDateKey(params.date),
    {
      closedWeekdays: establishment.closedWeekdays,
      closedDates: establishment.closures.map(closure => closure.date)
    }
  );
  if (unavailable) {
    return { ok: false, error: UNAVAILABLE_MESSAGES[unavailable] };
  }

  const conflictMessage =
    'Este horário acabou de ser ocupado com este profissional. Escolha outro.';

  // Qualquer atendimento que se sobreponha ao intervalo do serviço
  const conflict = await findOverlappingBooking(
    params.employeeId,
    params.date,
    service.durationMinutes
  );

  if (conflict) {
    return { ok: false, error: conflictMessage };
  }

  // 1 reserva por dia por cliente (em qualquer barbearia). A trava por
  // usuário (advisory lock) faz a checagem e a criação acontecerem em fila:
  // dois cliques ao mesmo tempo não passam juntos pela checagem.
  const dayKey = toDateKey(params.date);
  try {
    const sameDay = await db.$transaction(async tx => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`booking-day:${userId}`}))`;

      const nearby = await tx.booking.findMany({
        where: {
          userId,
          slotActive: true,
          date: {
            gte: new Date(params.date.getTime() - 36 * 60 * 60 * 1000),
            lte: new Date(params.date.getTime() + 36 * 60 * 60 * 1000)
          }
        },
        select: { date: true, establishment: { select: { name: true } } }
      });
      const existing = nearby.find(booking => toDateKey(booking.date) === dayKey);
      if (existing) return existing;

      await tx.booking.create({
        data: {
          serviceId: params.serviceId,
          userId,
          date: params.date,
          establishmentId: params.establishmentId,
          // O valor cobrado fica gravado: mudar o preço do serviço depois
          // não altera o histórico do caixa
          price: service.price,
          durationMinutes: service.durationMinutes,
          employeeId: params.employeeId
        }
      });
      return null;
    });

    if (sameDay) {
      return {
        ok: false,
        error: `Você já tem uma reserva neste dia (às ${toTimeKey(sameDay.date)} em ${sameDay.establishment.name}). Cada cliente pode fazer 1 reserva por dia.`
      };
    }
  } catch (error) {
    // Duas reservas simultâneas: o banco recusa a segunda
    if (isSlotTakenError(error)) {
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
