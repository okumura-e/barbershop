'use client';

import { isUnoptimizedImage } from '@/app/_lib/utils';

import { Badge } from '@/app/_components/ui/badge';
import { Button } from '@/app/_components/ui/button';
import { Card, CardContent } from '@/app/_components/ui/card';
import { Establishment } from '@prisma/client';
import { EMPTY_RATING, RatingSummary, formatRating } from '@/app/_lib/rating-format';
import { StarIcon } from 'lucide-react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';

interface EstablishmentItemProps {
  establishment: Establishment;
  rating?: RatingSummary;
}

const EstablishmentItem = ({
  establishment,
  rating = EMPTY_RATING
}: EstablishmentItemProps) => {
  const router = useRouter();

  const handleBookingClick = () => {
    router.push(`/establishments/${establishment.id}`);
  };

  return (
    <Card className="min-w-full max-w-full rounded-2xl">
      <CardContent className="p-1 pb-0">
        <div className="p-1 w-full h-[159px] relative">
          <div className="absolute top-1 left-1 z-50 ">
            <Badge
              variant="secondary"
              className="opacity-90 flex items-center justify-center gap-1"
            >
              <StarIcon
                size={12}
                className={rating.count ? 'fill-primary text-primary' : 'text-primary'}
              />
              <span className="text-xs">{formatRating(rating.average)}</span>
            </Badge>
          </div>

          <Image
            src={establishment.imageUrl}
            unoptimized={isUnoptimizedImage(establishment.imageUrl)}
            width={0}
            height={0}
            sizes="100vw"
            alt={establishment.name}
            className="h-[159px] rounded-2xl"
            style={{ objectFit: 'cover' }}
            fill
          />
        </div>

        <div className="px-3 pb-3">
          <h2 className="font-bold mt-2 overflow-hidden text-ellipsis text-nowrap">
            {establishment.name}
          </h2>
          <p className="text-sm text-gray-400 overflow-hidden text-ellipsis text-nowrap">
            {establishment.address}
          </p>
          <Button
            className="w-full mt-3"
            variant="secondary"
            onClick={handleBookingClick}
          >
            Reservar
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
export default EstablishmentItem;