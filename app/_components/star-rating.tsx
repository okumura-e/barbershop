import { cn } from '../_lib/utils';
import { StarIcon } from 'lucide-react';

interface StarRatingProps {
  value: number;
  size?: number;
  className?: string;
}

/** Estrelas só para exibir (meia estrela arredonda para a mais próxima). */
const StarRating = ({ value, size = 14, className }: StarRatingProps) => {
  const rounded = Math.round(value);
  return (
    <div
      className={cn('flex items-center gap-0.5', className)}
      role="img"
      aria-label={`${value.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} de 5 estrelas`}
    >
      {[1, 2, 3, 4, 5].map(star => (
        <StarIcon
          key={star}
          size={size}
          className={cn(
            star <= rounded ? 'fill-primary text-primary' : 'text-gray-600'
          )}
        />
      ))}
    </div>
  );
};

export default StarRating;
