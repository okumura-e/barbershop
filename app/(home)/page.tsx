import { format } from 'date-fns';
import Header from '../_components/header';
import { ptBR } from 'date-fns/locale/pt-BR';
import Search from './_components/search';
import BookingItem from '../_components/booking-item';
import EstablishmentItem from './_components/establishment-item';
import { db } from '../_lib/prisma';
import { getSession } from '../_lib/auth';
import { serializeBooking } from '../_lib/serialize';

export default async function Home() {
  const session = await getSession();

  const [establishments, confirmedBookings] =
    await Promise.all([
      db.establishment.findMany({}),
      session?.user
        ? db.booking.findMany({
            where: {
              userId: (session.user as any).id,
              date: {
                gte: new Date()
              }
            },
            orderBy: { date: 'asc' },
            include: {
              service: true,
              establishment: true,
              employee: true
            }
          })
        : Promise.resolve([])
    ]);

  // Mesma lista em outra ordem: evita uma segunda consulta ao banco
  const recommendedEstablishments = [...establishments].sort((a, b) =>
    a.id.localeCompare(b.id)
  );

  return (
    <>
      <Header />

      <div className="px-5 pt-5">
        <h2 className="text-xl font-bold">
          {session?.user
            ? `Olá, ${session.user.name?.split(' ')[0]}!`
            : 'Olá! Vamos agendar um corte hoje?'}
        </h2>
        <p className="text-sm text-gray-400 first-letter:uppercase">
          {format(new Date(), "EEEE',' d 'de' MMMM", { locale: ptBR })}
        </p>
      </div>

      <div className="px-5 mt-6">
        <Search />
      </div>

      <div className="mt-6">
        {confirmedBookings.length > 0 && (
          <>
            <h2 className="pl-5 text-xs mb-3 uppercase text-gray-400 font-bold">
              Agendamentos
            </h2>

            <div className="flex gap-3 overflow-x-auto [&::-webkit-scrollbar]:hidden px-5">
              {confirmedBookings.map(booking => (
                <BookingItem key={booking.id} booking={serializeBooking(booking)} />
              ))}
            </div>
          </>
        )}
      </div>

      <div className="mt-6">
        <h2 className="px-5 text-xs mb-3 uppercase text-gray-400 font-bold">
          Recomendados
        </h2>

        <div className="flex gap-4 px-5 overflow-x-auto [&::-webkit-scrollbar]:hidden">
          {establishments.map(establishment => (
            <div key={establishment.id} className="min-w-[167px] max-w-[167px]">
              <EstablishmentItem key={establishment.id} establishment={establishment} />
            </div>
          ))}
        </div>
      </div>

      <div className="mt-6 mb-[4.5rem]">
        <h2 className="px-5 text-xs mb-3 uppercase text-gray-400 font-bold">
          Populares
        </h2>
        <div className="flex gap-4 px-5 overflow-x-auto [&::-webkit-scrollbar]:hidden">
          {recommendedEstablishments.map(establishment => (
            <div key={establishment.id} className="min-w-[167px] max-w-[167px]">
              <EstablishmentItem key={establishment.id} establishment={establishment} />
            </div>
          ))}
        </div>
      </div>
    </>
  );
}