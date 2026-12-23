'use client';

import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { createEstablishment } from '../_actions/create-establishment';
import EstablishmentForm, {
  EstablishmentFormValues,
  OwnerOption
} from './establishment-form';

interface NewEstablishmentFormProps {
  /** Só para o admin: escolher o dono */
  owners?: OwnerOption[];
  defaultOwnerId?: string;
}

const NewEstablishmentForm = ({ owners, defaultOwnerId }: NewEstablishmentFormProps) => {
  const router = useRouter();

  const handleSubmit = async (data: EstablishmentFormValues) => {
    try {
      await createEstablishment(data);
      toast.success('Estabelecimento criado');
      router.push('/dashboard/establishments');
      router.refresh();
    } catch {
      toast.error('Erro ao criar estabelecimento');
    }
  };

  return (
    <EstablishmentForm
      submitLabel="Criar estabelecimento"
      onSubmit={handleSubmit}
      owners={owners}
      defaultValues={{
        name: '',
        address: '',
        imageUrl: '',
        employees: [],
        services: [],
        ownerId: defaultOwnerId
      }}
    />
  );
};

export default NewEstablishmentForm;
