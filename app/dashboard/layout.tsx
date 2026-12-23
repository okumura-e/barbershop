import Header from '@/app/_components/header';
import { getSession } from '@/app/_lib/auth';
import { redirect } from 'next/navigation';
import DashboardNav from './_components/dashboard-nav';

export default async function DashboardLayout({
  children
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();

  if (!session?.user) {
    redirect('/');
  }

  return (
    <>
      <Header />
      <DashboardNav />
      {children}
    </>
  );
}
