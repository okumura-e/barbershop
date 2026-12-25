import Header from '../_components/header';
import { Avatar, AvatarFallback, AvatarImage } from '../_components/ui/avatar';
import { getSession } from '../_lib/auth';
import { db } from '../_lib/prisma';
import { getInitials } from '../_lib/utils';
import { redirect } from 'next/navigation';
import { DownloadIcon } from 'lucide-react';
import { Button } from '../_components/ui/button';
import DeleteAccountSection from './_components/delete-account-section';

/** Minha conta: dados do usuário e exclusão da conta. */
const AccountPage = async () => {
  const session = await getSession();
  if (!session?.user) redirect('/');

  const user = await db.user.findUnique({
    where: { id: session.user.id },
    select: {
      name: true,
      email: true,
      image: true,
      role: true,
      _count: { select: { bookings: true, reviews: true, establishments: true } }
    }
  });
  if (!user) redirect('/');

  const blockedReason =
    user.role === 'ADMIN'
      ? 'A conta de administrador não pode ser excluída por aqui.'
      : user._count.establishments > 0
        ? 'Você é dono de estabelecimentos. Peça ao administrador para transferi-los ou exclua-os antes de excluir a conta.'
        : undefined;

  return (
    <>
      <Header />
      <div className="flex flex-col gap-6 px-5 py-6">
        <h1 className="text-xl font-bold">Minha conta</h1>

        <div className="flex items-center gap-4">
          <Avatar className="h-16 w-16">
            {user.image && (
              <AvatarImage src={user.image} alt={user.name ?? ''} referrerPolicy="no-referrer" />
            )}
            <AvatarFallback>{getInitials(user.name ?? user.email ?? '?')}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate font-bold">{user.name}</p>
            <p className="truncate text-sm text-gray-400">{user.email}</p>
          </div>
        </div>

        <section className="flex flex-col gap-2 text-sm">
          <h2 className="text-xs font-bold uppercase text-gray-400">O que guardamos</h2>
          <p className="text-gray-400">
            Nome, e-mail e foto da sua conta Google, {user._count.bookings}{' '}
            {user._count.bookings === 1 ? 'reserva' : 'reservas'} e {user._count.reviews}{' '}
            {user._count.reviews === 1 ? 'avaliação' : 'avaliações'}. As barbearias veem só o
            seu nome e a sua foto nas reservas feitas com elas.
          </p>
          <Button variant="outline" className="w-fit" asChild>
            {/* Rota que gera o arquivo; download direto, sem passar pelo router */}
            <a href="/account/export" download>
              <DownloadIcon size={16} className="mr-2" />
              Baixar meus dados
            </a>
          </Button>
          <p className="text-xs text-gray-400">
            Arquivo JSON com seu perfil, todas as suas reservas e avaliações.
          </p>
        </section>

        <DeleteAccountSection blockedReason={blockedReason} />
      </div>
    </>
  );
};

export default AccountPage;
