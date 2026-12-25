import StarRating from '@/app/_components/star-rating';
import {
  Avatar,
  AvatarFallback,
  AvatarImage
} from '@/app/_components/ui/avatar';
import { db } from '@/app/_lib/prisma';
import { formatRating, formatReviewCount } from '@/app/_lib/rating-format';
import { getInitials } from '@/app/_lib/utils';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import ReviewForm from './review-form';

const LATEST_LIMIT = 20;

interface ReviewsSectionProps {
  establishmentId: string;
  ownerId: string;
  userId?: string;
}

const ReviewsSection = async ({
  establishmentId,
  ownerId,
  userId
}: ReviewsSectionProps) => {
  const [latest, distribution, mine, servedCount] = await Promise.all([
    db.review.findMany({
      where: { establishmentId },
      orderBy: { updatedAt: 'desc' },
      take: LATEST_LIMIT,
      include: { user: { select: { name: true, image: true } } }
    }),
    db.review.groupBy({
      by: ['rating'],
      where: { establishmentId },
      _count: { _all: true }
    }),
    userId
      ? db.review.findUnique({
          where: { userId_establishmentId: { userId, establishmentId } },
          select: { rating: true, comment: true }
        })
      : Promise.resolve(null),
    // Só quem já foi atendido aqui pode avaliar
    userId
      ? db.booking.count({ where: { userId, establishmentId, status: 'COMPLETED' } })
      : Promise.resolve(0)
  ]);

  const counts = new Map(distribution.map(d => [d.rating, d._count._all]));
  const total = distribution.reduce((sum, d) => sum + d._count._all, 0);
  const average = total
    ? distribution.reduce((sum, d) => sum + d.rating * d._count._all, 0) / total
    : null;

  return (
    <section id="avaliacoes" className="flex flex-col gap-4 px-5 py-6">
      <h2 className="text-xs font-bold uppercase text-gray-400">Avaliações</h2>

      <div className="flex items-center gap-6">
        <div className="flex flex-col items-center">
          <span className="text-4xl font-bold">{formatRating(average)}</span>
          <StarRating value={average ?? 0} />
          <span className="mt-1 text-xs text-gray-400">
            {formatReviewCount(total)}
          </span>
        </div>

        <div className="flex flex-1 flex-col gap-1">
          {[5, 4, 3, 2, 1].map(star => {
            const count = counts.get(star) ?? 0;
            return (
              <div key={star} className="flex items-center gap-2 text-xs">
                <span className="w-3 text-gray-400">{star}</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-secondary">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: total ? `${(count / total) * 100}%` : 0 }}
                  />
                </div>
                <span className="w-6 text-right text-gray-400">{count}</span>
              </div>
            );
          })}
        </div>
      </div>

      <ReviewForm
        // Recria o formulário quando a avaliação salva muda
        key={mine ? `${mine.rating}-${mine.comment}` : 'new'}
        establishmentId={establishmentId}
        isAuthenticated={Boolean(userId)}
        isOwner={userId === ownerId}
        canReview={servedCount > 0}
        current={mine ?? undefined}
      />

      {latest.length > 0 && (
        <ul className="flex flex-col gap-4">
          {latest.map(review => {
            const name = review.user.name ?? 'Cliente';
            return (
              <li key={review.id} className="flex gap-3">
                <Avatar className="h-9 w-9">
                  {review.user.image && (
                    <AvatarImage
                      src={review.user.image}
                      alt={name}
                      referrerPolicy="no-referrer"
                    />
                  )}
                  <AvatarFallback>{getInitials(name)}</AvatarFallback>
                </Avatar>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-bold">{name}</span>
                    <span className="shrink-0 text-xs text-gray-400">
                      {formatDistanceToNow(review.updatedAt, {
                        locale: ptBR,
                        addSuffix: true
                      })}
                    </span>
                  </div>
                  <StarRating value={review.rating} size={12} />
                  {review.comment && (
                    <p className="whitespace-pre-line break-words text-sm text-gray-300">
                      {review.comment}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};

export default ReviewsSection;
