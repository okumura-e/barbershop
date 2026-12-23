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
import { Input } from '@/app/_components/ui/input';
import {
  AlertTriangleIcon,
  CalendarCogIcon,
  Loader2,
  PowerIcon,
  Trash2Icon
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import {
  deleteEmployeePermanently,
  setEmployeeActive
} from '../_actions/employee-actions';

export interface EmployeeMeta {
  /** Nome salvo no banco (é o que precisa ser digitado para excluir) */
  name: string;
  active: boolean;
  totalBookings: number;
  futureBookings: number;
}

interface EmployeeManageActionsProps {
  establishmentId: string;
  employeeId: string;
  name: string;
  meta: EmployeeMeta;
  onDeleted: () => void;
}

const plural = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`;

const EmployeeManageActions = ({
  establishmentId,
  employeeId,
  name,
  meta,
  onDeleted
}: EmployeeManageActionsProps) => {
  const router = useRouter();
  const [isWorking, setIsWorking] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [confirmation, setConfirmation] = useState('');

  const handleToggleActive = async () => {
    setIsWorking(true);
    try {
      const result = await setEmployeeActive(employeeId, !meta.active);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(
        meta.active
          ? `${name} foi desativado. O histórico continua no painel.`
          : `${name} voltou a atender.`
      );
      router.refresh();
    } finally {
      setIsWorking(false);
    }
  };

  const handleDelete = async () => {
    setIsWorking(true);
    try {
      const result = await deleteEmployeePermanently(employeeId, confirmation);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(`${name} foi excluído`, {
        description: `${plural(result.deletedBookings, 'agendamento apagado', 'agendamentos apagados')}.`
      });
      setDeleteOpen(false);
      onDeleted();
      router.refresh();
    } finally {
      setIsWorking(false);
    }
  };

  return (
    <div className="flex flex-wrap gap-2">
      <Button type="button" variant="outline" size="sm" asChild>
        <Link
          href={`/dashboard/establishments/${establishmentId}/employees/${employeeId}/schedule`}
        >
          <CalendarCogIcon className="mr-1 h-4 w-4" />
          Agenda
        </Link>
      </Button>

      {meta.active ? (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button type="button" variant="outline" size="sm" disabled={isWorking}>
              <PowerIcon className="mr-1 h-4 w-4" />
              Desativar
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent className="w-[90%]">
            <AlertDialogHeader>
              <AlertDialogTitle>Desativar {name}?</AlertDialogTitle>
              <AlertDialogDescription>
                {name} deixa de aparecer para os clientes e não recebe novas
                reservas. Todo o histórico continua no painel e você pode
                reativar quando quiser.
                {meta.futureBookings > 0 &&
                  ` Atenção: ${plural(meta.futureBookings, 'agendamento futuro continua', 'agendamentos futuros continuam')} marcado(s); avise os clientes ou atenda normalmente.`}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter className="flex-row gap-3">
              <AlertDialogCancel className="m-0 w-full">Voltar</AlertDialogCancel>
              <Button className="w-full" onClick={handleToggleActive} disabled={isWorking}>
                {isWorking && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Desativar
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      ) : (
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isWorking}
          onClick={handleToggleActive}
        >
          {isWorking ? (
            <Loader2 className="mr-1 h-4 w-4 animate-spin" />
          ) : (
            <PowerIcon className="mr-1 h-4 w-4" />
          )}
          Reativar
        </Button>
      )}

      <AlertDialog
        open={deleteOpen}
        onOpenChange={open => {
          setDeleteOpen(open);
          if (!open) setConfirmation('');
        }}
      >
        <AlertDialogTrigger asChild>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            aria-label={`Excluir ${name} definitivamente`}
          >
            <Trash2Icon className="h-4 w-4" />
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent className="w-[90%] border-destructive">
          <AlertDialogHeader>
            <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-destructive/15">
              <AlertTriangleIcon className="h-6 w-6 text-destructive" />
            </div>
            <AlertDialogTitle className="text-center">
              Excluir {name} para sempre?
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="flex flex-col gap-3 text-left">
                <p>
                  Esta ação <b className="text-destructive">não pode ser desfeita</b>.
                  Serão apagados:
                </p>
                <ul className="list-disc pl-5">
                  <li>o cadastro e a agenda de {name};</li>
                  <li>
                    <b>{plural(meta.totalBookings, 'agendamento', 'agendamentos')}</b>{' '}
                    (passados e futuros), que somem dos relatórios e das reservas
                    dos clientes
                    {meta.futureBookings > 0 &&
                      `, incluindo ${plural(meta.futureBookings, 'agendamento futuro', 'agendamentos futuros')}`}
                    .
                  </li>
                </ul>
                <p>
                  Para só tirar {name} da agenda e manter o histórico, use{' '}
                  <b>Desativar</b>.
                </p>
                <label className="flex flex-col gap-2 text-foreground">
                  <span className="text-sm">
                    Digite <b>{name}</b> para confirmar:
                  </span>
                  <Input
                    value={confirmation}
                    onChange={event => setConfirmation(event.target.value)}
                    autoComplete="off"
                    placeholder="Nome do profissional"
                  />
                </label>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-row gap-3">
            <AlertDialogCancel className="m-0 w-full">Cancelar</AlertDialogCancel>
            <Button
              variant="destructive"
              className="w-full"
              disabled={isWorking || confirmation.trim() !== name.trim()}
              onClick={handleDelete}
            >
              {isWorking && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Excluir tudo
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default EmployeeManageActions;
