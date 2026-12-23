import { Avatar, AvatarFallback, AvatarImage } from '@/app/_components/ui/avatar';
import { Card, CardContent } from '@/app/_components/ui/card';
import {
  managedEstablishmentsWhere,
  requireManagerPage
} from '@/app/_lib/permissions';
import { db } from '@/app/_lib/prisma';
import { formatCurrency } from '@/app/_lib/utils';
import { FilterChip, FilterRow } from '../_components/filter-chip';
import OwnerBookingItem, {
  getServiceOptionsByEstablishment,
  ownerBookingInclude
} from '../_components/owner-booking-item';
import {
  endOfMonth,
  startOfDay,
  startOfMonth,
  subDays,
  subMonths
} from 'date-fns';
import Link from 'next/link';

const PERIODS = {
  month: { label: 'Este mês' },
  'last-month': { label: 'Mês passado' },
  '30d': { label: 'Últimos 30 dias' },
  all: { label: 'Tudo' }
} as const;

type PeriodKey = keyof typeof PERIODS;

const getPeriodRange = (period: PeriodKey) => {
  const now = new Date();
  switch (period) {
    case 'month':
      return { gte: startOfMonth(now), lte: endOfMonth(now) };
    case 'last-month': {
      const lastMonth = subMonths(now, 1);
      return { gte: startOfMonth(lastMonth), lte: endOfMonth(lastMonth) };
    }
    case '30d':
      return { gte: startOfDay(subDays(now, 30)), lte: now };
    case 'all':
      return undefined;
  }
};

interface ReportsPageProps {
  searchParams: Promise<{ period?: string; establishment?: string }>;
}

