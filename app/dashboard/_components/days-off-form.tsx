'use client';

import { Button } from '@/app/_components/ui/button';
import { Calendar } from '@/app/_components/ui/calendar';
import { Card, CardContent } from '@/app/_components/ui/card';
import {
  WEEKDAYS,
  calendarDateToKey,
  keyToCalendarDate
} from '@/app/_lib/schedule';
import { cn } from '@/app/_lib/utils';
import { format, startOfDay } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { AlertTriangleIcon, Loader2, XIcon } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';

export interface DaysOffConflict {
  date: string;
  clientName: string;
}

export type SaveDaysOffResult =
  | { ok: true; conflicts: DaysOffConflict[] }
  | { ok: false; error: string };

export interface DaysOffTexts {
  weekdaysTitle: string;
  weekdaysHint: string;
  datesTitle: string;
  datesHint: string;
  /** Selo do dia sem atendimento ("Folga", "Fechado") */
  offLabel: string;
  /** Selo do dia normal ("Atende", "Abre") */
  onLabel: string;
  saved: string;
}

interface DaysOffFormProps {
  initialWeekdays: number[];
  initialDates: string[];
  /** Server action já com o id (bind) */
  onSave: (data: { weekdays: number[]; dates: string[] }) => Promise<SaveDaysOffResult>;
  texts: DaysOffTexts;
  /** Dias em que a barbearia já fecha: aparecem travados (agenda do profissional) */
  lockedWeekdays?: number[];
  lockedDates?: string[];
}

/**
 * Dias da semana sem atendimento + dias específicos. Usado na agenda do
 * profissional (folgas) e no funcionamento da barbearia (fechamentos).
 */
const DaysOffForm = ({
  initialWeekdays,
  initialDates,
  onSave,
  texts,
  lockedWeekdays = [],
  lockedDates = []
}: DaysOffFormProps) => {
  const router = useRouter();
  const [weekdays, setWeekdays] = useState<number[]>(initialWeekdays);
  const [dates, setDates] = useState<string[]>(initialDates);
  const [isSaving, setIsSaving] = useState(false);
  const [conflicts, setConflicts] = useState<DaysOffConflict[]>([]);

  const toggleWeekday = (day: number) =>
    setWeekdays(current =>
      current.includes(day) ? current.filter(d => d !== day) : [...current, day]
    );

  const sortedDates = [...dates].sort();
  const dirty =
    JSON.stringify([...weekdays].sort()) !== JSON.stringify([...initialWeekdays].sort()) ||
    JSON.stringify(sortedDates) !== JSON.stringify([...initialDates].sort());

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const result = await onSave({ weekdays, dates });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setConflicts(result.conflicts);
      toast.success('Salvo', {
        description:
          result.conflicts.length > 0
            ? `Há ${result.conflicts.length} agendamento(s) nesses dias.`
            : texts.saved
      });
      router.refresh();
    } catch {
      toast.error('Não foi possível salvar.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <section>
        <h2 className="mb-1 text-xs font-bold uppercase text-gray-400">{texts.weekdaysTitle}</h2>
        <p className="mb-3 text-sm text-gray-400">{texts.weekdaysHint}</p>
        <div className="grid grid-cols-7 gap-2" role="group" aria-label="Dias da semana">
          {WEEKDAYS.map(day => {
            const locked = lockedWeekdays.includes(day.value);
            const off = locked || weekdays.includes(day.value);
            return (
              <button
                key={day.value}
                type="button"
                aria-pressed={off}
                disabled={locked}
                title={locked ? 'A barbearia fecha neste dia' : undefined}
                aria-label={`${day.label}: ${locked ? 'barbearia fechada' : off ? texts.offLabel : texts.onLabel}`}
                onClick={() => toggleWeekday(day.value)}
                className={cn(
                  'flex flex-col items-center gap-1 rounded-lg border px-1 py-3 text-sm transition-colors',
                  locked
                    ? 'cursor-not-allowed border-secondary text-gray-500'
                    : off
                      ? 'border-destructive/60 bg-destructive/15 text-destructive'
                      : 'border-secondary hover:bg-secondary'
                )}
              >
                <span className="font-bold">{day.short}</span>
                <span className="text-[10px] uppercase">
                  {locked ? 'Fechado' : off ? texts.offLabel : texts.onLabel}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section>
        <h2 className="mb-1 text-xs font-bold uppercase text-gray-400">{texts.datesTitle}</h2>
        <p className="mb-3 text-sm text-gray-400">{texts.datesHint}</p>
        <Card>
          <CardContent className="p-2">
            <Calendar
              mode="multiple"
              locale={ptBR}
              fromDate={startOfDay(new Date())}
              selected={dates.map(keyToCalendarDate)}
              onSelect={selected => setDates((selected ?? []).map(calendarDateToKey))}
              // Dias já sem atendimento por outra regra aparecem riscados
              disabled={day =>
                lockedWeekdays.includes(day.getDay()) || lockedDates.includes(calendarDateToKey(day))
              }
              modifiers={{ weeklyOff: day => weekdays.includes(day.getDay()) }}
              modifiersClassNames={{ weeklyOff: 'line-through opacity-40' }}
              classNames={{ months: 'flex w-full', month: 'w-full space-y-4' }}
              styles={{
                nav_button_previous: { width: '32px', height: '32px' },
                nav_button_next: { width: '32px', height: '32px' },
                head_cell: { width: '100%', textTransform: 'capitalize' },
                cell: { width: '100%' },
                button: { width: '100%' },
                caption: { textTransform: 'capitalize' }
              }}
            />
          </CardContent>
        </Card>

        {sortedDates.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-2">
            {sortedDates.map(date => (
              <li key={date}>
                <span className="flex items-center gap-1 rounded-full bg-secondary py-1 pl-3 pr-1 text-sm first-letter:uppercase">
                  {format(keyToCalendarDate(date), "EEE, dd 'de' MMM", { locale: ptBR })}
                  <button
                    type="button"
                    aria-label={`Remover ${date}`}
                    onClick={() => setDates(current => current.filter(d => d !== date))}
                    className="rounded-full p-1 hover:bg-background"
                  >
                    <XIcon size={12} />
                  </button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {conflicts.length > 0 && (
        <div className="flex gap-3 rounded-lg border border-yellow-500/50 bg-yellow-500/10 p-4 text-sm">
          <AlertTriangleIcon className="h-5 w-5 shrink-0 text-yellow-500" />
          <div>
            <p className="font-bold">Estes agendamentos caem nesses dias e continuam marcados:</p>
            <ul className="mt-2 list-disc pl-5">
              {conflicts.map(conflict => (
                <li key={`${conflict.date}-${conflict.clientName}`}>
                  {format(new Date(conflict.date), "dd/MM 'às' HH:mm")} · {conflict.clientName}
                </li>
              ))}
            </ul>
            <p className="mt-2 text-gray-400">
              Avise os clientes e, se for o caso, cancele em{' '}
              <Link href="/dashboard/bookings" className="text-primary underline">
                Agendamentos
              </Link>
              .
            </p>
          </div>
        </div>
      )}

      <Button onClick={handleSave} disabled={isSaving || !dirty}>
        {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        {dirty ? 'Salvar' : 'Salvo'}
      </Button>
    </div>
  );
};

export default DaysOffForm;
