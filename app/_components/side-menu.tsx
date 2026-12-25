'use client';

import {
  BarChart3Icon,
  CalendarDaysIcon,
  CalendarIcon,
  HomeIcon,
  LogInIcon,
  LogOutIcon,
  StoreIcon,
  UserIcon,
  UsersIcon
} from 'lucide-react';
import { SheetHeader, SheetTitle } from './ui/sheet';
import { signIn, signOut, useSession } from 'next-auth/react';
import { Avatar, AvatarImage } from './ui/avatar';
import { Button } from './ui/button';
import Link from 'next/link';
import LoginNotice from './legal/login-notice';

const SideMenu = () => {
  const { data } = useSession();
  const role = data?.user?.role;
  const isAdmin = role === 'ADMIN';
  const isManager = role === 'OWNER' || isAdmin;

  const handleLogoutClick = () => signOut();

  const handleLoginClick = () => signIn('google');

  return (
    <>
      <SheetHeader className="text-left border-b border-solid border-secondary p-5">
        <SheetTitle>Menu</SheetTitle>
      </SheetHeader>
      {data?.user ? (
        <div className="flex justify-between px-5 py-6 items-center">
          <div className="flex items-center gap-3">
            <Avatar>
              <AvatarImage src={data.user.image ?? ''} />
            </Avatar>

            <h2 className="font-bold">{data.user.name}</h2>
          </div>

          <Button
            variant="secondary"
            size="icon"
            aria-label="Sair"
            onClick={handleLogoutClick}
          >
            <LogOutIcon size={20} />
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-3 px-5 py-6">
          <div className="flex items-center gap-2">
            <UserIcon size={32} />
            <h2 className="font-bold">Olá, faça seu login</h2>
          </div>
          <Button
            variant="secondary"
            className="justify-start w-full"
            onClick={handleLoginClick}
          >
            <LogInIcon className="mr-2" size={18} />
            Fazer Login
          </Button>
          <LoginNotice />
        </div>
      )}
      <div className="flex flex-col gap-3 px-5">
        <Button variant="outline" className="justify-start" asChild>
          <Link href="/">
            <HomeIcon size={18} className="mr-2" />
            Início
          </Link>
        </Button>

        {data?.user && (
          <Button variant="outline" className="justify-start" asChild>
            <Link href="/bookings">
              <CalendarIcon size={18} className="mr-2" />
              Minhas reservas
            </Link>
          </Button>
        )}

        {data?.user && (
          <Button variant="outline" className="justify-start" asChild>
            <Link href="/account">
              <UserIcon size={18} className="mr-2" />
              Minha conta
            </Link>
          </Button>
        )}

        {/* Área do dono: só para OWNER e ADMIN */}
        {isManager && (
          <>
            <p className="mt-3 text-xs font-bold uppercase text-gray-400">
              {isAdmin ? 'Administração' : 'Minha barbearia'}
            </p>
            <Button variant="outline" className="justify-start" asChild>
              <Link href="/dashboard/reports">
                <BarChart3Icon size={18} className="mr-2" />
                Painel
              </Link>
            </Button>
            <Button variant="outline" className="justify-start" asChild>
              <Link href="/dashboard/bookings">
                <CalendarDaysIcon size={18} className="mr-2" />
                Agenda dos clientes
              </Link>
            </Button>
            <Button variant="outline" className="justify-start" asChild>
              <Link href="/dashboard/establishments">
                <StoreIcon size={18} className="mr-2" />
                {isAdmin ? 'Estabelecimentos' : 'Meus estabelecimentos'}
              </Link>
            </Button>
            {isAdmin && (
              <Button variant="outline" className="justify-start" asChild>
                <Link href="/dashboard/users">
                  <UsersIcon size={18} className="mr-2" />
                  Usuários
                </Link>
              </Button>
            )}
          </>
        )}
      </div>
    </>
  );
};
export default SideMenu;