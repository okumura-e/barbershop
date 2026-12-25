'use client';

import { SerializedBooking } from '../_lib/serialize';
import { formatCurrency, getInitials } from '../_lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Badge } from './ui/badge';
import { Card, CardContent } from './ui/card';
import { format } from 'date-fns';
import { clientStatusView } from '../_lib/booking-status';
import { cn } from '../_lib/utils';
import { ptBR } from 'date-fns/locale';
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger
} from './ui/sheet';
import Image from 'next/image';
import { Button } from './ui/button';
import { cancelBooking } from '../_actions/cancel-booking';
import { toast } from 'sonner';
import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger
} from './ui/alert-dialog';

interface BookingItemProps {
  booking: SerializedBooking;
}

const BookingItem = ({ booking }: BookingItemProps) => {
  const [isDeleteLoading, setIsDeleteLoading] = useState(false);
  const [sheetIsOpen, setSheetIsOpen] = useState(false);
  const statusView = clientStatusView(booking.status, new Date(booking.date));
  // Só reservas confirmadas e futuras podem ser canceladas
  const isBookingConfirmed = statusView.upcoming;

  const handleCancelClick = async () => {
    setIsDeleteLoading(true);
    try {
      await cancelBooking(booking.id);
      setSheetIsOpen(false);
      toast.success('Reserva cancelada com sucesso!');
    } catch (error) {
      console.error(error);
      toast.error('Não foi possível cancelar a reserva.');
    } finally {
      setIsDeleteLoading(false);
    }
  };

  return (
    <Sheet open={sheetIsOpen} onOpenChange={setSheetIsOpen}>
      <SheetTrigger asChild>
        <Card className="min-w-full cursor-pointer transition-colors hover:bg-secondary/40">
          <CardContent className="p-0 flex">
            <div className="flex flex-col gap-2 py-5 pl-5 flex-[3]">
              <Badge className={cn('w-fit hover:bg-inherit', statusView.className)}>
                {statusView.label}
              </Badge>
              <h2 className="font-bold">{booking.service.name}</h2>

              <div className="flex items-center gap-2">
                <Avatar className="h-6 w-6">
                  <AvatarImage src={booking.establishment.imageUrl} />
                  <AvatarFallback>
                    {getInitials(booking.establishment.name)}
                  </AvatarFallback>
                </Avatar>

                <h3 className="text-sm">{booking.establishment.name}</h3>
              </div>

              <div className="flex items-center gap-2 text-xs text-gray-400">
                <Avatar className="h-5 w-5">
                  {booking.employee.imageUrl && (
                    <AvatarImage
                      src={booking.employee.imageUrl}
                      className="object-cover"
                    />
                  )}
                  <AvatarFallback className="text-[9px]">
                    {getInitials(booking.employee.name)}
                  </AvatarFallback>
                </Avatar>
                com {booking.employee.name}
              </div>
            </div>

            <div className="flex flex-col flex-1 items-center justify-center border-l border-solid border-secondary">
              <p className="text-sm capitalize">
                {format(booking.date, 'MMMM', {
                  locale: ptBR
                })}
              </p>
              <p className="text-2xl">{format(booking.date, 'dd')}</p>
              <p className="text-sm">{format(booking.date, 'HH:mm')}</p>
            </div>
          </CardContent>
        </Card>
      </SheetTrigger>

      <SheetContent className="px-0">
        <SheetHeader className="px-5 text-left pb-6 border-b border-solid border-secondary">
          <SheetTitle>Informações da reserva</SheetTitle>
        </SheetHeader>

        <div className="px-5">
          <div className="relative h-[180px] w-full mt-6">
            <Image
              src="/barbershop-map.png"
              alt={booking.establishment.name}
              fill
            />

            <div className="w-full absolute bottom-4 left-0 px-5">
              <Card>
                <CardContent className="flex p-3 gap-2">
                  <Avatar>
                    <AvatarImage src={booking.establishment.imageUrl} />
                  </Avatar>

                  <div>
                    <h2 className="font-bold">{booking.establishment.name}</h2>
                    <h3 className="text-xs overflow-hidden text-nowrap text-ellipsis">
                      {booking.establishment.address}
                    </h3>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
          <Badge className={cn('w-fit mb-3 mt-6 hover:bg-inherit', statusView.className)}>
            {statusView.label}
          </Badge>

          <Card>
            <CardContent className="flex flex-col p-3 gap-3">
              <div className="flex justify-between">
                <h2 className="font-bold">{booking.service.name}</h2>
                <h3 className="font-bold text-sm">
                  {formatCurrency(booking.price)}
                </h3>
              </div>

              <div className="flex justify-between">
                <h3 className="text-gray-400 text-sm">Data</h3>
                <h4 className="text-sm ">
                  {format(booking.date, "dd 'de' MMMM", {
                    locale: ptBR
                  })}
                </h4>
              </div>

              <div className="flex justify-between">
                <h3 className="text-gray-400 text-sm">Horário</h3>
                <h4 className="text-sm ">{format(booking.date, 'HH:mm')}</h4>
              </div>
              <div className="flex justify-between">
                <h3 className="text-gray-400 text-sm">Profissional</h3>
                <h4 className="text-sm ">{booking.employee.name}</h4>
              </div>
              <div className="flex justify-between">
                <h3 className="text-gray-400 text-sm">Barbearia</h3>
                <h4 className="text-sm ">{booking.establishment.name}</h4>
              </div>
            </CardContent>
          </Card>

          <SheetFooter className="flex flex-row gap-3 mt-6">
            <SheetClose asChild>
              <Button className="w-full" variant="secondary">
                Voltar
              </Button>
            </SheetClose>

            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  className="w-full"
                  variant="destructive"
                  disabled={!isBookingConfirmed || isDeleteLoading}
                >
                  Cancelar Reserva
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent className="w-[90%]">
                <AlertDialogHeader>
                  <AlertDialogTitle>Cancelar Reserva</AlertDialogTitle>
                  <AlertDialogDescription>
                    Tem certeza que deseja cancelar esse agendamento?
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter className="flex-row items-center justify-center gap-3">
                  <AlertDialogCancel className="w-full m-0">
                    Voltar
                  </AlertDialogCancel>
                  <AlertDialogAction
                    className="w-full"
                    onClick={handleCancelClick}
                    disabled={isDeleteLoading}
                  >
                    {isDeleteLoading && (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    )}
                    Confirmar
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </SheetFooter>
        </div>
      </SheetContent>
    </Sheet>
  );
};
export default BookingItem;