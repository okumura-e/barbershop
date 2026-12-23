'use client';

import { cn } from '@/app/_lib/utils';
import type { UserRole } from '@prisma/client';
import { Loader2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { setUserRole } from '../_actions/set-user-role';

const OPTIONS = [
  { value: 'CLIENT', label: 'Cliente' },
  { value: 'OWNER', label: 'Dono' }
] as const;

interface RoleSelectProps {
  userId: string;
  userName: string;
  role: UserRole;
}

/** Alterna entre Cliente e Dono. O admin aparece fixo, sem botões. */
const RoleSelect = ({ userId, userName, role }: RoleSelectProps) => {
  const [current, setCurrent] = useState(role);
  const [pending, setPending] = useState<UserRole | null>(null);

  if (role === 'ADMIN') {
    return (
      <span className="rounded-full bg-primary/15 px-3 py-1 text-xs font-bold text-primary">
        Administrador
      </span>
    );
  }

  const handleChange = async (next: 'CLIENT' | 'OWNER') => {
    if (next === current || pending) return;
    setPending(next);
    try {
      const result = await setUserRole(userId, next);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setCurrent(next);
      toast.success(
        next === 'OWNER'
          ? `${userName} agora é dono e pode cadastrar estabelecimentos.`
          : `${userName} voltou a ser cliente.`
      );
    } catch {
      toast.error('Não foi possível alterar o papel.');
    } finally {
      setPending(null);
    }
  };

  return (
    <div
      className="flex shrink-0 rounded-full border border-secondary p-0.5"
      role="radiogroup"
      aria-label={`Papel de ${userName}`}
    >
      {OPTIONS.map(option => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={current === option.value}
          disabled={Boolean(pending)}
          onClick={() => handleChange(option.value)}
          className={cn(
            'flex items-center gap-1 rounded-full px-3 py-1 text-xs transition-colors',
            current === option.value
              ? 'bg-primary text-primary-foreground'
              : 'text-gray-400 hover:text-foreground'
          )}
        >
          {pending === option.value && <Loader2 className="h-3 w-3 animate-spin" />}
          {option.label}
        </button>
      ))}
    </div>
  );
};

export default RoleSelect;
