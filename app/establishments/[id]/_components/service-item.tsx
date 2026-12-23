'use client';

import { Button } from '@/app/_components/ui/button';
import { Calendar } from '@/app/_components/ui/calendar';
import { Card, CardContent } from '@/app/_components/ui/card';
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger
} from '@/app/_components/ui/sheet';
import {
  Avatar,
  AvatarFallback,
  AvatarImage
} from '@/app/_components/ui/avatar';
import { SerializedService } from '@/app/_lib/serialize';
import { cn, formatCurrency, isUnoptimizedImage } from '@/app/_lib/utils';
import { Establishment } from '@prisma/client';
import { format, isPast, setHours, setMinutes, startOfDay } from 'date-fns';
import { BookingEmployee } from '@/app/_lib/serialize';
import {
  calendarDateToKey,
  getUnavailableReason
} from '@/app/_lib/schedule';
import { ptBR } from 'date-fns/locale';
import { Loader2, ScissorsIcon } from 'lucide-react';
import { signIn } from 'next-auth/react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { getDayBookings } from '../_actions/get-day-bookings';
import { saveBooking } from '../_actions/save-booking';
import { generateDayTimeList } from '../_helpers/houres';

interface ServiceItemProps {
  establishment: Establishment;
  service: SerializedService;
  employees: BookingEmployee[];
  isAuthenticated: boolean;
}

const toDateWithTime = (date: Date, time: string) => {
  const [hours, minutes] = time.split(':').map(Number);
  return setMinutes(setHours(date, hours), minutes);
};

const SectionTitle = ({ children }: { children: React.ReactNode }) => (
  <h3 className="mb-3 text-xs font-bold uppercase text-gray-400">
    {children}
  </h3>
);

