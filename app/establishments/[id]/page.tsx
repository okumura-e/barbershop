import {
  Avatar,
  AvatarFallback,
  AvatarImage
} from '@/app/_components/ui/avatar';
import { db } from '@/app/_lib/prisma';
import { getInitials } from '@/app/_lib/utils';
import { notFound } from 'next/navigation';
import EstablishmentInfo from './_components/establishment-info';
import ServiceItem from './_components/service-item';
import { getSession } from '@/app/_lib/auth';
import { serializeService, toBookingEmployee } from '@/app/_lib/serialize';
import { getRatingsByEstablishment } from '@/app/_lib/ratings';
import { EMPTY_RATING } from '@/app/_lib/rating-format';
import { lastBookableDateKey, toDateKey } from '@/app/_lib/schedule';
import ReviewsSection from './_components/reviews-section';

interface EstablishmentDetailsPageProps {
  params: Promise<{
    id?: string;
  }>;
}

const EstablishmentDetailsPage = async (props: EstablishmentDetailsPageProps) => {
  const params = await props.params;
  const session = await getSession();

  if (!params.id) {
    notFound();
  }

  // Só passa para o cliente o que ele precisa (sem dados do dono)
  const establishment = await db.establishment.findUnique({
    where: {
      id: params.id
    },
    include: {
      services: { orderBy: { name: 'asc' } },
      // Fechamentos da barbearia de hoje em diante
      closures: {
        where: { date: { gte: toDateKey(new Date()) } },
        select: { date: true }
      },
      // Desativados não aparecem para o cliente; só folgas de hoje em diante
      employees: {
        where: { active: true },
        orderBy: { name: 'asc' },
        include: {
          timeOffs: {
            where: { date: { gte: toDateKey(new Date()) } },
            select: { date: true }
          }
        }
      }
    }
  });

  if (!establishment) {
    notFound();
  }

  // Dias em que o cliente logado já tem reserva (em qualquer barbearia):
  // ficam bloqueados no calendário, porque vale 1 reserva por dia
  const myBookings = session?.user?.id
    ? await db.booking.findMany({
        where: {
          userId: session.user.id,
          slotActive: true,
          date: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
        },
        select: { date: true }
      })
    : [];
  const todayKey = toDateKey(new Date());
  const myBookedDates = Array.from(
    new Set(myBookings.map(booking => toDateKey(booking.date)))
  ).filter(key => key >= todayKey && key <= lastBookableDateKey());

  const rating =
    (await getRatingsByEstablishment([establishment.id])).get(
      establishment.id
    ) ?? EMPTY_RATING;
  const bookingEmployees = establishment.employees.map(toBookingEmployee);
  // Só os campos simples vão para o componente cliente (sem Decimal)
  const establishmentBase = {
    id: establishment.id,
    name: establishment.name,
    address: establishment.address,
    imageUrl: establishment.imageUrl,
    ownerId: establishment.ownerId,
    closedWeekdays: establishment.closedWeekdays,
    openingMinutes: establishment.openingMinutes,
    closingMinutes: establishment.closingMinutes
  };
  const shopAvailability = {
    closedWeekdays: establishment.closedWeekdays,
    closedDates: establishment.closures.map(closure => closure.date)
  };

  return (
    <div>
      <EstablishmentInfo establishment={establishmentBase} rating={rating} />

      {establishment.employees.length > 0 && (
        <div className="border-b border-solid border-secondary px-5 py-6">
          <h2 className="mb-3 text-xs font-bold uppercase text-gray-400">
            Profissionais
          </h2>
          <div className="flex gap-4 overflow-x-auto [&::-webkit-scrollbar]:hidden">
            {establishment.employees.map(employee => (
              <div
                key={employee.id}
                className="flex w-[80px] shrink-0 flex-col items-center gap-2"
              >
                <Avatar className="h-14 w-14">
                  {employee.imageUrl && (
                    <AvatarImage
                      src={employee.imageUrl}
                      alt={employee.name}
                      className="object-cover"
                    />
                  )}
                  <AvatarFallback>{getInitials(employee.name)}</AvatarFallback>
                </Avatar>
                <span className="line-clamp-2 text-center text-xs">
                  {employee.name}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="px-5 flex flex-col gap-4 py-6">
        <h2 className="text-xs font-bold uppercase text-gray-400">Serviços</h2>
        {establishment.services.map(service => (
          <ServiceItem
            key={service.id}
            service={serializeService(service)}
            employees={bookingEmployees}
            shop={shopAvailability}
            isAuthenticated={!!session?.user}
            myBookedDates={myBookedDates}
            establishment={establishmentBase}
          />
        ))}
      </div>

      <div className="border-t border-solid border-secondary">
        <ReviewsSection
          establishmentId={establishment.id}
          ownerId={establishment.ownerId}
          userId={session?.user?.id}
        />
      </div>
    </div>
  );
};
export default EstablishmentDetailsPage;