'use client';

import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { updateEstablishment } from '../_actions/update-establishment';
import EstablishmentForm, {
  EstablishmentFormValues,
  OwnerOption
} from './establishment-form';
import { EmployeeMeta } from './employee-manage-actions';

interface EditEstablishmentFormProps {
  establishmentId: string;
  defaultValues: EstablishmentFormValues;
  employeeMeta: Record<string, EmployeeMeta>;
  owners?: OwnerOption[];
}

const EditEstablishmentForm = ({
  establishmentId,
  defaultValues,
  employeeMeta,
  owners
}: EditEstablishmentFormProps) => {
  const router = useRouter();

  const handleSubmit = async (data: EstablishmentFormValues) => {
    try {
      await updateEstablishment(establishmentId, data);
      toast.success('Estabelecimento atualizado');
      router.push('/dashboard/establishments');
      router.refresh();
    } catch (error) {
      console.error(error);
      toast.error('Erro ao atualizar estabelecimento');
    }
  };

  return (
    <EstablishmentForm
      defaultValues={defaultValues}
      employeeMeta={employeeMeta}
      establishmentId={establishmentId}
      owners={owners}
      submitLabel="Salvar alterações"
      onSubmit={handleSubmit}
    />
  );
};

export default EditEstablishmentForm;