const ReportsPage = async (props: ReportsPageProps) => {
  const searchParams = await props.searchParams;
  const user = await requireManagerPage();
  const scope = managedEstablishmentsWhere(user);

  const period: PeriodKey =
    searchParams.period && searchParams.period in PERIODS
      ? (searchParams.period as PeriodKey)
      : 'month';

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

  const [bookings, employees, upcomingCount, nextBookings, servicesByEstablishment] = await Promise.all([
    db.booking.findMany({
      where: {
        establishment: establishmentFilter,
        date: getPeriodRange(period)
      },
      include: { service: true }
    }),
    db.employee.findMany({
      where: { establishment: establishmentFilter },
      include: { establishment: { select: { name: true } } },
      orderBy: { name: 'asc' }
    }),
    db.booking.count({
      where: {
        establishment: establishmentFilter,
        date: { gte: new Date() }
      }
    }),
    db.booking.findMany({
      where: {
        establishment: establishmentFilter,
        date: { gte: new Date() }
      },
      include: ownerBookingInclude,
      orderBy: { date: 'asc' },
      take: 5
    }),
    getServiceOptionsByEstablishment(establishments.map(e => e.id))
  ]);

  // Agregações
  const totalRevenue = bookings.reduce(
    (sum, booking) => sum + Number(booking.price),
    0
  );
  const averageTicket = bookings.length ? totalRevenue / bookings.length : 0;

  const employeeStats = employees
    .map(employee => {
      const employeeBookings = bookings.filter(
        b => b.employeeId === employee.id
      );
      return {
        employee,
        count: employeeBookings.length,
        revenue: employeeBookings.reduce(
          (sum, b) => sum + Number(b.price),
          0
        )
      };
    })
    .sort((a, b) => b.count - a.count);
  const maxEmployeeCount = Math.max(1, ...employeeStats.map(s => s.count));

  const serviceStatsMap = new Map<
    string,
    { name: string; count: number; revenue: number }
  >();
  for (const booking of bookings) {
    // Agrupa por nome: o mesmo serviço existe em cada estabelecimento
    const key = booking.service.name;
    const current = serviceStatsMap.get(key) ?? {
      name: key,
      count: 0,
      revenue: 0
    };
    current.count += 1;
    current.revenue += Number(booking.price);
    serviceStatsMap.set(key, current);
  }
  const serviceStats = Array.from(serviceStatsMap.values()).sort(
    (a, b) => b.count - a.count
  );
  const maxServiceCount = Math.max(1, ...serviceStats.map(s => s.count));

  const buildHref = (params: { period?: string; establishment?: string }) => {
    const query = new URLSearchParams();
    const nextPeriod = params.period ?? period;
    const nextEstablishment =
      'establishment' in params
        ? params.establishment
        : selectedEstablishment?.id;
    if (nextPeriod !== 'month') query.set('period', nextPeriod);
    if (nextEstablishment) query.set('establishment', nextEstablishment);
    const qs = query.toString();
    return `/dashboard/reports${qs ? `?${qs}` : ''}`;
  };

  const kpis = [
    { label: 'Agendamentos', value: String(bookings.length) },
    { label: 'Receita estimada', value: formatCurrency(totalRevenue) },
    { label: 'Ticket médio', value: formatCurrency(averageTicket) },
    { label: 'Próximos agendamentos', value: String(upcomingCount) }
  ];

  return (
    <>
      <div className="px-5 py-6 flex flex-col gap-6">
        <h1 className="text-xl font-bold">Painel</h1>

        {establishments.length === 0 ? (
          <p className="text-sm text-gray-400">
            Cadastre um estabelecimento para ver as métricas.
          </p>
        ) : (
          <>
            {/* Filtros */}
            <div className="flex flex-col gap-3">
              <FilterRow>
                {(Object.keys(PERIODS) as PeriodKey[]).map(key => (
                  <FilterChip
                    key={key}
                    href={buildHref({ period: key })}
                    active={period === key}
                  >
                    {PERIODS[key].label}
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

            {/* KPIs */}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {kpis.map(kpi => (
                <Card key={kpi.label}>
                  <CardContent className="p-4">
                    <p className="text-xs text-gray-400 uppercase">
                      {kpi.label}
                    </p>
                    <p className="mt-1 text-2xl font-bold">{kpi.value}</p>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Próximos agendamentos, com o cliente */}
            <section>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-gray-400 uppercase text-sm">
                  Próximos clientes
                </h2>
                <Link
                  href={`/dashboard/bookings${
                    selectedEstablishment
                      ? `?establishment=${selectedEstablishment.id}`
                      : ''
                  }`}
                  className="text-sm text-primary"
                >
                  Ver agenda
                </Link>
              </div>
              {nextBookings.length === 0 ? (
                <p className="text-sm text-gray-400">
                  Nenhum agendamento futuro.
                </p>
              ) : (
                <div className="flex flex-col gap-3">
                  {nextBookings.map(booking => (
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
              )}
            </section>

            {/* Por profissional */}
            <section>
              <h2 className="text-gray-400 uppercase text-sm mb-3">
                Agendamentos por profissional
              </h2>
              <Card>
                <CardContent className="p-4 flex flex-col gap-4">
                  {employeeStats.length === 0 && (
                    <p className="text-sm text-gray-400">
                      Nenhum profissional cadastrado.
                    </p>
                  )}
                  {employeeStats.map(({ employee, count, revenue }) => (
                    <div key={employee.id} className="flex items-center gap-3">
                      <Avatar className="h-9 w-9">
                        <AvatarImage src={employee.imageUrl ?? ''} />
                        <AvatarFallback>
                          {employee.name.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex min-w-0 flex-1 flex-col gap-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <p className="truncate text-sm font-bold">
                            {employee.name}
                            {!employee.active && (
                              <span className="ml-2 rounded-full bg-secondary px-2 py-0.5 text-[10px] font-normal uppercase text-gray-400">
                                Inativo
                              </span>
                            )}
                            {!selectedEstablishment && (
                              <span className="ml-2 font-normal text-gray-400">
                                {employee.establishment.name}
                              </span>
                            )}
                          </p>
                          <p className="shrink-0 text-sm">
                            <span className="font-bold">{count}</span>
                            <span className="text-gray-400">
                              {' '}
                              · {formatCurrency(revenue)}
                            </span>
                          </p>
                        </div>
                        <Bar value={count} max={maxEmployeeCount} />
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </section>

            {/* Por serviço */}
            <section>
              <h2 className="text-gray-400 uppercase text-sm mb-3">
                Serviços mais agendados
              </h2>
              <Card>
                <CardContent className="p-4 flex flex-col gap-4">
                  {serviceStats.length === 0 && (
                    <p className="text-sm text-gray-400">
                      Nenhum agendamento no período.
                    </p>
                  )}
                  {serviceStats.map(service => (
                    <div key={service.name} className="flex flex-col gap-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="truncate text-sm font-bold">
                          {service.name}
                        </p>
                        <p className="shrink-0 text-sm">
                          <span className="font-bold">{service.count}</span>
                          <span className="text-gray-400">
                            {' '}
                            · {formatCurrency(service.revenue)}
                          </span>
                        </p>
                      </div>
                      <Bar value={service.count} max={maxServiceCount} />
                    </div>
                  ))}
                </CardContent>
              </Card>
            </section>
          </>
        )}
      </div>
    </>
  );
};

const Bar = ({ value, max }: { value: number; max: number }) => (
  <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
    <div
      className="h-full rounded-full bg-primary"
      style={{ width: `${(value / max) * 100}%` }}
    />
  </div>
);

export default ReportsPage;
