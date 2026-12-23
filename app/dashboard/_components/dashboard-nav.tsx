'use client';

import { cn } from '@/app/_lib/utils';
import {
  BarChart3Icon,
  CalendarDaysIcon,
  StoreIcon,
  UsersIcon
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const LINKS = [
  { href: '/dashboard/reports', label: 'Painel', icon: BarChart3Icon },
  { href: '/dashboard/bookings', label: 'Agendamentos', icon: CalendarDaysIcon },
  { href: '/dashboard/establishments', label: 'Estabelecimentos', icon: StoreIcon }
];

const ADMIN_LINKS = [
  { href: '/dashboard/users', label: 'Usuários', icon: UsersIcon }
];

const DashboardNav = ({ isAdmin = false }: { isAdmin?: boolean }) => {
  const pathname = usePathname();
  const links = isAdmin ? [...LINKS, ...ADMIN_LINKS] : LINKS;

  return (
    <nav
      aria-label="Área do dono"
      className="flex gap-2 overflow-x-auto border-b border-secondary px-5 py-3 [&::-webkit-scrollbar]:hidden"
    >
      {links.map(({ href, label, icon: Icon }) => {
        const active = pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors',
              active
                ? 'bg-primary/15 font-semibold text-primary'
                : 'text-gray-400 hover:bg-secondary hover:text-foreground'
            )}
          >
            <Icon size={16} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
};

export default DashboardNav;
