import { formatCurrency } from '@/app/_lib/utils';

export interface MonthlyPoint {
  /** "2026-12" */
  key: string;
  /** "dez" */
  label: string;
  /** "dezembro de 2026" */
  fullLabel: string;
  count: number;
  revenue: number;
  current: boolean;
}

const CHART_HEIGHT = 160;

/** Escala "redonda" do eixo: 1, 2, 5, 10, 20, 50… acima do maior valor. */
const niceMax = (value: number) => {
  if (value <= 4) return 4;
  const magnitude = 10 ** Math.floor(Math.log10(value));
  const step = [1, 2, 2.5, 5, 10].find(s => s * magnitude >= value / 4)! * magnitude;
  return Math.ceil(value / step) * step;
};

const plural = (count: number) => (count === 1 ? '1 atendimento' : `${count} atendimentos`);

/**
 * Barras verticais com os atendimentos de cada mês. Server component: o
 * tooltip é CSS (hover e foco pelo teclado), e a tabela fica num <details>.
 */
const MonthlyChart = ({ points }: { points: MonthlyPoint[] }) => {
  const max = niceMax(Math.max(0, ...points.map(p => p.count)));
  const ticks = [0, max / 2, max];
  const peak = points.reduce((best, p) => (p.count > best.count ? p : best), points[0]);
  const current = points.find(p => p.current);
  const previous = points[points.length - 2];
  const total = points.reduce((sum, p) => sum + p.count, 0);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        {current && (
          <p>
            <span className="text-2xl font-bold">{current.count}</span>{' '}
            <span className="text-sm text-gray-400">este mês (até agora)</span>
          </p>
        )}
        {previous && (
          <p className="text-sm text-gray-400">
            {previous.fullLabel}: <span className="text-foreground">{previous.count}</span>
          </p>
        )}
      </div>

      {total === 0 ? (
        <p className="text-sm text-gray-400">Nenhum atendimento marcado nos últimos 12 meses.</p>
      ) : (
        <div className="flex gap-2">
          {/* Eixo Y */}
          <div
            className="relative w-6 shrink-0 text-right text-[10px] text-gray-400"
            style={{ height: CHART_HEIGHT }}
            aria-hidden
          >
            {ticks.map(tick => (
              <span
                key={tick}
                className="absolute right-0 leading-none"
                style={{ bottom: `${(tick / max) * 100}%`, transform: 'translateY(50%)' }}
              >
                {tick}
              </span>
            ))}
          </div>

          <div className="min-w-0 flex-1">
            {/* Área do gráfico com linhas de grade */}
            <div className="relative" style={{ height: CHART_HEIGHT }}>
              {ticks.map(tick => (
                <div
                  key={tick}
                  className={`absolute inset-x-0 border-t ${tick === 0 ? 'border-gray-600' : 'border-secondary'}`}
                  style={{ bottom: `${(tick / max) * 100}%` }}
                  aria-hidden
                />
              ))}
              <ol
                className="absolute inset-0 flex items-end gap-[2px]"
                aria-label="Atendimentos por mês"
              >
                {points.map(point => {
                  const heightPct = (point.count / max) * 100;
                  const showLabel =
                    point.count > 0 && (point.current || point.key === peak.key);
                  return (
                    <li
                      key={point.key}
                      tabIndex={0}
                      className="group relative flex h-full flex-1 items-end justify-center outline-none"
                      aria-label={`${point.fullLabel}: ${plural(point.count)}, ${formatCurrency(point.revenue)}`}
                    >
                      {/* Rótulo direto só no mês atual e no pico */}
                      {showLabel && (
                        <span
                          className="absolute text-[10px] font-bold text-foreground"
                          style={{ bottom: `calc(${heightPct}% + 2px)` }}
                          aria-hidden
                        >
                          {point.count}
                        </span>
                      )}
                      <div
                        className={`w-full max-w-7 rounded-t-[4px] bg-primary transition-opacity group-hover:opacity-80 group-focus-visible:opacity-80 ${
                          point.current ? 'opacity-60' : ''
                        }`}
                        style={{ height: `${heightPct}%`, minHeight: point.count > 0 ? 2 : 0 }}
                      />
                      {/* Tooltip */}
                      <div
                        role="tooltip"
                        className="pointer-events-none absolute bottom-full z-10 mb-1 hidden w-max rounded-md border border-secondary bg-background px-2 py-1 text-xs shadow-lg group-hover:block group-focus-visible:block"
                      >
                        <p className="font-bold first-letter:uppercase">{point.fullLabel}</p>
                        <p>{plural(point.count)}</p>
                        <p className="text-gray-400">{formatCurrency(point.revenue)} faturado</p>
                        {point.current && <p className="text-gray-400">mês em andamento</p>}
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>

            {/* Eixo X */}
            <div className="mt-1 flex gap-[2px]" aria-hidden>
              {points.map(point => (
                <span
                  key={point.key}
                  className={`flex-1 text-center text-[10px] ${
                    point.current ? 'font-bold text-foreground' : 'text-gray-400'
                  }`}
                >
                  {point.label}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      <p className="text-xs text-gray-400">
        Conta as reservas marcadas como &quot;Atendido&quot;. A barra mais apagada é o mês em
        andamento.
      </p>

      <details className="text-sm">
        <summary className="cursor-pointer text-xs text-primary">Ver tabela</summary>
        <table className="mt-2 w-full text-left text-xs">
          <thead className="text-gray-400">
            <tr>
              <th className="py-1 font-normal">Mês</th>
              <th className="py-1 text-right font-normal">Atendimentos</th>
              <th className="py-1 text-right font-normal">Faturado</th>
            </tr>
          </thead>
          <tbody>
            {[...points].reverse().map(point => (
              <tr key={point.key} className="border-t border-secondary">
                <td className="py-1 first-letter:uppercase">{point.fullLabel}</td>
                <td className="py-1 text-right">{point.count}</td>
                <td className="py-1 text-right">{formatCurrency(point.revenue)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
};

export default MonthlyChart;
