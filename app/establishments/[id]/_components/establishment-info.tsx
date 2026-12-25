'use client';

import { isUnoptimizedImage } from '@/app/_lib/utils';

import SideMenu from '@/app/_components/side-menu';
import { Button } from '@/app/_components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/app/_components/ui/sheet';
import { Establishment } from '@prisma/client';
import {
  RatingSummary,
  formatRating,
  formatReviewCount
} from '@/app/_lib/rating-format';
import { WEEKDAYS, formatShopHours } from '@/app/_lib/schedule';
import { ChevronLeftIcon, ClockIcon, MapPinIcon, MenuIcon, StarIcon } from 'lucide-react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';

interface EstablishmentInfoProps {
  establishment: Establishment;
  rating: RatingSummary;
}

const EstablishmentInfo = ({ establishment, rating }: EstablishmentInfoProps) => {
  const router = useRouter();
  const handleBackClick = () => {
    router.replace('/');
  };

  return (
    <div>
      <div className="h-[250px] w-full relative">
        <Button
          onClick={handleBackClick}
          size="icon"
          variant="outline"
          className="z-50 absolute top-4 left-4"
        >
          <ChevronLeftIcon />
        </Button>

        <Sheet>
          <SheetTrigger asChild>
            <Button
              size="icon"
              variant="outline"
              className="z-50 absolute top-4 right-4"
            >
              <MenuIcon />
            </Button>
          </SheetTrigger>

          <SheetContent className="p-0">
            <SideMenu />
          </SheetContent>
        </Sheet>

        <Image
          src={establishment.imageUrl}
              unoptimized={isUnoptimizedImage(establishment.imageUrl)}
          alt={establishment.name}
          style={{ objectFit: 'cover' }}
          className="opacity-75"
          fill
        />
      </div>

      <div className="px-5 pt-3 pb-6 border-b border-solid border-secondary">
        <h1 className="text-xl font-bold">{establishment.name}</h1>
        <div className="flex items-center gap-2 mt-2">
          <MapPinIcon className="text-primary" size={18} />
          <p className="text-sm">{establishment.address}</p>
        </div>
        <div className="flex items-center gap-2 mt-2">
          <ClockIcon className="text-primary" size={18} />
          <p className="text-sm">
            {formatShopHours(establishment)}
            {establishment.closedWeekdays.length > 0 && (
              <span className="text-gray-400">
                {' · Fecha '}
                {WEEKDAYS.filter(day => establishment.closedWeekdays.includes(day.value))
                  .map(day => day.short.toLowerCase())
                  .join(', ')}
              </span>
            )}
          </p>
        </div>

        <a href="#avaliacoes" className="flex items-center gap-2 mt-2 w-fit">
          <StarIcon
            className={rating.count ? 'fill-primary text-primary' : 'text-primary'}
            size={18}
          />
          <p className="text-sm">
            {rating.count
              ? `${formatRating(rating.average)} (${formatReviewCount(rating.count)})`
              : 'Sem avaliações ainda'}
          </p>
        </a>
      </div>
    </div>
  );
};
export default EstablishmentInfo;