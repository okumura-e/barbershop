'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/app/_components/ui/avatar';
import { Button } from '@/app/_components/ui/button';
import { Calendar } from '@/app/_components/ui/calendar';
import { Card, CardContent } from '@/app/_components/ui/card';
import { Input } from '@/app/_components/ui/input';
import { BookingEmployee } from '@/app/_lib/serialize';
import {
  UNAVAILABLE_MESSAGES,
  calendarDateToKey,
  conflictsWithBusy,
  formatDuration,
  getUnavailableReason,
  slotsForDuration,
  type BusySlot
} from '@/app/_lib/schedule';
import { cn, formatCurrency, getInitials } from '@/app/_lib/utils';
import { format, setHours, setMinutes, startOfDay } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { getDayBookings } from '@/app/establishments/[id]/_actions/get-day-bookings';
import { createOwnerBooking } from '../../_actions/create-owner-booking';

export interface OwnerBookingEstablishment {
  id: string;
  name: string;
  closedWeekdays: number[];
  openingMinutes: number;
  closingMinutes: number;
  closedDates: string[];
  services: { id: string; name: string; price: number; durationMinutes: number }[];
  employees: BookingEmployee[];
}

interface NewBookingFormProps {
  establishments: OwnerBookingEstablishment[];
  initialEstablishmentId: string;
}

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="flex flex-col gap-3">
    <h2 className="text-xs font-bold uppercase text-gray-400">{title}</h2>
    {children}
  </section>
);

const withTime = (date: Date, time: string) => {
  const [hours, minutes] = time.split(':').map(Number);
  return setMinutes(setHours(date, hours), minutes);
};

