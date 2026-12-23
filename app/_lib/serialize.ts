import { Prisma, Service } from '@prisma/client';

// Prisma retorna price como Decimal, que não pode ser passado para
// Client Components. Estes helpers convertem para number.

export type SerializedService = Omit<Service, 'price'> & { price: number };

export type SerializedBooking = Omit<
  Prisma.BookingGetPayload<{
    include: { service: true; establishment: true; employee: true };
  }>,
  'service'
> & { service: SerializedService };

export const serializeService = (service: Service): SerializedService => ({
  ...service,
  price: Number(service.price)
});

export const serializeBooking = (
  booking: Prisma.BookingGetPayload<{
    include: { service: true; establishment: true; employee: true };
  }>
): SerializedBooking => ({
  ...booking,
  service: serializeService(booking.service)
});
