import {
  Avatar,
  AvatarFallback,
  AvatarImage
} from '@/app/_components/ui/avatar';
import { Badge } from '@/app/_components/ui/badge';
import { Card, CardContent } from '@/app/_components/ui/card';
import { formatCurrency, getInitials } from '@/app/_lib/utils';
import { Prisma } from '@prisma/client';
import { format, isPast } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { ScissorsIcon } from 'lucide-react';

export const ownerBookingInclude = {
  user: { select: { id: true, name: true, email: true, image: true } },
  service: { select: { name: true, price: true } },
  employee: { select: { name: true, imageUrl: true } },
  establishment: { select: { name: true } }
} satisfies Prisma.BookingInclude;

export type OwnerBooking = Prisma.BookingGetPayload<{
  include: typeof ownerBookingInclude;
}>;

interface OwnerBookingItemProps {
  booking: OwnerBooking;
  showEstablishment?: boolean;
}

/** Linha de agendamento vista pelo dono: quem é o cliente e com quem marcou. */
const OwnerBookingItem = ({
  booking,
  showEstablishment = false
}: OwnerBookingItemProps) => {
  const finished = isPast(booking.date);
  const clientName = booking.user.name ?? booking.user.email ?? 'Cliente';

  return (
    <Card data-testid="owner-booking">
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
          {booking.user.image && (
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
            <p className="truncate font-bold">{clientName}</p>
            <Badge
              variant={finished ? 'secondary' : 'default'}
              className="shrink-0"
            >
              {finished ? 'Finalizado' : 'Confirmado'}
            </Badge>
          </div>
          {booking.user.email && (
            <p className="truncate text-xs text-gray-400">
              {booking.user.email}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-300">
            <span className="flex items-center gap-1">
              <ScissorsIcon size={12} className="text-primary" />
              {booking.service.name} · {formatCurrency(Number(booking.service.price))}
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
        </div>
      </CardContent>
    </Card>
  );
};

export default OwnerBookingItem;
