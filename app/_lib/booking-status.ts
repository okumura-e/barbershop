// Status do agendamento: textos e regras compartilhados entre navegador e
// servidor (sem Prisma Client, só os tipos).
import type { BookingStatus } from '@prisma/client';

export const BOOKING_STATUS_LABELS: Record<BookingStatus, string> = {
  CONFIRMED: 'Confirmado',
  COMPLETED: 'Atendido',
  NO_SHOW: 'Não compareceu',
  CANCELED_BY_CLIENT: 'Cancelado pelo cliente',
  CANCELED_BY_ESTABLISHMENT: 'Cancelado pela barbearia'
};

/** Classes do selo de cada status */
export const BOOKING_STATUS_STYLES: Record<BookingStatus, string> = {
  CONFIRMED: 'bg-primary/15 text-primary',
  COMPLETED: 'bg-emerald-500/15 text-emerald-400',
  NO_SHOW: 'bg-amber-500/15 text-amber-400',
  CANCELED_BY_CLIENT: 'bg-destructive/15 text-red-400',
  CANCELED_BY_ESTABLISHMENT: 'bg-destructive/15 text-red-400'
};

export const CANCELED_STATUSES = [
  'CANCELED_BY_CLIENT',
  'CANCELED_BY_ESTABLISHMENT'
] as const satisfies readonly BookingStatus[];

export const isCanceledStatus = (status: BookingStatus) =>
  (CANCELED_STATUSES as readonly BookingStatus[]).includes(status);

/**
 * Para onde o dono pode mudar o status. Atendido e não compareceu só
 * depois que o horário começou; cancelar só antes. Atendido e não
 * compareceu podem voltar a confirmado (para corrigir um engano);
 * cancelado é definitivo, porque o horário pode já ter sido ocupado.
 */
export const allowedOwnerTransitions = (
  status: BookingStatus,
  date: Date,
  now = new Date()
): BookingStatus[] => {
  const started = date.getTime() <= now.getTime();
  switch (status) {
    case 'CONFIRMED':
      return started
        ? ['COMPLETED', 'NO_SHOW']
        : ['CANCELED_BY_ESTABLISHMENT'];
    case 'COMPLETED':
    case 'NO_SHOW':
      return ['CONFIRMED'];
    default:
      return [];
  }
};

/** Como o cliente vê o status da própria reserva. */
export const clientStatusView = (
  status: BookingStatus,
  date: Date,
  now = new Date()
): { label: string; className: string; upcoming: boolean } => {
  if (status === 'CONFIRMED' && date.getTime() > now.getTime()) {
    return { label: 'Confirmado', className: BOOKING_STATUS_STYLES.CONFIRMED, upcoming: true };
  }
  switch (status) {
    case 'NO_SHOW':
      return { label: 'Não compareceu', className: BOOKING_STATUS_STYLES.NO_SHOW, upcoming: false };
    case 'CANCELED_BY_CLIENT':
      return { label: 'Cancelado', className: BOOKING_STATUS_STYLES.CANCELED_BY_CLIENT, upcoming: false };
    case 'CANCELED_BY_ESTABLISHMENT':
      return {
        label: 'Cancelado pela barbearia',
        className: BOOKING_STATUS_STYLES.CANCELED_BY_ESTABLISHMENT,
        upcoming: false
      };
    default:
      return { label: 'Finalizado', className: 'bg-secondary text-gray-300', upcoming: false };
  }
};
