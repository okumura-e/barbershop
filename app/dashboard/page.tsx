import { redirect } from 'next/navigation';

const DashboardPage = () => {
  redirect('/dashboard/reports');
};

export default DashboardPage;
