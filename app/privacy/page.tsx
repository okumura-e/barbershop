import LegalPage, { PrivacyContact } from '../_components/legal/legal-page';
import { LEGAL_LAST_UPDATED, PRIVACY_EMAIL, SITE_NAME } from '../_lib/site';
import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: `Política de Privacidade · ${SITE_NAME}` };

const PrivacyPage = () => (
  <LegalPage title="Política de Privacidade" lastUpdated={LEGAL_LAST_UPDATED}>
    <p>
      Esta política explica quais dados pessoais o {SITE_NAME} trata, para quê, com quem são
      compartilhados e como você exerce seus direitos, conforme a Lei Geral de Proteção de Dados
      (Lei 13.709/2018, LGPD).
    </p>

    <section className="flex flex-col gap-2">
      <h2>1. Quais dados tratamos</h2>
      <ul>
        <li>
          <b>Conta:</b> nome, e-mail e foto da sua conta Google, recebidos quando você entra. Usamos
          o Google só para login: não guardamos tokens de acesso nem acessamos outros dados da sua
          conta Google.
        </li>
        <li>
          <b>Reservas:</b> data, horário, barbearia, profissional, serviço, valor e situação
          (confirmada, atendida, não compareceu, cancelada).
        </li>
        <li>
          <b>Avaliações:</b> nota e comentário que você escrever.
        </li>
        <li>
          <b>Sessão:</b> um cookie essencial que mantém você conectado. Não usamos cookies de
          publicidade nem de rastreamento.
        </li>
        <li>
          <b>Segurança:</b> contagem de tentativas recentes (por exemplo, reservas por minuto) para
          bloquear robôs e abusos, apagada em até 24 horas.
        </li>
        <li>
          <b>Clientes sem conta:</b> quando a barbearia registra um atendimento feito por telefone ou
          no balcão, pode anotar só o nome do cliente.
        </li>
      </ul>
      <p>Não coletamos CPF, endereço, dados de pagamento nem localização.</p>
    </section>

    <section className="flex flex-col gap-2">
      <h2>2. Para que usamos e com qual base legal</h2>
      <ul>
        <li>
          Criar e manter sua conta, fazer e gerenciar reservas: execução do serviço que você pediu
          (art. 7º, V).
        </li>
        <li>
          Mostrar avaliações e a reputação das barbearias, e proteger o serviço contra fraudes e
          abusos: legítimo interesse (art. 7º, IX), sempre respeitando seus direitos.
        </li>
      </ul>
    </section>

    <section className="flex flex-col gap-2">
      <h2>3. Quem vê seus dados</h2>
      <ul>
        <li>
          <b>A barbearia em que você reserva</b> vê seu nome, sua foto e os dados da reserva, para
          organizar a agenda. Ela não vê seu e-mail.
        </li>
        <li>
          <b>Avaliações são públicas</b>, com seu nome e sua foto.
        </li>
        <li>
          <b>Fornecedores de tecnologia</b> que operam o serviço para nós (login com Google,
          hospedagem e banco de dados). Alguns desses servidores ficam fora do Brasil; nesses casos
          a transferência segue o que a LGPD permite para a execução do serviço.
        </li>
      </ul>
      <p>Não vendemos nem alugamos seus dados.</p>
    </section>

    <section className="flex flex-col gap-2">
      <h2>4. Por quanto tempo guardamos</h2>
      <p>
        Enquanto sua conta existir. Quando você a exclui, apagamos sua conta, suas avaliações e o
        vínculo com o Google, cancelamos suas reservas futuras e o histórico de atendimentos fica
        nas barbearias de forma anônima (&quot;Cliente removido&quot;), só para os relatórios delas.
      </p>
    </section>

    <section className="flex flex-col gap-2">
      <h2>5. Seus direitos</h2>
      <p>
        Você pode pedir confirmação de que tratamos seus dados, acesso a eles, correção, anonimização
        ou eliminação, informações sobre compartilhamento e revisão de decisões (art. 18 da LGPD).
        Em <Link href="/account">Minha conta</Link> você mesmo baixa uma cópia dos seus dados e
        pode excluir sua conta. Para os demais
        pedidos, escreva para <PrivacyContact email={PRIVACY_EMAIL} />; respondemos em até 15 dias.
        Você também pode reclamar à Autoridade Nacional de Proteção de Dados (ANPD).
      </p>
    </section>

    <section className="flex flex-col gap-2">
      <h2>6. Segurança</h2>
      <p>
        O acesso aos dados é restrito por permissões checadas no servidor, a conexão é
        criptografada e as credenciais do sistema ficam fora do código. Se acontecer um incidente
        que possa causar risco a você, avisaremos você e a ANPD.
      </p>
    </section>

    <section className="flex flex-col gap-2">
      <h2>7. Mudanças nesta política</h2>
      <p>
        Se esta política mudar, a data no topo será atualizada e, se a mudança for relevante,
        avisaremos no site.
      </p>
    </section>
  </LegalPage>
);

export default PrivacyPage;
