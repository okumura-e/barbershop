import Header from '../_components/header';
import { redirect } from 'next/navigation';
import { db } from '../_lib/prisma';
import BookingItem from '../_components/booking-item';
import { getSession } from '../_lib/auth';
import { serializeBooking } from '../_lib/serialize';

const BookingsPage = async () => {
  const session = await getSession();

  if (!session?.user) redirect('/');

  const [confirmedBookings, finishedBookings] = await Promise.all([
    db.booking.findMany({
      where: {
        userId: session.user.id,
        status: 'CONFIRMED',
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
    }),
    // Histórico: o que já passou e o que foi cancelado
    db.booking.findMany({
      where: {
        userId: session.user.id,
        OR: [{ date: { lt: new Date() } }, { status: { not: 'CONFIRMED' } }]
      },
      orderBy: { date: 'desc' },
      include: {
        service: true,
        establishment: true,
        employee: true
      }
    })
  ]);

  return (
    <>
      <Header />
      <div className="px-5 py-6">
        <h1 className="text-xl font-bold">Agendamentos</h1>
        {confirmedBookings.length > 0 && (
          <>
            <h2 className="text-gray-400 uppercase text-sm mt-6 mb-3">
              Confirmados
            </h2>
            <div className="flex flex-col gap-3">
              {confirmedBookings.map(booking => (
                <BookingItem key={booking.id} booking={serializeBooking(booking)} />
              ))}
            </div>
          </>
        )}

        {finishedBookings.length > 0 && (
          <>
            <h2 className="text-gray-400 uppercase text-sm mt-6 mb-3">
              Histórico
            </h2>
            <div className="flex flex-col gap-3">
              {finishedBookings.map(booking => (
                <BookingItem key={booking.id} booking={serializeBooking(booking)} />
              ))}
            </div>
          </>
        )}
      </div>
    </>
  );
};
export default BookingsPage;