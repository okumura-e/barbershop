import { Button } from '@/app/_components/ui/button';
import { requireManagerPage } from '@/app/_lib/permissions';
import { getOwnerOptions } from '@/app/dashboard/_lib/owners';
import { ChevronLeftIcon } from 'lucide-react';
import Link from 'next/link';
import NewEstablishmentForm from '../_components/new-establishment-form';

const NewEstablishmentPage = async () => {
  const user = await requireManagerPage();
  // O admin escolhe o dono; um OWNER sempre cria em seu nome
  const owners = user.role === 'ADMIN' ? await getOwnerOptions() : undefined;

  return (
    <div className="px-5 py-6">
      <Button variant="ghost" className="mb-4 px-0" asChild>
        <Link href="/dashboard/establishments">
          <ChevronLeftIcon size={18} className="mr-1" />
          Voltar
        </Link>
      </Button>

      <h1 className="text-xl font-bold mb-6">Novo estabelecimento</h1>
      <NewEstablishmentForm owners={owners} defaultOwnerId={user.id} />
    </div>
  );
};

export default NewEstablishmentPage;
