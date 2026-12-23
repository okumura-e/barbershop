import { Employee, EmployeeTimeOff, Prisma, Service } from '@prisma/client';

// Prisma retorna price como Decimal, que não pode ser passado para
// Client Components. Estes helpers convertem para number.

export type SerializedService = Omit<Service, 'price'> & { price: number };

export type SerializedBooking = Omit<
  Prisma.BookingGetPayload<{
    include: { service: true; establishment: true; employee: true };
  }>,
  'service' | 'price'
> & { service: SerializedService; price: number };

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
  price: Number(booking.price),
  service: serializeService(booking.service)
});

/** Profissional como a tela de reserva precisa: só o que é público. */
export interface BookingEmployee {
  id: string;
  name: string;
  imageUrl: string | null;
  offWeekdays: number[];
  /** Folgas futuras (yyyy-MM-dd) */
  timeOffDates: string[];
}

export const toBookingEmployee = (
  employee: Employee & { timeOffs: Pick<EmployeeTimeOff, 'date'>[] }
): BookingEmployee => ({
  id: employee.id,
  name: employee.name,
  imageUrl: employee.imageUrl,
  offWeekdays: employee.offWeekdays,
  timeOffDates: employee.timeOffs.map(timeOff => timeOff.date)
});
