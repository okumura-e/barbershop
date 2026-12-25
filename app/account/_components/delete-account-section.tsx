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
import { Loader2, Trash2Icon } from 'lucide-react';
import { signOut } from 'next-auth/react';
import { useState } from 'react';
import { toast } from 'sonner';
import { deleteMyAccount } from '../_actions/delete-account';

interface DeleteAccountSectionProps {
  /** Motivo para não poder excluir (dono ou admin); vazio quando pode */
  blockedReason?: string;
}

const DeleteAccountSection = ({ blockedReason }: DeleteAccountSectionProps) => {
  const [confirmation, setConfirmation] = useState('');
  const [deleting, setDeleting] = useState(false);
  const confirmed = confirmation.trim().toUpperCase() === 'EXCLUIR';

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const result = await deleteMyAccount(confirmation);
      if (!result.ok) {
        toast.error(result.error);
        setDeleting(false);
        return;
      }
      toast.success('Conta excluída.');
      await signOut({ callbackUrl: '/' });
    } catch {
      toast.error('Não foi possível excluir a conta.');
      setDeleting(false);
    }
  };

  return (
    <section className="flex flex-col gap-3 rounded-lg border border-destructive/50 p-4">
      <h2 className="font-bold text-destructive">Excluir minha conta</h2>
      <ul className="list-disc pl-5 text-sm text-gray-400">
        <li>Suas reservas futuras são canceladas e os horários liberados.</li>
        <li>Suas avaliações são apagadas.</li>
        <li>
          O histórico de atendimentos fica nas barbearias sem o seu nome, foto ou
          e-mail (aparece como &quot;Cliente removido&quot;).
        </li>
        <li>Não dá para desfazer. Se entrar de novo com o Google, será uma conta nova.</li>
      </ul>

      {blockedReason ? (
        <p className="text-sm text-yellow-500">{blockedReason}</p>
      ) : (
        <AlertDialog onOpenChange={open => !open && setConfirmation('')}>
          <AlertDialogTrigger asChild>
            <Button variant="destructive" className="w-fit">
              <Trash2Icon size={16} className="mr-2" />
              Excluir minha conta
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent className="w-[90%]">
            <AlertDialogHeader>
              <AlertDialogTitle>Excluir sua conta?</AlertDialogTitle>
              <AlertDialogDescription>
                Isso não pode ser desfeito. Digite <b>EXCLUIR</b> para confirmar.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <Input
              aria-label="Confirmação"
              placeholder="EXCLUIR"
              value={confirmation}
              autoComplete="off"
              onChange={event => setConfirmation(event.target.value)}
            />
            <AlertDialogFooter className="flex-row gap-3">
              <AlertDialogCancel className="mt-0 w-full" disabled={deleting}>
                Voltar
              </AlertDialogCancel>
              <Button
                variant="destructive"
                className="w-full"
                disabled={!confirmed || deleting}
                onClick={handleDelete}
              >
                {deleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Excluir conta
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </section>
  );
};

export default DeleteAccountSection;