const ServiceItem = ({
  service,
  establishment,
  employees,
  isAuthenticated
}: ServiceItemProps) => {
  const router = useRouter();

  const defaultEmployee = employees.length === 1 ? employees[0] : undefined;
  const [employee, setEmployee] = useState<BookingEmployee | undefined>(
    defaultEmployee
  );
  const [date, setDate] = useState<Date | undefined>(undefined);
  const [hour, setHour] = useState<string | undefined>();
  const [submitIsLoading, setSubmitIsLoading] = useState(false);
  const [sheetIsOpen, setSheetIsOpen] = useState(false);
  const [bookedTimes, setBookedTimes] = useState<Date[]>([]);
  const [hoursAreLoading, setHoursAreLoading] = useState(false);

  const loadBookedTimes = useCallback(
    async (employeeId: string, day: Date) => {
      setHoursAreLoading(true);
      try {
        return await getDayBookings(employeeId, day);
      } finally {
        setHoursAreLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (!date || !employee) {
      setBookedTimes([]);
      return;
    }
    let ignore = false;
    loadBookedTimes(employee.id, date).then(times => {
      if (!ignore) setBookedTimes(times);
    });
    return () => {
      ignore = true;
    };
  }, [employee, date, loadBookedTimes]);

  const resetForm = () => {
    setHour(undefined);
    setDate(undefined);
    setEmployee(defaultEmployee);
  };

  const handleBookingClick = () => {
    if (!isAuthenticated) {
      return signIn('google');
    }
  };

  const handleEmployeeClick = (_employee: BookingEmployee) => {
    setEmployee(_employee);
    setHour(undefined);
  };

  const handleDateClick = (_date: Date | undefined) => {
    setDate(_date);
    setHour(undefined);
  };

  const handleBookingSubmit = async () => {
    if (!hour || !date || !employee) return;
    setSubmitIsLoading(true);

    const newDate = toDateWithTime(date, hour);

    try {
      const result = await saveBooking({
        employeeId: employee.id,
        serviceId: service.id,
        establishmentId: establishment.id,
        date: newDate
      });

      if (!result.ok) {
        toast.error(result.error);
        // Alguém pode ter reservado este horário: atualiza a lista
        setHour(undefined);
        setBookedTimes(await loadBookedTimes(employee.id, date));
        return;
      }

      setSheetIsOpen(false);
      resetForm();
      toast.success('Reserva realizada com sucesso!', {
        description: `${format(newDate, "dd 'de' MMMM 'às' HH':'mm", {
          locale: ptBR
        })} com ${employee.name}.`,
        action: {
          label: 'Visualizar',
          onClick: () => router.push('/bookings')
        }
      });
    } catch (error) {
      console.error(error);
      toast.error('Erro ao realizar a reserva. Tente novamente.');
    } finally {
      setSubmitIsLoading(false);
    }
  };

  const isEmployeeOffOn = (_employee: BookingEmployee, day: Date) =>
    getUnavailableReason(
      { active: true, ..._employee },
      calendarDateToKey(day)
    ) !== null;

  // Dias sem atendimento do profissional escolhido ficam bloqueados
  const today = startOfDay(new Date());
  const disabledDays = employee
    ? [{ before: today }, (day: Date) => isEmployeeOffOn(employee, day)]
    : [{ before: today }];

  // Todos os horários do dia, marcando os ocupados (em vez de escondê-los)
  const timeList = useMemo(() => {
    if (!date) return [];
    return generateDayTimeList(date).map(time => {
      const slot = toDateWithTime(date, time);
      const isBooked = bookedTimes.some(
        booked =>
          booked.getHours() === slot.getHours() &&
          booked.getMinutes() === slot.getMinutes()
      );
      return { time, available: !isBooked && !isPast(slot) };
    });
  }, [date, bookedTimes]);

  const availableCount = timeList.filter(slot => slot.available).length;

  return (
    <Card>
      <CardContent className="p-3">
        <div className="flex items-center gap-4">
          <div className="relative flex h-[110px] w-[110px] shrink-0 items-center justify-center rounded-lg bg-secondary">
            {service.imageUrl ? (
              <Image
                className="rounded-lg object-cover"
                src={service.imageUrl}
                unoptimized={isUnoptimizedImage(service.imageUrl)}
                alt={service.name}
                fill
                sizes="110px"
              />
            ) : (
              <ScissorsIcon className="text-gray-400" size={32} />
            )}
          </div>

          <div className="flex w-full flex-col">
            <h2 className="font-bold">{service.name}</h2>
            <p className="text-sm text-gray-400">{service.description}</p>

            <div className="mt-3 flex items-center justify-between">
              <p className="text-sm font-bold text-primary">
                {formatCurrency(service.price)}
              </p>
              <Sheet
                open={sheetIsOpen}
                onOpenChange={open => {
                  setSheetIsOpen(open);
                  if (!open) resetForm();
                }}
              >
                <SheetTrigger asChild>
                  <Button variant="secondary" onClick={handleBookingClick}>
                    Reservar
                  </Button>
                </SheetTrigger>

                <SheetContent className="overflow-y-auto p-0 [&::-webkit-scrollbar]:hidden">
                  <SheetHeader className="border-b border-solid border-secondary px-5 py-6 text-left">
                    <SheetTitle>Fazer Reserva</SheetTitle>
                    <p className="text-sm text-gray-400">
                      {service.name} · {establishment.name}
                    </p>
                  </SheetHeader>

                  {/* 1. Data */}
                  <div className="border-b border-solid border-secondary py-5">
                    <div className="px-5">
                      <SectionTitle>Data</SectionTitle>
                    </div>
                    <Calendar
                      mode="single"
                      selected={date}
                      onSelect={handleDateClick}
                      fromDate={today}
                      disabled={disabledDays}
                      locale={ptBR}
                      classNames={{ months: 'flex w-full', month: 'w-full space-y-4' }}
                      styles={{
                        head_cell: {
                          width: '100%',
                          textTransform: 'capitalize'
                        },
                        cell: { width: '100%' },
                        button: { width: '100%' },
                        nav_button_previous: { width: '32px', height: '32px' },
                        nav_button_next: { width: '32px', height: '32px' },
                        caption: { textTransform: 'capitalize' }
                      }}
                    />
                  </div>

                  {/* 2. Profissional */}
                  <div className="border-b border-solid border-secondary px-5 py-6">
                    <SectionTitle>Profissional</SectionTitle>
                    {employees.length === 0 ? (
                      <p className="text-sm text-gray-400">
                        Este estabelecimento ainda não tem profissionais
                        cadastrados.
                      </p>
                    ) : (
                      <div className="flex gap-3 overflow-x-auto pb-1 [&::-webkit-scrollbar]:hidden">
                        {employees.map(_employee => {
                          const selected = employee?.id === _employee.id;
                          // Com a data escolhida, quem não atende nela fica bloqueado
                          const off = date
                            ? isEmployeeOffOn(_employee, date)
                            : false;
                          return (
                            <button
                              type="button"
                              key={_employee.id}
                              aria-pressed={selected}
                              disabled={off}
                              title={off ? 'Não atende nesta data' : undefined}
                              onClick={() => handleEmployeeClick(_employee)}
                              className={cn(
                                'flex w-[96px] shrink-0 flex-col items-center gap-2 rounded-xl border p-3 transition-colors',
                                selected
                                  ? 'border-primary bg-primary/10'
                                  : 'border-secondary hover:bg-secondary',
                                off && 'cursor-not-allowed opacity-40 hover:bg-transparent'
                              )}
                            >
                              <Avatar
                                className={cn(
                                  'h-14 w-14',
                                  selected &&
                                    'ring-2 ring-primary ring-offset-2 ring-offset-background'
                                )}
                              >
                                <AvatarImage
                                  src={_employee.imageUrl ?? ''}
                                  alt={_employee.name}
                                  className="object-cover"
                                />
                                <AvatarFallback>
                                  {_employee.name.charAt(0).toUpperCase()}
                                </AvatarFallback>
                              </Avatar>
                              <span className="line-clamp-2 text-center text-xs font-medium">
                                {_employee.name}
                              </span>
                              {off && (
                                <span className="text-[10px] uppercase text-gray-400">
                                  Folga
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* 3. Horário */}
                  <div className="border-b border-solid border-secondary px-5 py-6">
                    <div className="flex items-center justify-between">
                      <SectionTitle>Horário</SectionTitle>
                      {hoursAreLoading && (
                        <Loader2 className="mb-3 h-4 w-4 animate-spin text-gray-400" />
                      )}
                    </div>

                    {!date || !employee ? (
                      <p className="text-sm text-gray-400">
                        {!date && !employee
                          ? 'Escolha uma data e um profissional para ver os horários.'
                          : !date
                            ? 'Escolha uma data para ver os horários.'
                            : 'Escolha um profissional para ver os horários.'}
                      </p>
                    ) : !hoursAreLoading && availableCount === 0 ? (
                      <p className="text-sm text-gray-400">
                        Nenhum horário disponível com {employee.name} nesta
                        data.
                      </p>
                    ) : (
                      <div className="flex gap-3 overflow-x-auto pb-1 [&::-webkit-scrollbar]:hidden">
                        {timeList.map(({ time, available }) => (
                          <Button
                            key={time}
                            variant={hour === time ? 'default' : 'outline'}
                            className={cn(
                              'rounded-full',
                              !available && 'line-through'
                            )}
                            aria-pressed={hour === time}
                            disabled={!available || hoursAreLoading}
                            title={available ? undefined : 'Horário ocupado'}
                            onClick={() => setHour(time)}
                          >
                            {time}
                          </Button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Resumo */}
                  <div className="px-5 py-6">
                    <Card>
                      <CardContent className="flex flex-col gap-3 p-3">
                        <div className="flex justify-between">
                          <span className="font-bold">{service.name}</span>
                          <span className="text-sm font-bold">
                            {formatCurrency(service.price)}
                          </span>
                        </div>

                        <SummaryRow
                          label="Data"
                          value={
                            date &&
                            format(date, "dd 'de' MMMM", { locale: ptBR })
                          }
                        />
                        <SummaryRow label="Profissional" value={employee?.name} />
                        <SummaryRow label="Horário" value={hour} />
                        <SummaryRow label="Barbearia" value={establishment.name} />
                      </CardContent>
                    </Card>
                  </div>

                  <SheetFooter className="px-5 pb-5">
                    <Button
                      className="w-full"
                      onClick={handleBookingSubmit}
                      disabled={!hour || !date || !employee || submitIsLoading}
                    >
                      {submitIsLoading && (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      )}
                      Confirmar reserva
                    </Button>
                  </SheetFooter>
                </SheetContent>
              </Sheet>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

const SummaryRow = ({ label, value }: { label: string; value?: string }) => (
  <div className="flex justify-between gap-3 text-sm">
    <span className="text-gray-400">{label}</span>
    <span className="text-right">{value ?? '—'}</span>
  </div>
);

export default ServiceItem;
