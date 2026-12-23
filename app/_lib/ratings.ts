import 'server-only';
import { RatingSummary } from './rating-format';
import { db } from './prisma';

/** Média e quantidade de avaliações de vários estabelecimentos em 1 consulta. */
export const getRatingsByEstablishment = async (
  establishmentIds: string[]
): Promise<Map<string, RatingSummary>> => {
  if (establishmentIds.length === 0) return new Map();
  const groups = await db.review.groupBy({
    by: ['establishmentId'],
    where: { establishmentId: { in: establishmentIds } },
    _avg: { rating: true },
    _count: { _all: true }
  });
  return new Map(
    groups.map(group => [
      group.establishmentId,
      { average: group._avg.rating, count: group._count._all }
    ])
  );
};
