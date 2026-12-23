import { Loader2 } from 'lucide-react';

// Dentro do painel o cabeçalho e as abas continuam visíveis
export default function DashboardLoading() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center">
      <Loader2 className="h-6 w-6 animate-spin text-primary" aria-label="Carregando" />
    </div>
  );
}
