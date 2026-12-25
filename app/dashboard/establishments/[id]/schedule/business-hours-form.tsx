'use client';

import { Button } from '@/app/_components/ui/button';
import {
  ALL_DAY_TIMES,
  minutesToTimeKey,
  timeKeyToMinutes,
  type ShopHours
} from '@/app/_lib/schedule';
import type { SaveDaysOffResult } from '@/app/dashboard/_components/days-off-form';
import { format } from 'date-fns';
import { AlertTriangleIcon, Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';

interface BusinessHoursFormProps {
  initialHours: ShopHours;
  /** Server action já com o id do estabelecimento (bind) */
  onSave: (hours: ShopHours) => Promise<SaveDaysOffResult>;
}

const selectClassName =
  'flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm';

/** Abertura e fechamento da barbearia, de 15 em 15 minutos. */
const BusinessHoursForm = ({ initialHours, onSave }: BusinessHoursFormProps) => {
  const router = useRouter();
  const [opening, setOpening] = useState(minutesToTimeKey(initialHours.openingMinutes));
  const [closing, setClosing] = useState(minutesToTimeKey(initialHours.closingMinutes));
  const [saving, setSaving] = useState(false);
  const [conflicts, setConflicts] = useState<{ date: string; clientName: string }[]>([]);

  const openingMinutes = timeKeyToMinutes(opening);
  const closingMinutes = timeKeyToMinutes(closing);
  const invalid = openingMinutes >= closingMinutes;
  const dirty =
    openingMinutes !== initialHours.openingMinutes ||
    closingMinutes !== initialHours.closingMinutes;

  const handleSave = async () => {
    setSaving(true);
    try {
      const result = await onSave({ openingMinutes, closingMinutes });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setConflicts(result.conflicts);
      toast.success('Horário salvo', {
        description:
          result.conflicts.length > 0
            ? `Há ${result.conflicts.length} agendamento(s) fora do novo horário.`
            : `Os clientes já veem os horários das ${opening} às ${closing}.`
      });
      router.refresh();
    } catch {
      toast.error('Não foi possível salvar o horário.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="flex flex-col gap-3">
      <div>
        <h2 className="mb-1 text-xs font-bold uppercase text-gray-400">Horário de atendimento</h2>
        <p className="text-sm text-gray-400">
          Vale para todos os dias em que a barbearia abre. O último horário
          oferecido depende da duração do serviço: ele precisa terminar até o
          fechamento.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1 text-sm">
          Abre às
          <select
            className={selectClassName}
            value={opening}
            onChange={event => setOpening(event.target.value)}
          >
            {ALL_DAY_TIMES.filter(time => time !== '24:00').map(time => (
              <option key={time} value={time}>
                {time}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Fecha às
          <select
            className={selectClassName}
            value={closing}
            onChange={event => setClosing(event.target.value)}
          >
            {ALL_DAY_TIMES.filter(time => time !== '00:00').map(time => (
              <option key={time} value={time}>
                {time === '24:00' ? '00:00 (meia-noite)' : time}
              </option>
            ))}
          </select>
        </label>
      </div>

      {invalid && (
        <p className="text-sm text-destructive">A abertura precisa ser antes do fechamento.</p>
      )}

      {conflicts.length > 0 && (
        <div className="flex gap-3 rounded-lg border border-yellow-500/50 bg-yellow-500/10 p-4 text-sm">
          <AlertTriangleIcon className="h-5 w-5 shrink-0 text-yellow-500" />
          <div>
            <p className="font-bold">Estes agendamentos ficam fora do novo horário e continuam marcados:</p>
            <ul className="mt-2 list-disc pl-5">
              {conflicts.map(conflict => (
                <li key={`${conflict.date}-${conflict.clientName}`}>
                  {format(new Date(conflict.date), "dd/MM 'às' HH:mm")} · {conflict.clientName}
                </li>
              ))}
            </ul>
            <p className="mt-2 text-gray-400">Avise os clientes e, se for o caso, cancele em Agendamentos.</p>
          </div>
        </div>
      )}

      <Button onClick={handleSave} disabled={saving || invalid || !dirty}>
        {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        {dirty ? 'Salvar horário' : 'Horário salvo'}
      </Button>
    </section>
  );
};

export default BusinessHoursForm;