const NewBookingForm = ({ establishments, initialEstablishmentId }: NewBookingFormProps) => {
  const router = useRouter();
  const [establishmentId, setEstablishmentId] = useState(initialEstablishmentId);
  const [serviceId, setServiceId] = useState<string>();
  const [employeeId, setEmployeeId] = useState<string>();
  const [date, setDate] = useState<Date>();
  const [time, setTime] = useState<string>();
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [completed, setCompleted] = useState(false);
  const [occupied, setOccupied] = useState<BusySlot[]>([]);
  const [loadingTimes, setLoadingTimes] = useState(false);
  const [saving, setSaving] = useState(false);

  const establishment = establishments.find(e => e.id === establishmentId)!;
  const service = establishment.services.find(s => s.id === serviceId);
  const employee = establishment.employees.find(e => e.id === employeeId);
  const shop = { closedWeekdays: establishment.closedWeekdays, closedDates: establishment.closedDates };

  const reasonFor = (candidate: BookingEmployee, day: Date) =>
    getUnavailableReason({ active: true, ...candidate }, calendarDateToKey(day), shop);

  // Trocar de estabelecimento zera as escolhas
  const handleEstablishment = (id: string) => {
    setEstablishmentId(id);
    setServiceId(undefined);
    setEmployeeId(undefined);
    setDate(undefined);
    setTime(undefined);
  };

  useEffect(() => {
    setTime(undefined);
    setCompleted(false);
    if (!date || !employeeId) return;
    let cancelled = false;
    setLoadingTimes(true);
    getDayBookings(employeeId, date)
      .then(result => !cancelled && setOccupied(result))
      .catch(() => !cancelled && toast.error('Não foi possível carregar os horários.'))
      .finally(() => !cancelled && setLoadingTimes(false));
    return () => {
      cancelled = true;
    };
  }, [date, employeeId]);

  // Com a duração do serviço: só inícios que terminam até o fechamento, e
  // "ocupado" quando o intervalo inteiro bate com outro atendimento
  const slots = useMemo(() => {
    if (!date || !service) return [];
    return slotsForDuration(service.durationMinutes, establishment).map(slot => {
      const slotDate = withTime(date, slot);
      const busy = conflictsWithBusy(slotDate, service.durationMinutes, occupied);
      return { time: slot, busy, past: slotDate.getTime() <= Date.now() };
    });
  }, [date, occupied, service, establishment]);

  const selectedSlot = slots.find(slot => slot.time === time);
  const today = startOfDay(new Date());
  const disabledDays = [
    { before: today },
    (day: Date) =>
      employee ? reasonFor(employee, day) !== null : getUnavailableReason(
        { active: true, offWeekdays: [], timeOffDates: [] },
        calendarDateToKey(day),
        shop
      ) !== null
  ];

  const canSubmit = Boolean(service && employee && date && time) && !saving;

  const handleSubmit = async () => {
    if (!service || !employee || !date || !time) return;
    setSaving(true);
    try {
      const result = await createOwnerBooking({
        establishmentId,
        serviceId: service.id,
        employeeId: employee.id,
        date: withTime(date, time).toISOString(),
        guestName,
        guestPhone,
        completed
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success('Agendamento registrado', {
        description: `${format(withTime(date, time), "dd/MM 'às' HH:mm")} com ${employee.name}`
      });
      router.push(
        `/dashboard/bookings?view=${calendarDateToKey(date) === calendarDateToKey(new Date()) ? 'today' : 'upcoming'}`
      );
      router.refresh();
    } catch {
      toast.error('Não foi possível registrar o agendamento.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {establishments.length > 1 && (
        <Section title="Estabelecimento">
          <select
            aria-label="Estabelecimento"
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
            value={establishmentId}
            onChange={event => handleEstablishment(event.target.value)}
          >
            {establishments.map(option => (
              <option key={option.id} value={option.id}>
                {option.name}
              </option>
            ))}
          </select>
        </Section>
      )}

      <Section title="Serviço">
        {establishment.services.length === 0 ? (
          <p className="text-sm text-gray-400">Nenhum serviço cadastrado.</p>
        ) : (
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Serviço">
            {establishment.services.map(option => (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={serviceId === option.id}
                onClick={() => {
                  setServiceId(option.id);
                  setTime(undefined);
                }}
                className={cn(
                  'flex flex-col items-start rounded-lg border px-3 py-2 text-left text-sm transition-colors',
                  serviceId === option.id
                    ? 'border-primary bg-primary/10'
                    : 'border-secondary hover:bg-secondary'
                )}
              >
                <span className="font-bold">{option.name}</span>
                <span className="text-xs text-gray-400">
                  {formatCurrency(option.price)} · {formatDuration(option.durationMinutes)}
                </span>
              </button>
            ))}
          </div>
        )}
      </Section>

      <Section title="Profissional">
        {establishment.employees.length === 0 ? (
          <p className="text-sm text-gray-400">Nenhum profissional ativo.</p>
        ) : (
          <div className="flex gap-3 overflow-x-auto pb-1 [&::-webkit-scrollbar]:hidden">
            {establishment.employees.map(option => {
              const reason = date ? reasonFor(option, date) : null;
              const selected = employeeId === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={selected}
                  disabled={reason !== null}
                  title={reason ? UNAVAILABLE_MESSAGES[reason] : undefined}
                  onClick={() => setEmployeeId(option.id)}
                  className={cn(
                    'flex w-[96px] shrink-0 flex-col items-center gap-2 rounded-xl border p-3 transition-colors',
                    selected ? 'border-primary bg-primary/10' : 'border-secondary hover:bg-secondary',
                    reason && 'cursor-not-allowed opacity-40 hover:bg-transparent'
                  )}
                >
                  <Avatar className="h-12 w-12">
                    {option.imageUrl && (
                      <AvatarImage src={option.imageUrl} alt={option.name} className="object-cover" />
                    )}
                    <AvatarFallback>{getInitials(option.name)}</AvatarFallback>
                  </Avatar>
                  <span className="line-clamp-2 text-center text-xs font-medium">{option.name}</span>
                  {reason && <span className="text-[10px] uppercase text-gray-400">Folga</span>}
                </button>
              );
            })}
          </div>
        )}
      </Section>

      <Section title="Data">
        <Card>
          <CardContent className="p-2">
            <Calendar
              mode="single"
              locale={ptBR}
              selected={date}
              onSelect={setDate}
              fromDate={today}
              disabled={disabledDays}
              classNames={{ months: 'flex w-full', month: 'w-full space-y-4' }}
              styles={{
                head_cell: { width: '100%', textTransform: 'capitalize' },
                cell: { width: '100%' },
                button: { width: '100%' },
                nav_button_previous: { width: '32px', height: '32px' },
                nav_button_next: { width: '32px', height: '32px' },
                caption: { textTransform: 'capitalize' }
              }}
            />
          </CardContent>
        </Card>
      </Section>

      <Section title="Horário">
        {!service || !date || !employee ? (
          <p className="text-sm text-gray-400">Escolha o serviço, o profissional e a data.</p>
        ) : loadingTimes ? (
          <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
        ) : (
          <>
            <div className="grid grid-cols-4 gap-2">
              {slots.map(slot => (
                <Button
                  key={slot.time}
                  type="button"
                  variant={time === slot.time ? 'default' : 'outline'}
                  className={cn('rounded-full', slot.busy && 'line-through', slot.past && !slot.busy && time !== slot.time && 'text-gray-400')}
                  disabled={slot.busy}
                  aria-pressed={time === slot.time}
                  aria-label={slot.busy ? `${slot.time} (ocupado)` : slot.past ? `${slot.time} (já passou)` : slot.time}
                  title={slot.busy ? 'Horário ocupado' : slot.past ? 'Já passou: use para registrar quem foi atendido' : undefined}
                  onClick={() => setTime(slot.time)}
                >
                  {slot.time}
                </Button>
              ))}
            </div>
            <p className="text-xs text-gray-400">
              {service.name} dura {formatDuration(service.durationMinutes)}. Riscados batem com outro atendimento. Horários de hoje que já passaram servem para registrar quem foi atendido sem reserva.
            </p>
          </>
        )}
      </Section>

      <Section title="Cliente">
        <Input
          placeholder="Nome do cliente (opcional)"
          value={guestName}
          maxLength={80}
          onChange={event => setGuestName(event.target.value)}
        />
        <Input
          placeholder="Telefone (opcional)"
          inputMode="tel"
          value={guestPhone}
          maxLength={20}
          onChange={event => setGuestPhone(event.target.value)}
        />
        {selectedSlot?.past && (
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="h-4 w-4 accent-[hsl(var(--primary))]"
              checked={completed}
              onChange={event => setCompleted(event.target.checked)}
            />
            Cliente já foi atendido (entra no faturado)
          </label>
        )}
      </Section>

      {service && employee && date && time && (
        <Card>
          <CardContent className="flex flex-col gap-2 p-4 text-sm">
            <div className="flex justify-between font-bold">
              <span>{service.name}</span>
              <span>{formatCurrency(service.price)}</span>
            </div>
            <div className="flex justify-between text-gray-400">
              <span>Quando</span>
              <span className="text-foreground">
                {format(withTime(date, time), "EEE, dd 'de' MMM 'às' HH:mm", { locale: ptBR })}
                {' – '}
                {format(new Date(withTime(date, time).getTime() + service.durationMinutes * 60_000), 'HH:mm')}
              </span>
            </div>
            <div className="flex justify-between text-gray-400">
              <span>Profissional</span>
              <span className="text-foreground">{employee.name}</span>
            </div>
          </CardContent>
        </Card>
      )}

      <Button onClick={handleSubmit} disabled={!canSubmit}>
        {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        Registrar agendamento
      </Button>
    </div>
  );
};

export default NewBookingForm;
