import {
  Avatar,
  AvatarFallback,
  AvatarImage
} from '@/app/_components/ui/avatar';
import { Badge } from '@/app/_components/ui/badge';
import { Card, CardContent } from '@/app/_components/ui/card';
import { cn, formatCurrency, getInitials } from '@/app/_lib/utils';
import {
  BOOKING_STATUS_LABELS,
  BOOKING_STATUS_STYLES,
  isCanceledStatus
} from '@/app/_lib/booking-status';
import BookingStatusActions from './booking-status-actions';
import { Prisma } from '@prisma/client';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { PhoneIcon, ScissorsIcon, StoreIcon } from 'lucide-react';
import ChangeServiceDialog, { ServiceOption } from './change-service-dialog';
import { db } from '@/app/_lib/prisma';
import { formatDuration } from '@/app/_lib/schedule';

export const ownerBookingInclude = {
  user: { select: { id: true, name: true, email: true, image: true } },
  service: { select: { name: true, price: true } },
  employee: { select: { name: true, imageUrl: true } },
  establishment: { select: { name: true } }
} satisfies Prisma.BookingInclude;

export type OwnerBooking = Prisma.BookingGetPayload<{
  include: typeof ownerBookingInclude;
}>;

/** Serviços de cada estabelecimento, para a troca de serviço. */
export const getServiceOptionsByEstablishment = async (
  establishmentIds: string[]
) => {
  const services = await db.service.findMany({
    where: { establishmentID: { in: establishmentIds } },
    orderBy: { name: 'asc' },
    select: { id: true, name: true, price: true, durationMinutes: true, establishmentID: true }
  });
  const map = new Map<string, ServiceOption[]>();
  for (const service of services) {
    const list = map.get(service.establishmentID) ?? [];
    list.push({
      id: service.id,
      name: service.name,
      price: Number(service.price),
      durationMinutes: service.durationMinutes
    });
    map.set(service.establishmentID, list);
  }
  return map;
};

interface OwnerBookingItemProps {
  booking: OwnerBooking;
  showEstablishment?: boolean;
  /** Sem a lista, o botão de trocar serviço não aparece */
  services?: ServiceOption[];
}

/** Linha de agendamento vista pelo dono: quem é o cliente e com quem marcou. */
/** Nome do cliente: conta do site ou cliente registrado pelo dono. */
export const bookingClientName = (booking: Pick<OwnerBooking, 'user' | 'guestName'>) =>
  booking.user?.name ?? booking.user?.email ?? booking.guestName ?? 'Cliente';

const OwnerBookingItem = ({
  booking,
  showEstablishment = false,
  services
}: OwnerBookingItemProps) => {
  const canceled = isCanceledStatus(booking.status);
  const clientName = bookingClientName(booking);

  return (
    <Card data-testid="owner-booking" className={cn(canceled && 'opacity-60')}>
      <CardContent className="flex items-center gap-4 p-4">
        <div className="flex w-14 shrink-0 flex-col items-center rounded-lg bg-secondary py-2">
          <span className="text-lg font-bold leading-none">
            {format(booking.date, 'HH:mm')}
          </span>
          <span className="mt-1 text-[11px] uppercase text-gray-400">
            {format(booking.date, 'dd MMM', { locale: ptBR })}
          </span>
        </div>

        <Avatar className="h-11 w-11">
          {booking.user?.image && (
            <AvatarImage
              src={booking.user.image}
              alt={clientName}
              className="object-cover"
              referrerPolicy="no-referrer"
            />
          )}
          <AvatarFallback>{getInitials(clientName)}</AvatarFallback>
        </Avatar>

        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex items-center gap-2">
            <p className={cn('truncate font-bold', canceled && 'line-through')}>
              {clientName}
            </p>
            <Badge
              className={cn(
                'shrink-0 whitespace-nowrap hover:bg-inherit',
                BOOKING_STATUS_STYLES[booking.status]
              )}
            >
              {BOOKING_STATUS_LABELS[booking.status]}
            </Badge>
          </div>
          {booking.user?.email && (
            <p className="truncate text-xs text-gray-400">
              {booking.user.email}
            </p>
          )}
          {booking.source === 'ESTABLISHMENT' && (
            <p className="flex items-center gap-2 text-xs text-gray-400">
              <span className="flex items-center gap-1">
                <StoreIcon size={12} /> Registrado pela barbearia
              </span>
              {booking.guestPhone && (
                <span className="flex items-center gap-1">
                  <PhoneIcon size={12} /> {booking.guestPhone}
                </span>
              )}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-300">
            <span className="flex items-center gap-1">
              <ScissorsIcon size={12} className="text-primary" />
              {booking.service.name} · {formatCurrency(Number(booking.price))} ·{' '}
              {formatDuration(booking.durationMinutes)} (até{' '}
              {format(new Date(booking.date.getTime() + booking.durationMinutes * 60_000), 'HH:mm')})
            </span>
            <span className="flex items-center gap-1">
              <Avatar className="h-4 w-4">
                {booking.employee.imageUrl && (
                  <AvatarImage
                    src={booking.employee.imageUrl}
                    alt={booking.employee.name}
                    className="object-cover"
                  />
                )}
                <AvatarFallback className="text-[8px]">
                  {getInitials(booking.employee.name)}
                </AvatarFallback>
              </Avatar>
              {booking.employee.name}
            </span>
            {showEstablishment && (
              <span className="text-gray-400">{booking.establishment.name}</span>
            )}
          </div>
          <div className="-ml-2 flex flex-wrap items-center gap-1">
            <BookingStatusActions
              bookingId={booking.id}
              clientName={clientName}
              status={booking.status}
              date={booking.date.toISOString()}
            />
            {!canceled && services && services.length > 1 && (
              <ChangeServiceDialog
                bookingId={booking.id}
                clientName={clientName}
                currentServiceId={booking.serviceId}
                currentPrice={Number(booking.price)}
                services={services}
              />
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default OwnerBookingItem;
