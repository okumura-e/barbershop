import { Avatar, AvatarFallback, AvatarImage } from '@/app/_components/ui/avatar';
import { Card, CardContent } from '@/app/_components/ui/card';
import {
  managedEstablishmentsWhere,
  requireManagerPage
} from '@/app/_lib/permissions';
import { db } from '@/app/_lib/prisma';
import { formatCurrency } from '@/app/_lib/utils';
import { isCanceledStatus } from '@/app/_lib/booking-status';
import { toDateKey } from '@/app/_lib/schedule';
import MonthlyChart, { MonthlyPoint } from './monthly-chart';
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

const MONTHS_IN_CHART = 12;

/** Os últimos 12 meses ("2026-01" … "2026-12"), no fuso da barbearia. */
const lastMonthKeys = (now: Date) => {
  const [year, month] = toDateKey(now).split('-').map(Number);
  return Array.from({ length: MONTHS_IN_CHART }, (_, index) => {
    const date = new Date(Date.UTC(year, month - 1 - (MONTHS_IN_CHART - 1 - index), 15));
    return date;
  });
};

const monthShort = new Intl.DateTimeFormat('pt-BR', { month: 'short', timeZone: 'UTC' });
const monthLong = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' });

/** Atendimentos (status Atendido) por mês, sem depender do filtro de período. */
const buildMonthlyPoints = (now: Date, bookings: { date: Date; price: unknown }[]) => {
  const months = lastMonthKeys(now);
  const points = new Map<string, MonthlyPoint>(
    months.map((date, index) => {
      const key = date.toISOString().slice(0, 7);
      return [
        key,
        {
          key,
          label: monthShort.format(date).replace('.', ''),
          fullLabel: monthLong.format(date),
          count: 0,
          revenue: 0,
          current: index === months.length - 1
        }
      ];
    })
  );
  for (const booking of bookings) {
    const point = points.get(toDateKey(booking.date).slice(0, 7));
    if (!point) continue;
    point.count += 1;
    point.revenue += Number(booking.price);
  }
  return Array.from(points.values());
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

  const now = new Date();
  const [periodBookings, employees, pendingCount, nextBookings, servicesByEstablishment, monthlyBookings] = await Promise.all([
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
    // Atendimentos que já passaram e ainda não tiveram baixa
    db.booking.count({
      where: {
        establishment: establishmentFilter,
        status: 'CONFIRMED',
        date: { lt: new Date() }
      }
    }),
    db.booking.findMany({
      where: {
        establishment: establishmentFilter,
        status: 'CONFIRMED',
        date: { gte: new Date() }
      },
      include: ownerBookingInclude,
      orderBy: { date: 'asc' },
      take: 5
    }),
    getServiceOptionsByEstablishment(establishments.map(e => e.id)),
    // Gráfico mensal: atendidos desde o começo do 1º mês (folga de 1 mês por causa do fuso)
    db.booking.findMany({
      where: {
        establishment: establishmentFilter,
        status: 'COMPLETED',
        date: { gte: subMonths(startOfMonth(now), MONTHS_IN_CHART) }
      },
      select: { date: true, price: true }
    })
  ]);
  const monthlyPoints = buildMonthlyPoints(now, monthlyBookings);

  // Agregações. Faturado = só o que foi marcado como atendido; previsto =
  // confirmados (ainda vão acontecer ou estão sem baixa).
  const sumPrice = (list: typeof periodBookings) =>
    list.reduce((sum, booking) => sum + Number(booking.price), 0);
  const completed = periodBookings.filter(b => b.status === 'COMPLETED');
  const confirmed = periodBookings.filter(b => b.status === 'CONFIRMED');
  const noShows = periodBookings.filter(b => b.status === 'NO_SHOW');
  const canceledCount = periodBookings.filter(b => isCanceledStatus(b.status)).length;
  // Rankings: agendamentos que não foram cancelados
  const bookings = periodBookings.filter(b => !isCanceledStatus(b.status));
  const totalRevenue = sumPrice(completed);
  const averageTicket = completed.length ? totalRevenue / completed.length : 0;
  const attendedOrMissed = completed.length + noShows.length;
  const noShowRate = attendedOrMissed ? noShows.length / attendedOrMissed : 0;

  const employeeStats = employees
    .map(employee => {
      const employeeBookings = bookings.filter(
        b => b.employeeId === employee.id
      );
      return {
        employee,
        count: employeeBookings.length,
        revenue: employeeBookings
          .filter(b => b.status === 'COMPLETED')
          .reduce((sum, b) => sum + Number(b.price), 0)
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
    if (booking.status === 'COMPLETED') current.revenue += Number(booking.price);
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

  const kpis: { label: string; value: string; hint?: string; href?: string }[] = [
    { label: 'Faturado', value: formatCurrency(totalRevenue), hint: completed.length === 1 ? '1 atendido' : `${completed.length} atendidos` },
    { label: 'Ticket médio', value: formatCurrency(averageTicket) },
    { label: 'Previsto', value: formatCurrency(sumPrice(confirmed)), hint: confirmed.length === 1 ? '1 confirmado' : `${confirmed.length} confirmados` },
    {
      label: 'Faltas',
      value: String(noShows.length),
      hint: attendedOrMissed ? `${Math.round(noShowRate * 100)}% dos atendimentos` : undefined
    },
    { label: 'Cancelados', value: String(canceledCount) },
    {
      label: 'Sem baixa',
      value: String(pendingCount),
      hint: pendingCount > 0 ? 'Marcar agora' : 'Tudo em dia',
      href: pendingCount > 0 ? '/dashboard/bookings?view=pending' : undefined
    }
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
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
              {kpis.map(kpi => {
                const card = (
                  <Card className={kpi.href ? 'border-amber-500/50 transition-colors hover:bg-secondary/40' : undefined}>
                    <CardContent className="p-4">
                      <p className="text-xs text-gray-400 uppercase">
                        {kpi.label}
                      </p>
                      <p className="mt-1 text-2xl font-bold">{kpi.value}</p>
                      {kpi.hint && (
                        <p className={kpi.href ? 'text-xs text-amber-300' : 'text-xs text-gray-400'}>
                          {kpi.hint}
                        </p>
                      )}
                    </CardContent>
                  </Card>
                );
                return kpi.href ? (
                  <Link key={kpi.label} href={kpi.href}>
                    {card}
                  </Link>
                ) : (
                  <div key={kpi.label}>{card}</div>
                );
              })}
            </div>
            <p className="-mt-3 text-xs text-gray-400">
              Faturado conta só os atendimentos marcados como &quot;Atendido&quot;.
            </p>

            {/* Atendimentos por mês */}
            <section>
              <h2 className="text-gray-400 uppercase text-sm mb-3">
                Atendimentos por mês
              </h2>
              <Card>
                <CardContent className="p-4">
                  <MonthlyChart points={monthlyPoints} />
                </CardContent>
              </Card>
            </section>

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
