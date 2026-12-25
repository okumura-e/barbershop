'use client';

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger
} from '@/app/_components/ui/alert-dialog';
import { Button } from '@/app/_components/ui/button';
import { allowedOwnerTransitions } from '@/app/_lib/booking-status';
import type { BookingStatus } from '@prisma/client';
import {
  CheckIcon,
  Loader2,
  RotateCcwIcon,
  UserXIcon,
  XIcon
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { updateBookingStatus } from '../_actions/update-booking-status';

interface BookingStatusActionsProps {
  bookingId: string;
  clientName: string;
  status: BookingStatus;
  /** ISO, para calcular as transições no navegador */
  date: string;
}

const SUCCESS: Partial<Record<BookingStatus, string>> = {
  COMPLETED: 'Marcado como atendido',
  NO_SHOW: 'Marcado como não compareceu',
  CANCELED_BY_ESTABLISHMENT: 'Agendamento cancelado. O horário foi liberado.',
  CONFIRMED: 'Status desfeito'
};

const BookingStatusActions = ({
  bookingId,
  clientName,
  status,
  date
}: BookingStatusActionsProps) => {
  const router = useRouter();
  const [pending, setPending] = useState<BookingStatus | null>(null);
  const transitions = allowedOwnerTransitions(status, new Date(date));

  if (transitions.length === 0) return null;

  const change = async (next: BookingStatus) => {
    setPending(next);
    try {
      const result = await updateBookingStatus(bookingId, next);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(SUCCESS[next] ?? 'Status atualizado');
      router.refresh();
    } catch {
      toast.error('Não foi possível atualizar o status.');
    } finally {
      setPending(null);
    }
  };

  const spinner = (target: BookingStatus) =>
    pending === target ? <Loader2 className="mr-1 h-3 w-3 animate-spin" /> : null;

  return (
    <div className="flex flex-wrap gap-1">
      {transitions.includes('COMPLETED') && (
        <Button
          size="sm"
          className="h-7 px-2 text-xs"
          disabled={Boolean(pending)}
          onClick={() => change('COMPLETED')}
        >
          {spinner('COMPLETED') ?? <CheckIcon size={12} className="mr-1" />}
          Atendido
        </Button>
      )}
      {transitions.includes('NO_SHOW') && (
        <Button
          size="sm"
          variant="outline"
          className="h-7 px-2 text-xs"
          disabled={Boolean(pending)}
          onClick={() => change('NO_SHOW')}
        >
          {spinner('NO_SHOW') ?? <UserXIcon size={12} className="mr-1" />}
          Não veio
        </Button>
      )}
      {transitions.includes('CONFIRMED') && (
        <Button
          size="sm"
          variant="ghost"
          className="h-7 px-2 text-xs"
          disabled={Boolean(pending)}
          onClick={() => change('CONFIRMED')}
        >
          {spinner('CONFIRMED') ?? <RotateCcwIcon size={12} className="mr-1" />}
          Desfazer
        </Button>
      )}
      {transitions.includes('CANCELED_BY_ESTABLISHMENT') && (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              size="sm"
              variant="ghost"
              className="h-7 px-2 text-xs text-red-400 hover:text-red-300"
              disabled={Boolean(pending)}
            >
              {spinner('CANCELED_BY_ESTABLISHMENT') ?? <XIcon size={12} className="mr-1" />}
              Cancelar
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent className="w-[90%]">
            <AlertDialogHeader>
              <AlertDialogTitle>Cancelar o agendamento de {clientName}?</AlertDialogTitle>
              <AlertDialogDescription>
                O horário fica livre para outra reserva e o cliente vê
                &quot;Cancelado pela barbearia&quot; nas reservas dele. Não dá
                para desfazer. Lembre de avisar o cliente.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter className="flex-row gap-3">
              <AlertDialogCancel className="m-0 w-full">Voltar</AlertDialogCancel>
              <Button
                variant="destructive"
                className="w-full"
                onClick={() => change('CANCELED_BY_ESTABLISHMENT')}
              >
                Cancelar agendamento
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  );
};

export default BookingStatusActions;
