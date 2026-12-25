'use server';

import { requireManager } from '@/app/_lib/permissions';
import { db } from '@/app/_lib/prisma';
import { normalizeServiceDuration } from '@/app/_lib/schedule';
import { revalidatePath } from 'next/cache';
import { sanitizeImageValue } from '@/app/_lib/image';

export interface ServiceInput {
  id?: string;
  name: string;
  description: string;
  price: number;
  durationMinutes: number;
  imageUrl?: string;
}

export interface EmployeeInput {
  id?: string;
  name: string;
  imageUrl?: string;
}

export interface EstablishmentInput {
  name: string;
  address: string;
  imageUrl: string;
  employees: EmployeeInput[];
  services: ServiceInput[];
  /** Só o admin pode escolher o dono; para os demais é ignorado */
  ownerId?: string;
}

/**
 * Dono do estabelecimento: o admin pode escolher qualquer usuário OWNER
 * (ou ele mesmo); um OWNER sempre cria em seu próprio nome.
 */
export const resolveOwnerId = async (
  user: { id: string; role: string },
  requestedOwnerId?: string
) => {
  if (user.role !== 'ADMIN' || !requestedOwnerId || requestedOwnerId === user.id) {
    return user.id;
  }
  const owner = await db.user.findFirst({
    where: { id: requestedOwnerId, role: { in: ['OWNER', 'ADMIN'] } },
    select: { id: true }
  });
  if (!owner) throw new Error('O dono escolhido não é um usuário OWNER.');
  return owner.id;
};

export const createEstablishment = async (data: EstablishmentInput) => {
  const user = await requireManager();
  const ownerId = await resolveOwnerId(user, data.ownerId);

  const employees = data.employees
    .filter(employee => employee.name.trim().length > 0)
    .map(employee => ({
      name: employee.name.trim(),
      imageUrl: sanitizeImageValue(employee.imageUrl)
    }));

  const services = data.services
    .filter(service => service.name.trim().length > 0)
    .map(service => ({
      name: service.name.trim(),
      description: service.description.trim(),
      price: service.price,
      durationMinutes: normalizeServiceDuration(service.durationMinutes),
      imageUrl: service.imageUrl?.trim() || ''
    }));

  const establishment = await db.establishment.create({
    data: {
      name: data.name,
      address: data.address,
      imageUrl: data.imageUrl,
      ownerId,
      employees: {
        create: employees
      },
      services: {
        create: services
      }
    }
  });

  revalidatePath('/dashboard/establishments');
  revalidatePath('/');
  revalidatePath('/establishments');

  return establishment;
};
