import { redirect } from 'next/navigation';
import EstablishmentItem from '../(home)/_components/establishment-item';
import Header from '../_components/header';
import { db } from '../_lib/prisma';
import { getRatingsByEstablishment } from '../_lib/ratings';
import Search from '../(home)/_components/search';

interface establishmentPageProps {
  searchParams: Promise<{
    search?: string;
  }>;
}

const EstablishmentPage = async (props: establishmentPageProps) => {
  const searchParams = await props.searchParams;
  if (!searchParams.search) {
    return redirect('/');
  }
  const establishments = await db.establishment.findMany({
    where: {
      name: {
        contains: searchParams.search,
        mode: 'insensitive'
      }
    }
  });
  const ratings = await getRatingsByEstablishment(
    establishments.map(establishment => establishment.id)
  );

  return (
    <>
      <Header />

      <div className="px-5 py-6 flex flex-col gap-6">
        <Search
          defaultValues={{
            search: searchParams.search
          }}
        />
        <h1 className="text-gray-400 font-bold text-xs uppercase">
          Resultados para &quot;{searchParams.search}&quot;
        </h1>
        <div className="grid grid-cols-2 gap-4">
          {establishments.map(establishment => (
            <div className="w-full" key={establishment.id}>
              <EstablishmentItem
                establishment={establishment}
                rating={ratings.get(establishment.id)}
              />
            </div>
          ))}
        </div>
        {establishments.length === 0 && <p>Nenhuma barbearia encontrada.</p>}
      </div>
    </>
  );
};
export default EstablishmentPage;