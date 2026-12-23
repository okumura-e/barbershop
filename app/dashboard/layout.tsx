import Header from '@/app/_components/header';
import { requireManagerPage } from '@/app/_lib/permissions';
import DashboardNav from './_components/dashboard-nav';

// Área do dono: só OWNER e ADMIN. Clientes voltam para a home.
export default async function DashboardLayout({
  children
}: {
  children: React.ReactNode;
}) {
  const user = await requireManagerPage();

  return (
    <>
      <Header />
      <DashboardNav isAdmin={user.role === 'ADMIN'} />
      {children}
    </>
  );
}
