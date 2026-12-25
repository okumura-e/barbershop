'use server';

import {
  ForbiddenError,
  requireManagedEmployee
} from '@/app/_lib/permissions';
import { db } from '@/app/_lib/prisma';
import { isValidDateKey, toDateKey, weekdayOfKey } from '@/app/_lib/schedule';
import { revalidatePath } from 'next/cache';

export type EmployeeActionResult<T = object> =
  | ({ ok: true } & T)
  | { ok: false; error: string };

const revalidateEmployee = (establishmentId: string) => {
  revalidatePath(`/dashboard/establishments/${establishmentId}/edit`);
  revalidatePath(`/establishments/${establishmentId}`);
  revalidatePath('/dashboard/reports');
  revalidatePath('/dashboard/bookings');
};

const handleForbidden = (error: unknown): { ok: false; error: string } => {
  if (error instanceof ForbiddenError) return { ok: false, error: error.message };
  throw error;
};

/**
 * Desativar: o profissional some da reserva e da página da barbearia, mas
 * as reservas (passadas e futuras) e o histórico do painel continuam.
 */
export const setEmployeeActive = async (
  employeeId: string,
  active: boolean
): Promise<EmployeeActionResult> => {
  try {
    const { employee } = await requireManagedEmployee(employeeId);
    await db.employee.update({ where: { id: employeeId }, data: { active } });
    revalidateEmployee(employee.establishmentID);
    return { ok: true };
  } catch (error) {
    return handleForbidden(error);
  }
};

/**
 * Exclusão definitiva: apaga o profissional, as folgas e TODAS as reservas
 * dele (o histórico do painel perde esses dados). Exige digitar o nome.
 */
export const deleteEmployeePermanently = async (
  employeeId: string,
  confirmationName: string
): Promise<EmployeeActionResult<{ deletedBookings: number }>> => {
  try {
    const { employee } = await requireManagedEmployee(employeeId);

    if (confirmationName.trim() !== employee.name.trim()) {
      return { ok: false, error: 'O nome digitado não confere.' };
    }

    const [{ count: deletedBookings }] = await db.$transaction([
      db.booking.deleteMany({ where: { employeeId } }),
      // EmployeeTimeOff sai junto (onDelete: Cascade)
      db.employee.delete({ where: { id: employeeId } })
    ]);

    revalidateEmployee(employee.establishmentID);
    revalidatePath('/bookings');
    revalidatePath('/');
    return { ok: true, deletedBookings };
  } catch (error) {
    return handleForbidden(error);
  }
};

export interface ScheduleConflict {
  date: string;
  clientName: string;
}

/**
 * Salva a agenda: dias da semana sem atendimento e folgas em dias
 * específicos (substitui as folgas futuras). Reservas já feitas nesses
 * dias não são apagadas: são devolvidas como conflitos para o dono avisar
 * os clientes.
 */
export const saveEmployeeSchedule = async (
  employeeId: string,
  schedule: { weekdays: number[]; dates: string[] }
): Promise<EmployeeActionResult<{ conflicts: ScheduleConflict[] }>> => {
  try {
    const { employee } = await requireManagedEmployee(employeeId);

    const offWeekdays = Array.from(new Set(schedule.weekdays))
      .filter(day => Number.isInteger(day) && day >= 0 && day <= 6)
      .sort();
    if (offWeekdays.length === 7) {
      return {
        ok: false,
        error: 'O profissional precisa atender em pelo menos um dia da semana. Para parar de atender, desative-o.'
      };
    }

    const todayKey = toDateKey(new Date());
    const dates = Array.from(new Set(schedule.dates)).filter(
      date => isValidDateKey(date) && date >= todayKey
    );

    await db.$transaction([
      db.employee.update({ where: { id: employeeId }, data: { offWeekdays } }),
      // Folgas passadas ficam como registro; as futuras são substituídas
      db.employeeTimeOff.deleteMany({
        where: { employeeId, date: { gte: todayKey } }
      }),
      db.employeeTimeOff.createMany({
        data: dates.map(date => ({ employeeId, date })),
        skipDuplicates: true
      })
    ]);

    // Reservas futuras que caem em dias sem atendimento
    const futureBookings = await db.booking.findMany({
      where: { employeeId, status: 'CONFIRMED', date: { gte: new Date() } },
      orderBy: { date: 'asc' },
      select: { date: true, guestName: true, user: { select: { name: true, email: true } } }
    });
    const dateSet = new Set(dates);
    const conflicts = futureBookings
      .filter(booking => {
        const key = toDateKey(booking.date);
        return offWeekdays.includes(weekdayOfKey(key)) || dateSet.has(key);
      })
      .map(booking => ({
        date: booking.date.toISOString(),
        clientName: booking.user?.name ?? booking.user?.email ?? booking.guestName ?? 'Cliente'
      }));

    revalidateEmployee(employee.establishmentID);
    return { ok: true, conflicts };
  } catch (error) {
    return handleForbidden(error);
  }
};
