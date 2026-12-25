import Header from '../header';

interface LegalPageProps {
  title: string;
  lastUpdated: string;
  children: React.ReactNode;
}

/** Layout das páginas de Política de Privacidade e Termos de Uso. */
const LegalPage = ({ title, lastUpdated, children }: LegalPageProps) => (
  <>
    <Header />
    <article className="flex flex-col gap-5 px-5 py-6 text-sm leading-relaxed text-gray-300 [&_h2]:mt-2 [&_h2]:text-base [&_h2]:font-bold [&_h2]:text-foreground [&_li]:ml-5 [&_li]:list-disc [&_a]:text-primary [&_a]:underline">
      <header>
        <h1 className="text-xl font-bold text-foreground">{title}</h1>
        <p className="text-xs text-gray-400">Última atualização: {lastUpdated}</p>
      </header>
      {children}
    </article>
  </>
);

export const PrivacyContact = ({ email }: { email: string | null }) =>
  email ? <a href={`mailto:${email}`}>{email}</a> : <span>(e-mail de contato a definir)</span>;

export default LegalPage;
