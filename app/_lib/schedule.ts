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

/** Soma dias a uma data yyyy-MM-dd (sem depender de fuso). */
export const addDaysToKey = (key: string, days: number) => {
  const [year, month, day] = key.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return date.toISOString().slice(0, 10);
};

/** Regras da reserva online (o dono, pelo painel, não tem esses limites). */
export const MAX_BOOKING_DAYS_AHEAD = 5;
export const MAX_BOOKINGS_PER_DAY = 1;

/** Último dia (yyyy-MM-dd) que o cliente pode reservar, contando de hoje. */
export const lastBookableDateKey = (now = new Date()) =>
  addDaysToKey(toDateKey(now), MAX_BOOKING_DAYS_AHEAD);

export const isValidDateKey = (key: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(key) &&
  calendarDateToKey(keyToCalendarDate(key)) === key;

export interface EmployeeAvailability {
  active: boolean;
  offWeekdays: number[];
  /** Folgas em dias específicos (yyyy-MM-dd) */
  timeOffDates: string[];
}

/** Dias em que a barbearia inteira fecha (vale para todos os profissionais). */
export interface ShopAvailability {
  closedWeekdays: number[];
  /** Fechamentos em dias específicos (yyyy-MM-dd), ex.: feriados */
  closedDates: string[];
}

export type ShopClosedReason = 'shop-weekday' | 'shop-closed' | null;

/** Por que a barbearia está fechada neste dia (ou null se abre). */
export const getShopClosedReason = (
  shop: ShopAvailability,
  dateKey: string
): ShopClosedReason => {
  if (shop.closedWeekdays.includes(weekdayOfKey(dateKey))) return 'shop-weekday';
  if (shop.closedDates.includes(dateKey)) return 'shop-closed';
  return null;
};

export type UnavailableReason =
  | 'inactive'
  | 'weekday'
  | 'time-off'
  | Exclude<ShopClosedReason, null>
  | null;

/**
 * Por que não dá para reservar com o profissional neste dia (ou null).
 * A barbearia fechada vale antes da agenda do profissional.
 */
export const getUnavailableReason = (
  employee: EmployeeAvailability,
  dateKey: string,
  shop?: ShopAvailability
): UnavailableReason => {
  const shopReason = shop ? getShopClosedReason(shop, dateKey) : null;
  if (shopReason) return shopReason;
  if (!employee.active) return 'inactive';
  if (employee.offWeekdays.includes(weekdayOfKey(dateKey))) return 'weekday';
  if (employee.timeOffDates.includes(dateKey)) return 'time-off';
  return null;
};

export const UNAVAILABLE_MESSAGES: Record<Exclude<UnavailableReason, null>, string> = {
  'shop-weekday': 'A barbearia não abre neste dia da semana.',
  'shop-closed': 'A barbearia está fechada neste dia.',
  inactive: 'Este profissional não está atendendo.',
  weekday: 'Este profissional não atende neste dia da semana.',
  'time-off': 'Este profissional está de folga neste dia.'
};

/** Passo da grade e horário padrão (minutos desde 00:00). */
export const SLOT_STEP_MINUTES = 15;
export const DEFAULT_OPENING_MINUTES = 9 * 60;
export const DEFAULT_CLOSING_MINUTES = 21 * 60;

/** Horário de atendimento da barbearia, em minutos desde 00:00. */
export interface ShopHours {
  openingMinutes: number;
  closingMinutes: number;
}

export const DEFAULT_SHOP_HOURS: ShopHours = {
  openingMinutes: DEFAULT_OPENING_MINUTES,
  closingMinutes: DEFAULT_CLOSING_MINUTES
};
export const DEFAULT_SERVICE_DURATION = 45;
export const MIN_SERVICE_DURATION = 5;
export const MAX_SERVICE_DURATION = 480;

export const minutesToTimeKey = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

export const timeKeyToMinutes = (time: string) => {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
};

/** Todos os horários de 15 em 15 min do dia (00:00 ... 24:00), para os selects. */
export const ALL_DAY_TIMES: string[] = Array.from(
  { length: (24 * 60) / SLOT_STEP_MINUTES + 1 },
  (_, index) => minutesToTimeKey(index * SLOT_STEP_MINUTES)
);

/** Horário válido: abre antes de fechar, dentro do dia, na grade de 15 min. */
export const isValidShopHours = ({ openingMinutes, closingMinutes }: ShopHours) =>
  Number.isInteger(openingMinutes) &&
  Number.isInteger(closingMinutes) &&
  openingMinutes >= 0 &&
  closingMinutes <= 24 * 60 &&
  openingMinutes < closingMinutes &&
  openingMinutes % SLOT_STEP_MINUTES === 0 &&
  closingMinutes % SLOT_STEP_MINUTES === 0;

/** "09:00 às 21:00" */
export const formatShopHours = ({ openingMinutes, closingMinutes }: ShopHours) =>
  `${minutesToTimeKey(openingMinutes)} às ${minutesToTimeKey(closingMinutes)}`;

/**
 * Inícios em que um serviço dessa duração cabe no horário da barbearia:
 * de 15 em 15 min a partir da abertura, terminando até o fechamento.
 */
export const slotsForDuration = (durationMinutes: number, hours: ShopHours) => {
  const slots: string[] = [];
  for (
    let minutes = hours.openingMinutes;
    minutes + durationMinutes <= hours.closingMinutes;
    minutes += SLOT_STEP_MINUTES
  ) {
    slots.push(minutesToTimeKey(minutes));
  }
  return slots;
};

/** Os intervalos [início, fim) se sobrepõem? Encostar não conta. */
export const intervalsOverlap = (
  startA: number,
  endA: number,
  startB: number,
  endB: number
) => startA < endB && startB < endA;

/** Agendamento ativo de um profissional, como o cliente recebe. */
export interface BusySlot {
  date: Date;
  durationMinutes: number;
}

/** Um atendimento começando em `start` bate com algum já marcado? */
export const conflictsWithBusy = (
  start: Date,
  durationMinutes: number,
  busy: BusySlot[]
) => {
  const startMs = start.getTime();
  const endMs = startMs + durationMinutes * 60_000;
  return busy.some(slot => {
    const busyStart = new Date(slot.date).getTime();
    return intervalsOverlap(startMs, endMs, busyStart, busyStart + slot.durationMinutes * 60_000);
  });
};

/** Duração aceita pelo banco (CHECK de 5 a 480 min); inválida vira o padrão. */
export const normalizeServiceDuration = (minutes: unknown) => {
  const value = Number(minutes);
  return Number.isInteger(value) && value >= MIN_SERVICE_DURATION && value <= MAX_SERVICE_DURATION
    ? value
    : DEFAULT_SERVICE_DURATION;
};

/** "15 min", "1h", "1h30". */
export const formatDuration = (minutes: number) => {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} min`;
  return rest === 0 ? `${hours}h` : `${hours}h${String(rest).padStart(2, '0')}`;
};

const timeKeyFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23'
});

/** Horário (HH:mm) de um instante, no fuso da barbearia. */
export const toTimeKey = (date: Date) => timeKeyFormatter.format(date);

/**
 * O instante cai num início da grade da barbearia e o serviço termina até
 * o fechamento?
 */
export const isOnTimeGrid = (date: Date, durationMinutes: number, hours: ShopHours) =>
  date.getUTCSeconds() === 0 &&
  date.getUTCMilliseconds() === 0 &&
  slotsForDuration(durationMinutes, hours).includes(toTimeKey(date));
