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
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import {
  ScheduleConflict,
  saveEmployeeSchedule
} from '@/app/dashboard/establishments/_actions/employee-actions';

interface ScheduleFormProps {
  employeeId: string;
  employeeName: string;
  initialOffWeekdays: number[];
  initialTimeOffDates: string[];
}

const ScheduleForm = ({
  employeeId,
  employeeName,
  initialOffWeekdays,
  initialTimeOffDates
}: ScheduleFormProps) => {
  const router = useRouter();
  const [offWeekdays, setOffWeekdays] = useState<number[]>(initialOffWeekdays);
  const [dates, setDates] = useState<string[]>(initialTimeOffDates);
  const [isSaving, setIsSaving] = useState(false);
  const [conflicts, setConflicts] = useState<ScheduleConflict[]>([]);

  const toggleWeekday = (day: number) =>
    setOffWeekdays(current =>
      current.includes(day) ? current.filter(d => d !== day) : [...current, day]
    );

  const sortedDates = [...dates].sort();
  const dirty =
    JSON.stringify([...offWeekdays].sort()) !==
      JSON.stringify([...initialOffWeekdays].sort()) ||
    JSON.stringify(sortedDates) !== JSON.stringify([...initialTimeOffDates].sort());

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const result = await saveEmployeeSchedule(employeeId, {
        offWeekdays,
        timeOffDates: dates
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setConflicts(result.conflicts);
      toast.success('Agenda salva', {
        description:
          result.conflicts.length > 0
            ? `Há ${result.conflicts.length} agendamento(s) em dias de folga.`
            : `Os clientes já veem a nova agenda de ${employeeName}.`
      });
      router.refresh();
    } catch {
      toast.error('Não foi possível salvar a agenda.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <section>
        <h2 className="mb-1 text-xs font-bold uppercase text-gray-400">
          Dias da semana sem atendimento
        </h2>
        <p className="mb-3 text-sm text-gray-400">
          Repete toda semana. Ex.: folga às segundas.
        </p>
        <div className="grid grid-cols-7 gap-2" role="group" aria-label="Dias da semana">
          {WEEKDAYS.map(day => {
            const off = offWeekdays.includes(day.value);
            return (
              <button
                key={day.value}
                type="button"
                aria-pressed={off}
                aria-label={`${day.label}: ${off ? 'não atende' : 'atende'}`}
                onClick={() => toggleWeekday(day.value)}
                className={cn(
                  'flex flex-col items-center gap-1 rounded-lg border px-1 py-3 text-sm transition-colors',
                  off
                    ? 'border-destructive/60 bg-destructive/15 text-destructive'
                    : 'border-secondary hover:bg-secondary'
                )}
              >
                <span className="font-bold">{day.short}</span>
                <span className="text-[10px] uppercase">{off ? 'Folga' : 'Atende'}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section>
        <h2 className="mb-1 text-xs font-bold uppercase text-gray-400">
          Folgas em dias específicos
        </h2>
        <p className="mb-3 text-sm text-gray-400">
          Toque nos dias para marcar ou desmarcar (férias, feriados, consultas...).
        </p>
        <Card>
          <CardContent className="p-2">
            <Calendar
              mode="multiple"
              locale={ptBR}
              fromDate={startOfDay(new Date())}
              selected={dates.map(keyToCalendarDate)}
              onSelect={selected =>
                setDates((selected ?? []).map(calendarDateToKey))
              }
              // Dias da semana de folga já ficam marcados de outro jeito
              modifiers={{ weeklyOff: day => offWeekdays.includes(day.getDay()) }}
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
                    aria-label={`Remover folga de ${date}`}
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
            <p className="font-bold">
              Estes agendamentos caem em dias de folga e continuam marcados:
            </p>
            <ul className="mt-2 list-disc pl-5">
              {conflicts.map(conflict => (
                <li key={`${conflict.date}-${conflict.clientName}`}>
                  {format(new Date(conflict.date), "dd/MM 'às' HH:mm")} ·{' '}
                  {conflict.clientName}
                </li>
              ))}
            </ul>
            <p className="mt-2 text-gray-400">
              Avise os clientes ou atenda normalmente nesses horários.
            </p>
          </div>
        </div>
      )}

      <Button onClick={handleSave} disabled={isSaving || !dirty}>
        {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        {dirty ? 'Salvar agenda' : 'Agenda salva'}
      </Button>
    </div>
  );
};

export default ScheduleForm;
