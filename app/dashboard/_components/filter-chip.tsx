import { cn } from '@/app/_lib/utils';
import Link from 'next/link';

export const FilterRow = ({ children }: { children: React.ReactNode }) => (
  <div className="flex gap-2 overflow-x-auto [&::-webkit-scrollbar]:hidden">
    {children}
  </div>
);

export const FilterChip = ({
  href,
  active,
  children
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) => (
  <Link
    href={href}
    aria-current={active ? 'true' : undefined}
    className={cn(
      'shrink-0 rounded-full border px-4 py-1.5 text-sm transition-colors',
      active
        ? 'border-primary bg-primary text-primary-foreground'
        : 'border-secondary hover:bg-secondary'
    )}
  >
    {children}
  </Link>
);
