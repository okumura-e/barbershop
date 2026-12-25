import {
  managedEstablishmentsWhere,
  requireManagerPage
} from '@/app/_lib/permissions';
import { db } from '@/app/_lib/prisma';
import { Prisma } from '@prisma/client';
import { endOfDay, format, startOfDay } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { FilterChip, FilterRow } from '../_components/filter-chip';
import { CANCELED_STATUSES } from '@/app/_lib/booking-status';
import { Button } from '@/app/_components/ui/button';
import { PlusIcon } from 'lucide-react';
import Link from 'next/link';
import OwnerBookingItem, {
  getServiceOptionsByEstablishment,
  OwnerBooking,
  ownerBookingInclude
} from '../_components/owner-booking-item';

const VIEWS = {
  upcoming: 'Próximos',
  today: 'Hoje',
  pending: 'Pendentes',
  past: 'Anteriores',
  canceled: 'Cancelados'
} as const;

type ViewKey = keyof typeof VIEWS;

const PAGE_LIMIT = 200;

/**
 * Filtro de cada aba:
 * - Próximos: confirmados que ainda vão acontecer
 * - Hoje: tudo do dia, com qualquer status
 * - Pendentes: já passaram e ainda estão como confirmados (falta dar baixa)
 * - Anteriores: o que já passou e não foi cancelado
 * - Cancelados: pelo cliente ou pela barbearia
 */
const getViewFilter = (view: ViewKey): Prisma.BookingWhereInput => {
  const now = new Date();
  switch (view) {
    case 'upcoming':
      return { status: 'CONFIRMED', date: { gte: now } };
    case 'today':
      return { date: { gte: startOfDay(now), lte: endOfDay(now) } };
    case 'pending':
      return { status: 'CONFIRMED', date: { lt: now } };
    case 'past':
      return { slotActive: true, date: { lt: now } };
    case 'canceled':
      return { status: { in: [...CANCELED_STATUSES] } };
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

  const establishmentFilter = selectedEstablishment
    ? { id: selectedEstablishment.id }
    : scope;
  const [bookings, pendingCount] = await Promise.all([
    db.booking.findMany({
      where: { establishment: establishmentFilter, ...getViewFilter(view) },
      include: ownerBookingInclude,
      orderBy: {
        date: view === 'past' || view === 'pending' || view === 'canceled' ? 'desc' : 'asc'
      },
      take: PAGE_LIMIT
    }),
    db.booking.count({
      where: { establishment: establishmentFilter, ...getViewFilter('pending') }
    })
  ]);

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
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold">Agendamentos</h1>
          <p className="text-sm text-gray-400">
            Quem marcou horário nos seus estabelecimentos.
          </p>
        </div>
        {establishments.length > 0 && (
          <Button size="sm" asChild>
            <Link
              href={`/dashboard/bookings/new${
                selectedEstablishment ? `?establishment=${selectedEstablishment.id}` : ''
              }`}
            >
              <PlusIcon size={16} className="mr-1" />
              Novo
            </Link>
          </Button>
        )}
      </div>

      {pendingCount > 0 && view !== 'pending' && (
        <Link
          href={buildHref({ view: 'pending' })}
          className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-300"
        >
          {pendingCount === 1
            ? '1 atendimento já passou e ainda não teve baixa.'
            : `${pendingCount} atendimentos já passaram e ainda não tiveram baixa.`}{' '}
          <span className="font-bold underline">Marcar agora</span>
        </Link>
      )}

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
                  {key === 'pending' && pendingCount > 0 && ` (${pendingCount})`}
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
              {view === 'pending'
                ? 'Tudo em dia: nenhum atendimento sem baixa.'
                : `Nenhum agendamento ${view === 'today' ? 'para hoje' : 'por aqui'}.`}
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
