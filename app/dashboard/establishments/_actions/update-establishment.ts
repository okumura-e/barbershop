'use server';

import { requireManagedEstablishment } from '@/app/_lib/permissions';
import { db } from '@/app/_lib/prisma';
import { normalizeServiceDuration } from '@/app/_lib/schedule';
import { revalidatePath } from 'next/cache';
import { sanitizeImageValue } from '@/app/_lib/image';
import { EstablishmentInput, resolveOwnerId } from './create-establishment';

const normalizeEmployees = (employees: EstablishmentInput['employees']) =>
  employees
    .filter(employee => employee.name.trim().length > 0)
    .map(employee => ({
      id: employee.id,
      name: employee.name.trim(),
      imageUrl: sanitizeImageValue(employee.imageUrl)
    }));

const normalizeServices = (services: EstablishmentInput['services']) =>
  services
    .filter(service => service.name.trim().length > 0)
    .map(service => ({
      id: service.id,
      name: service.name.trim(),
      description: service.description.trim(),
      price: service.price,
      durationMinutes: normalizeServiceDuration(service.durationMinutes),
      imageUrl: service.imageUrl?.trim() || ''
    }));

export const updateEstablishment = async (
  id: string,
  data: EstablishmentInput
) => {
  // Dono do estabelecimento ou admin
  const { user, establishment } = await requireManagedEstablishment(id);
  // Só o admin troca o dono; para os demais o dono continua o mesmo
  const ownerId =
    user.role === 'ADMIN' && data.ownerId
      ? await resolveOwnerId(user, data.ownerId)
      : establishment.ownerId;

  const employees = normalizeEmployees(data.employees);
  const services = normalizeServices(data.services);
  const submittedServiceIds = services
    .map(service => service.id)
    .filter((serviceId): serviceId is string => Boolean(serviceId));

  await db.$transaction(async tx => {
    await tx.establishment.update({
      where: { id },
      data: {
        name: data.name,
        address: data.address,
        imageUrl: data.imageUrl,
        ownerId
      }
    });

    // Profissionais já salvos não são apagados por aqui: desativar e
    // excluir têm ações próprias (employee-actions.ts), com confirmação.

    for (const employee of employees) {
      if (employee.id) {
        await tx.employee.updateMany({
          where: { id: employee.id, establishmentID: id },
          data: {
            name: employee.name,
            imageUrl: employee.imageUrl
          }
        });
      } else {
        await tx.employee.create({
          data: {
            name: employee.name,
            imageUrl: employee.imageUrl,
            establishmentID: id
          }
        });
      }
    }

    const removedServicesFilter =
      submittedServiceIds.length > 0
        ? {
            establishmentID: id,
            id: { notIn: submittedServiceIds },
            bookings: { none: {} }
          }
        : { establishmentID: id, bookings: { none: {} } };

    await tx.service.deleteMany({ where: removedServicesFilter });

    for (const service of services) {
      if (service.id) {
        await tx.service.updateMany({
          where: { id: service.id, establishmentID: id },
          data: {
            name: service.name,
            description: service.description,
            price: service.price,
            durationMinutes: service.durationMinutes,
            imageUrl: service.imageUrl
          }
        });
      } else {
        await tx.service.create({
          data: {
            name: service.name,
            description: service.description,
            price: service.price,
            durationMinutes: service.durationMinutes,
            imageUrl: service.imageUrl,
            establishmentID: id
          }
        });
      }
    }
  });

  revalidatePath('/dashboard/establishments');
  revalidatePath('/');
  revalidatePath(`/establishments/${id}`);
  revalidatePath('/dashboard/reports');
};
