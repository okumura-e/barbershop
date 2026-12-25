'use client';

import { Button } from '@/app/_components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/app/_components/ui/dialog';
import { cn, formatCurrency } from '@/app/_lib/utils';
import { formatDuration } from '@/app/_lib/schedule';
import { Loader2, PencilIcon } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { updateBookingService } from '../_actions/update-booking-service';

export interface ServiceOption {
  id: string;
  name: string;
  price: number;
  durationMinutes: number;
}

interface ChangeServiceDialogProps {
  bookingId: string;
  clientName: string;
  currentServiceId: string;
  currentPrice: number;
  services: ServiceOption[];
}

const ChangeServiceDialog = ({
  bookingId,
  clientName,
  currentServiceId,
  currentPrice,
  services
}: ChangeServiceDialogProps) => {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(currentServiceId);
  const [isSaving, setIsSaving] = useState(false);

  const selectedService = services.find(service => service.id === selected);
  const difference = selectedService ? selectedService.price - currentPrice : 0;

  const handleSave = async () => {
    if (selected === currentServiceId) {
      setOpen(false);
      return;
    }
    setIsSaving(true);
    try {
      const result = await updateBookingService(bookingId, selected);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success('Serviço atualizado', {
        description: `Novo valor: ${formatCurrency(result.price)}`
      });
      setOpen(false);
    } catch {
      toast.error('Não foi possível trocar o serviço.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={value => {
        setOpen(value);
        if (value) setSelected(currentServiceId);
      }}
    >
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="h-7 px-2 text-xs">
          <PencilIcon size={12} className="mr-1" />
          Trocar serviço
        </Button>
      </DialogTrigger>
      <DialogContent className="w-[90%] max-w-md rounded-lg">
        <DialogHeader>
          <DialogTitle>Trocar serviço</DialogTitle>
          <DialogDescription>
            Qual serviço {clientName} fez? O valor do agendamento passa a ser o
            do serviço escolhido.
          </DialogDescription>
        </DialogHeader>

        <div className="flex max-h-[50vh] flex-col gap-2 overflow-y-auto" role="radiogroup">
          {services.map(service => (
            <button
              key={service.id}
              type="button"
              role="radio"
              aria-checked={selected === service.id}
              onClick={() => setSelected(service.id)}
              className={cn(
                'flex items-center justify-between rounded-lg border px-4 py-3 text-left text-sm transition-colors',
                selected === service.id
                  ? 'border-primary bg-primary/10'
                  : 'border-secondary hover:bg-secondary'
              )}
            >
              <span className="font-medium">
                {service.name}
                {service.id === currentServiceId && (
                  <span className="ml-2 text-xs text-gray-400">(atual)</span>
                )}
              </span>
              <span className="text-right">
                {formatCurrency(service.price)}
                <span className="block text-xs text-gray-400">
                  {formatDuration(service.durationMinutes)}
                </span>
              </span>
            </button>
          ))}
        </div>

        {difference !== 0 && (
          <p className="text-sm text-gray-400">
            Diferença no caixa:{' '}
            <b className={difference > 0 ? 'text-primary' : 'text-destructive'}>
              {difference > 0 ? '+' : '−'}
              {formatCurrency(Math.abs(difference))}
            </b>
          </p>
        )}

        <DialogFooter className="flex-row gap-2">
          <Button variant="secondary" className="w-full" onClick={() => setOpen(false)}>
            Cancelar
          </Button>
          <Button className="w-full" disabled={isSaving} onClick={handleSave}>
            {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Salvar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ChangeServiceDialog;
