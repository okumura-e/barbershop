import LegalPage, { PrivacyContact } from '../_components/legal/legal-page';
import { MAX_BOOKING_DAYS_AHEAD, MAX_BOOKINGS_PER_DAY } from '../_lib/schedule';
import { LEGAL_LAST_UPDATED, PRIVACY_EMAIL, SITE_NAME } from '../_lib/site';
import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: `Termos de Uso · ${SITE_NAME}` };

const TermsPage = () => (
  <LegalPage title="Termos de Uso" lastUpdated={LEGAL_LAST_UPDATED}>
    <p>
      Estes termos valem para quem usa o {SITE_NAME} para encontrar barbearias, reservar horários e
      avaliar atendimentos. Ao entrar com sua conta, você concorda com eles e com a{' '}
      <Link href="/privacy">Política de Privacidade</Link>.
    </p>

    <section className="flex flex-col gap-2">
      <h2>1. O que é o serviço</h2>
      <p>
        O {SITE_NAME} é uma plataforma que conecta clientes a barbearias. Cada barbearia é
        responsável pelos próprios serviços, preços, horários, profissionais e pelo atendimento
        prestado.
      </p>
    </section>

    <section className="flex flex-col gap-2">
      <h2>2. Conta</h2>
      <ul>
        <li>Você entra com sua conta Google e é responsável pelo uso dela.</li>
        <li>
          Você pode excluir sua conta a qualquer momento em <Link href="/account">Minha conta</Link>.
        </li>
      </ul>
    </section>

    <section className="flex flex-col gap-2">
      <h2>3. Reservas</h2>
      <ul>
        <li>
          É possível reservar com até {MAX_BOOKING_DAYS_AHEAD} dias de antecedência e fazer{' '}
          {MAX_BOOKINGS_PER_DAY} reserva por dia.
        </li>
        <li>
          O horário reservado fica bloqueado para outros clientes. Se não puder ir, cancele com
          antecedência em Minhas reservas, para liberar o horário.
        </li>
        <li>
          A barbearia pode cancelar uma reserva (por exemplo, por imprevisto ou fechamento) e registra
          se o atendimento aconteceu ou se o cliente não compareceu.
        </li>
        <li>
          Preços e duração mostrados são os informados pela barbearia e podem mudar se o serviço
          feito for diferente do reservado.
        </li>
      </ul>
    </section>

    <section className="flex flex-col gap-2">
      <h2>4. Avaliações</h2>
      <ul>
        <li>Só pode avaliar quem já foi atendido na barbearia; cada pessoa avalia uma vez.</li>
        <li>
          Avaliações são públicas. Não publique ofensas, dados de outras pessoas ou conteúdo ilegal;
          avaliações assim podem ser removidas.
        </li>
      </ul>
    </section>

    <section className="flex flex-col gap-2">
      <h2>5. Uso adequado</h2>
      <p>
        É proibido usar robôs, fazer reservas falsas ou tentar burlar os limites do sistema. Contas
        que fizerem isso podem ser bloqueadas.
      </p>
    </section>

    <section className="flex flex-col gap-2">
      <h2>6. Contato</h2>
      <p>
        Dúvidas sobre estes termos ou sobre seus dados: <PrivacyContact email={PRIVACY_EMAIL} />.
      </p>
    </section>
  </LegalPage>
);

export default TermsPage;
