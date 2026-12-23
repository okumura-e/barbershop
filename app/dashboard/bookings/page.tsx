import {
  managedEstablishmentsWhere,
  requireManagerPage
} from '@/app/_lib/permissions';
import { db } from '@/app/_lib/prisma';
import { Prisma } from '@prisma/client';
import { endOfDay, format, startOfDay } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { FilterChip, FilterRow } from '../_components/filter-chip';
import OwnerBookingItem, {
  getServiceOptionsByEstablishment,
  OwnerBooking,
  ownerBookingInclude
} from '../_components/owner-booking-item';

const VIEWS = {
  upcoming: 'Próximos',
  today: 'Hoje',
  past: 'Anteriores'
} as const;

type ViewKey = keyof typeof VIEWS;

const PAGE_LIMIT = 200;

const getDateFilter = (view: ViewKey): Prisma.DateTimeFilter => {
  const now = new Date();
  switch (view) {
    case 'today':
      return { gte: startOfDay(now), lte: endOfDay(now) };
    case 'past':
      return { lt: now };
    case 'upcoming':
      return { gte: now };
  }
};

interface OwnerBookingsPageProps {
  searchParams: Promise<{ view?: string; establishment?: string }>;
}

const OwnerBookingsPage = async (props: OwnerBookingsPageProps) => {
  const searchParams = await props.searchParams;
  const user = await requireManagerPage();
  const scope = managedEstablishmentsWhere(user);

  const view: ViewKey =
    searchParams.view && searchParams.view in VIEWS
      ? (searchParams.view as ViewKey)
      : 'upcoming';

  const establishments = await db.establishment.findMany({
    where: scope,
    orderBy: { name: 'asc' },
    select: { id: true, name: true }
  });

  // Só aceita um estabelecimento que pertença ao dono logado
  const selectedEstablishment = establishments.find(
    e => e.id === searchParams.establishment
  );

  const bookings = await db.booking.findMany({
    where: {
      establishment: selectedEstablishment
        ? { id: selectedEstablishment.id }
        : scope,
      date: getDateFilter(view)
    },
    include: ownerBookingInclude,
    orderBy: { date: view === 'past' ? 'desc' : 'asc' },
    take: PAGE_LIMIT
  });

  const servicesByEstablishment = await getServiceOptionsByEstablishment(
    establishments.map(e => e.id)
  );

  // Agrupa por dia para facilitar a leitura da agenda
  const groups = new Map<string, OwnerBooking[]>();
  for (const booking of bookings) {
    const key = format(booking.date, 'yyyy-MM-dd');
    groups.set(key, [...(groups.get(key) ?? []), booking]);
  }

  const buildHref = (params: { view?: string; establishment?: string }) => {
    const query = new URLSearchParams();
    const nextView = params.view ?? view;
    const nextEstablishment =
      'establishment' in params
        ? params.establishment
        : selectedEstablishment?.id;
    if (nextView !== 'upcoming') query.set('view', nextView);
    if (nextEstablishment) query.set('establishment', nextEstablishment);
    const qs = query.toString();
    return `/dashboard/bookings${qs ? `?${qs}` : ''}`;
  };

  return (
    <div className="flex flex-col gap-6 px-5 py-6">
      <div>
        <h1 className="text-xl font-bold">Agendamentos</h1>
        <p className="text-sm text-gray-400">
          Quem marcou horário nos seus estabelecimentos.
        </p>
      </div>

      {establishments.length === 0 ? (
        <p className="text-sm text-gray-400">
          Cadastre um estabelecimento para receber agendamentos.
        </p>
      ) : (
        <>
          <div className="flex flex-col gap-3">
            <FilterRow>
              {(Object.keys(VIEWS) as ViewKey[]).map(key => (
                <FilterChip
                  key={key}
                  href={buildHref({ view: key })}
                  active={view === key}
                >
                  {VIEWS[key]}
                </FilterChip>
              ))}
            </FilterRow>
            {establishments.length > 1 && (
              <FilterRow>
                <FilterChip
                  href={buildHref({ establishment: undefined })}
                  active={!selectedEstablishment}
                >
                  Todos
                </FilterChip>
                {establishments.map(e => (
                  <FilterChip
                    key={e.id}
                    href={buildHref({ establishment: e.id })}
                    active={selectedEstablishment?.id === e.id}
                  >
                    {e.name}
                  </FilterChip>
                ))}
              </FilterRow>
            )}
          </div>

          {bookings.length === 0 ? (
            <p className="text-sm text-gray-400">
              Nenhum agendamento {view === 'today' ? 'para hoje' : 'por aqui'}.
            </p>
          ) : (
            <div className="flex flex-col gap-6">
              {Array.from(groups.entries()).map(([day, dayBookings]) => (
                <section key={day}>
                  <h2 className="mb-3 text-sm font-bold text-gray-400 first-letter:uppercase">
                    {format(dayBookings[0].date, "EEEE, dd 'de' MMMM", {
                      locale: ptBR
                    })}
                    <span className="ml-2 font-normal">
                      · {dayBookings.length}{' '}
                      {dayBookings.length === 1 ? 'agendamento' : 'agendamentos'}
                    </span>
                  </h2>
                  <div className="flex flex-col gap-3">
                    {dayBookings.map(booking => (
                      <OwnerBookingItem
                        key={booking.id}
                        booking={booking}
                        showEstablishment={!selectedEstablishment}
                        services={servicesByEstablishment.get(
                          booking.establishmentId
                        )}
                      />
                    ))}
                  </div>
                </section>
              ))}
              {bookings.length === PAGE_LIMIT && (
                <p className="text-xs text-gray-400">
                  Mostrando os {PAGE_LIMIT} primeiros resultados.
                </p>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default OwnerBookingsPage;
