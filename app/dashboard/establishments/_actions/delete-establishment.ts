'use server';

import { requireManagedEstablishment } from '@/app/_lib/permissions';
import { db } from '@/app/_lib/prisma';
import { revalidatePath } from 'next/cache';

export const deleteEstablishment = async (id: string) => {
  // Dono do estabelecimento ou admin
  await requireManagedEstablishment(id);

  await db.$transaction([
    db.booking.deleteMany({ where: { establishmentId: id } }),
    // Folgas e avaliações saem junto (onDelete: Cascade)
    db.employee.deleteMany({ where: { establishmentID: id } }),
    db.service.deleteMany({ where: { establishmentID: id } }),
    db.establishment.delete({ where: { id } })
  ]);

  revalidatePath('/dashboard/establishments');
  revalidatePath('/');
};
