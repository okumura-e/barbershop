// Regras de agenda compartilhadas entre navegador e servidor.
// Os dias são sempre calculados no fuso da barbearia, para o resultado
// não mudar se o servidor rodar em UTC (ex.: Vercel).

export const TIME_ZONE = 'America/Sao_Paulo';

export const WEEKDAYS = [
  { value: 0, short: 'Dom', label: 'Domingo' },
  { value: 1, short: 'Seg', label: 'Segunda' },
  { value: 2, short: 'Ter', label: 'Terça' },
  { value: 3, short: 'Qua', label: 'Quarta' },
  { value: 4, short: 'Qui', label: 'Quinta' },
  { value: 5, short: 'Sex', label: 'Sexta' },
  { value: 6, short: 'Sáb', label: 'Sábado' }
] as const;

const dateKeyFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit'
});

/** Dia (yyyy-MM-dd) de um instante, no fuso da barbearia. */
export const toDateKey = (date: Date) => dateKeyFormatter.format(date);

/** Dia da semana (0 = domingo) de uma chave yyyy-MM-dd. */
export const weekdayOfKey = (key: string) =>
  new Date(`${key}T12:00:00Z`).getUTCDay();

/** Chave yyyy-MM-dd de uma data do calendário (meia-noite local). */
export const calendarDateToKey = (date: Date) =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0')
  ].join('-');

/** Data do calendário (meia-noite local) a partir da chave yyyy-MM-dd. */
export const keyToCalendarDate = (key: string) => {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day);
};

export const isValidDateKey = (key: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(key) &&
  calendarDateToKey(keyToCalendarDate(key)) === key;

export interface EmployeeAvailability {
  active: boolean;
  offWeekdays: number[];
  /** Folgas em dias específicos (yyyy-MM-dd) */
  timeOffDates: string[];
}

export type UnavailableReason = 'inactive' | 'weekday' | 'time-off' | null;

/** Por que o profissional não atende neste dia (ou null se atende). */
export const getUnavailableReason = (
  employee: EmployeeAvailability,
  dateKey: string
): UnavailableReason => {
  if (!employee.active) return 'inactive';
  if (employee.offWeekdays.includes(weekdayOfKey(dateKey))) return 'weekday';
  if (employee.timeOffDates.includes(dateKey)) return 'time-off';
  return null;
};

export const UNAVAILABLE_MESSAGES: Record<Exclude<UnavailableReason, null>, string> = {
  inactive: 'Este profissional não está atendendo.',
  weekday: 'Este profissional não atende neste dia da semana.',
  'time-off': 'Este profissional está de folga neste dia.'
};
