# FSW Barber: agendamento online para barbearias

Aplicação web full-stack em que clientes encontram barbearias, escolhem um serviço, uma data, um profissional e um horário livre, e fazem a reserva. Donos de barbearia cadastram estabelecimentos, serviços e profissionais (com foto de perfil) e acompanham a agenda e os números em um painel.

Feito com **Next.js 14 (App Router)**, **TypeScript**, **Prisma + PostgreSQL (Supabase)** e **NextAuth (login com Google)**.

## Funcionalidades

### Para o cliente

- Buscar e navegar pelas barbearias, com a equipe (foto e nome) e os serviços de cada uma.
- Reservar em três passos, na ordem da tela: **data** no calendário, **profissional** e **horário** (inícios a cada 15 minutos, da abertura da barbearia até o último horário em que o serviço termina antes do fechamento), agrupados em manhã, tarde e noite. A página da barbearia mostra o horário de atendimento e os dias da semana em que fecha.
- Cada serviço tem uma **duração** (ex.: 15 min, 45 min, 1h). A reserva ocupa o intervalo inteiro: com um corte de 1h às 10:00, outro corte de 1h com o mesmo profissional só cabe até 09:00 ou a partir das 11:00. Horários que batem com outro atendimento aparecem riscados. O mesmo horário continua livre com os outros profissionais.
- Reservar para **hoje**: horários que já passaram ficam desativados.
- **Até 5 dias de antecedência e 1 reserva por dia** (em qualquer barbearia). Dias em que o cliente já tem reserva aparecem riscados no calendário. Reservas canceladas não contam.
- Dias em que o profissional não atende (folga semanal ou dia específico) ficam bloqueados no calendário, com o selo "Folga" no profissional. Dias em que a **barbearia fecha** ficam bloqueados para todos os profissionais.
- Ver as próximas reservas na home e todas em **Minhas reservas**, com o status de cada uma (Confirmado, Finalizado, Não compareceu, Cancelado), e cancelar uma reserva futura. O cancelamento fica no histórico e libera o horário.
- **Avaliar a barbearia**: de 1 a 5 estrelas, com comentário opcional, **uma avaliação por usuário** (dá para editar ou remover). **Só quem já foi atendido** ali (agendamento marcado como "Atendido") pode avaliar. A média e o total aparecem na página, na home e na busca. Os "Recomendados" da home são ordenados pela nota, e os "Populares" pelas reservas dos últimos 30 dias.
- Login com Google, com aviso de concordância com os Termos de Uso e a Política de Privacidade.
- **Minha conta** (`/account`): mostra o que o site guarda, permite **baixar os dados** (arquivo JSON com perfil, reservas e avaliações, gerado em `/account/export`) e **excluir a conta**. As reservas futuras são canceladas (liberando os horários), avaliações, sessão e vínculo com o Google são apagados, e o histórico de atendimentos fica nas barbearias como "Cliente removido", sem dados da pessoa. Dono de estabelecimento e admin não se excluem por ali.

### Papéis

| Papel | Quem é | O que pode |
|---|---|---|
| `CLIENT` | Todo usuário novo | Reservar, cancelar as próprias reservas e avaliar |
| `OWNER` | Promovido pelo admin | Tudo do cliente, mais a área `/dashboard` dos **próprios** estabelecimentos |
| `ADMIN` | Só o e-mail em `ADMIN_EMAIL` | Tudo, em **todos** os estabelecimentos, e definir quem é dono em **Usuários** |

O admin é promovido automaticamente no login quando o e-mail bate com `ADMIN_EMAIL`. Ninguém vira admin pela interface, e o admin não pode ser rebaixado por ela.

### Para o dono (área `/dashboard`)

- **Painel** (`/dashboard/reports`): faturado (só o que foi marcado como "Atendido"), ticket médio, previsto (confirmados), faltas, cancelados, atendimentos sem baixa, próximos clientes, ranking por profissional e serviços mais agendados, filtrados por período e por estabelecimento. Inclui o gráfico de barras **Atendimentos por mês** (últimos 12 meses, segue só o filtro de estabelecimento), com tooltip por mês, comparação com o mês anterior e tabela com atendimentos e faturado.
- **Agendamentos** (`/dashboard/bookings`): agenda dos estabelecimentos agrupada por dia, mostrando **foto e nome do cliente** (o e-mail não aparece para a barbearia), serviço, valor, profissional e status. Filtros: próximos, hoje, pendentes, anteriores e cancelados.
- **Status do atendimento**: depois do horário, o dono marca **Atendido** ou **Não veio** (dá para desfazer). Antes do horário, pode **cancelar pela barbearia**, com confirmação, o que libera o horário. Atendimentos que já passaram sem baixa aparecem em "Pendentes", com um aviso no topo da agenda.

  | Status | Quando | Ocupa o horário? |
  |---|---|---|
  | `CONFIRMED` | Reservado, ainda sem baixa | Sim |
  | `COMPLETED` | Atendido (entra no faturado) | Sim |
  | `NO_SHOW` | Cliente não veio | Sim |
  | `CANCELED_BY_CLIENT` | Cliente cancelou antes do horário | Não |
  | `CANCELED_BY_ESTABLISHMENT` | Barbearia cancelou antes do horário | Não |

- **Novo agendamento pelo dono** (`/dashboard/bookings/new`): para quem marcou por telefone/WhatsApp ou chegou sem reserva. Só o nome do cliente, opcional (sem nome, vira "Cliente no balcão"); telefone não é coletado. Horários de hoje que já passaram podem ser usados para registrar quem já foi atendido, já marcando "Atendido". Segue as mesmas regras de folga, fechamento e horário ocupado.
- **Funcionamento** (`/dashboard/establishments/[id]/schedule`, botão na edição do estabelecimento): **horário de atendimento** (abre às / fecha às, de 15 em 15 min, padrão 09:00 às 21:00, vale para todos os dias em que abre), dias da semana em que a barbearia fecha e fechamentos em datas específicas (feriados, reformas). Nesses dias ninguém reserva, nem o dono, e na agenda de cada profissional esses dias aparecem travados como "Fechado".
- **Trocar serviço**: se o cliente mudou de ideia na hora, o dono troca o serviço do agendamento. O valor e a duração passam a ser os do novo serviço (se o novo serviço for mais longo e invadir o próximo cliente, a troca é recusada), e a diferença no caixa aparece antes de salvar. Cada agendamento guarda o próprio `price`, então mudar o preço de um serviço depois não altera o que já foi cobrado.
- **Estabelecimentos**: criar, editar e excluir estabelecimentos com seus serviços (nome, descrição, preço, **duração** e imagem) e profissionais. O admin vê todos, com o dono de cada um, e pode escolher ou trocar o dono.
- **Agenda do profissional** (`/dashboard/establishments/[id]/employees/[employeeId]/schedule`): dias da semana sem atendimento e folgas em datas específicas. Ao salvar (aqui ou no funcionamento da barbearia), os agendamentos que já existiam nesses dias são listados para o dono avisar ou cancelar, mas não são apagados.
- **Desativar profissional**: ele some da reserva e da página da barbearia, mas o histórico continua no painel (marcado como "Inativo"). Pode ser reativado.
- **Excluir profissional definitivamente**: apaga o profissional, a agenda dele e **todos os agendamentos** dele. Um aviso mostra quantos agendamentos serão perdidos e exige digitar o nome do profissional.
- **Usuários** (`/dashboard/users`, só admin): busca e filtro por papel. Alterna entre Cliente e Dono. Não deixa rebaixar quem ainda é dono de estabelecimentos.
- **Foto de perfil do profissional**: enviada pelo formulário. O navegador recorta a imagem em quadrado e a reduz para 256×256 px antes de enviar. Também dá para usar uma URL.

## Regras importantes

- **Um horário, um cliente.** O servidor recusa a reserva se o profissional já tiver alguém naquele horário. O servidor confere a sobreposição considerando a duração (`app/_lib/booking-conflicts.ts`), e o banco garante o mesmo com uma `EXCLUDE` constraint (`Booking_no_overlap`, extensão `btree_gist`) sobre o intervalo `[date, date + durationMinutes)` dos agendamentos ativos de cada profissional, então nem dois cliques simultâneos conseguem marcar horários que se sobrepõem. Também há um índice único em `Booking(employeeId, date, slotActive)`. `slotActive` é `true` enquanto a reserva ocupa o horário e `NULL` quando é cancelada (o Postgres aceita vários `NULL` no índice único), por isso cancelar libera o horário sem apagar o registro. Uma `CHECK` no banco mantém `slotActive` coerente com o status. Quem chega em segundo recebe a mensagem "Este horário acabou de ser reservado" e a lista de horários se atualiza.
- **Cada um só mexe no que é seu.** Reservar, cancelar e avaliar exigem login, e só o próprio cliente cancela a reserva dele. A área `/dashboard` exige papel `OWNER` ou `ADMIN`. O dono só enxerga e altera os próprios estabelecimentos, e o admin enxerga todos. Toda Server Action do painel checa isso de novo no servidor (`app/_lib/permissions.ts`), não só a tela.
- **Folga e fechamento são regra do servidor.** `save-booking` e `create-owner-booking` recusam reservas fora do horário de atendimento da barbearia (o serviço precisa terminar até o fechamento), com profissional inativo, em dia em que a barbearia fecha ou em folga do profissional (datas no fuso de São Paulo).
- **Status também.** Só valem as transições da tabela acima (`app/_lib/booking-status.ts`), conferidas de novo no servidor, e a troca só acontece se o status ainda for o que o dono viu na tela.
- **Limites da reserva online no servidor.** `save-booking` recusa datas além de `MAX_BOOKING_DAYS_AHEAD` (5 dias) e uma segunda reserva no mesmo dia (`MAX_BOOKINGS_PER_DAY`), checando e criando dentro de uma transação com trava por usuário (`pg_advisory_xact_lock`), para que dois cliques simultâneos não passem juntos. O dono, pelo painel, não tem esses limites.
- **Proteção contra robôs e cliques repetidos.** Reservar, cancelar e avaliar têm limite de 10 tentativas por minuto por usuário (`app/_lib/rate-limit.ts`). O contador fica no banco (tabela `RateLimit`), então funciona com várias instâncias do servidor.
- **Uma avaliação por usuário e estabelecimento**, garantida por índice único (`Review(userId, establishmentId)`). O dono não avalia o próprio estabelecimento.
- **Dados mínimos no navegador.** Para montar os horários livres, o cliente recebe só as datas ocupadas, nunca quem reservou.

## Privacidade (LGPD)

- **Política de Privacidade** (`/privacy`) e **Termos de Uso** (`/terms`), com links no rodapé e no login. O nome do site e o e-mail de contato ficam em `app/_lib/site.ts` (o e-mail vem de `NEXT_PUBLIC_PRIVACY_EMAIL`; a ideia é usar um e-mail do domínio próprio, criado junto com a marca). Os textos são um rascunho: revisar com um advogado antes de lançar.
- **Dados que o site guarda:** nome, e-mail e foto da conta Google; reservas; avaliações (públicas, com nome e foto); cookie de sessão (essencial, sem cookies de rastreamento); contador de tentativas (apagado em 24 h); nome opcional de cliente de balcão.
- **Minimização:**
  - O login guarda só o vínculo com o Google (provedor + id da conta), sem access/refresh/id token, porque o app nunca chama as APIs do Google (`linkAccount` em `app/_lib/auth.ts`).
  - A barbearia vê só nome e foto do cliente, nunca o e-mail. O e-mail aparece só para o admin, para escolher donos.
  - O telefone do cliente de balcão não é coletado.
- **Acesso e portabilidade:** "Baixar meus dados" entrega tudo o que o site guarda da pessoa (perfil, provedor de login, validade das sessões, reservas e avaliações; nunca tokens nem dados de outras pessoas). Só o próprio usuário logado baixa, com limite de 5 downloads por minuto.
- **Retenção:** os dados ficam enquanto a conta existir; ao excluir a conta, o histórico vira anônimo, deixa de ser dado pessoal e não há mais o que exportar. Se o banco tiver backups automáticos, informar o prazo deles na Política quando o plano for definido no deploy.
- **Pendente:** banco de dados no Brasil (hoje ele está nos EUA), a definir junto com o deploy.

## Tecnologias

| Área | Ferramentas |
|---|---|
| Framework | Next.js 15 e React 19 (App Router, Server Components, Server Actions) |
| Linguagem | TypeScript |
| Dados | Prisma ORM, PostgreSQL (Supabase) |
| Autenticação | NextAuth.js com Prisma Adapter e provedor Google |
| Interface | Tailwind CSS, shadcn/ui (Radix UI), lucide-react, Sonner |
| Formulários | React Hook Form, Zod |
| Datas | date-fns (pt-BR), react-day-picker |

## Como funciona por dentro

- **Server Components** leem os dados direto com Prisma, com consultas em paralelo (`Promise.all`).
- **Server Actions** fazem as escritas: `save-booking`, `cancel-booking`, `get-day-bookings`, `create`/`update`/`delete-establishment`, `employee-actions` (desativar, excluir, agenda), `update-booking-service`, `set-user-role` e `reviews`. Depois de gravar, chamam `revalidatePath` para as páginas mostrarem dados novos. `save-booking` devolve `{ ok, error }` em vez de lançar exceção, porque em produção o Next esconde a mensagem de erros lançados.
- **Sessão:** `getSession()` (em `app/_lib/auth.ts`) usa `cache` do React, então layout e página compartilham uma única busca de sessão por requisição. A sessão carrega `id` e `role` do usuário.
- **Permissões:** `app/_lib/permissions.ts` concentra as regras (`requireManager`, `requireAdmin`, `requireManagedEstablishment`, `requireManagedEmployee` e `managedEstablishmentsWhere`, que devolve o filtro do Prisma por papel). Cada página do painel chama `requireManagerPage()`, porque no App Router o layout e a página rodam em paralelo.
- **Datas de folga** são guardadas como texto `yyyy-MM-dd` no fuso `America/Sao_Paulo` (`app/_lib/schedule.ts`, que pode ser usado no cliente e no servidor), para não depender do fuso do servidor.
- **Preços:** o Prisma devolve `Decimal`, que não pode ir para Client Components. `app/_lib/serialize.ts` converte para `number`.
- **Imagens:** fotos enviadas são guardadas como data URL no campo `imageUrl` do profissional, validadas no servidor (`app/_lib/image.ts`: só PNG, JPEG ou WebP, até ~300 KB). Imagens de hosts que não estão em `next.config.mjs` são servidas sem otimização, para não quebrar a página.

```
app/
├── (home)/                 # home: busca, barbearias, próximas reservas
├── establishments/         # busca e página da barbearia com a reserva
│   └── [id]/_actions       # save-booking, get-day-bookings
├── bookings/               # reservas do cliente logado
├── account/                # minha conta (baixar dados em export/, excluir conta)
├── privacy/, terms/        # Política de Privacidade e Termos de Uso
├── dashboard/              # área do dono (exige login)
│   ├── reports/            # painel com métricas
│   ├── bookings/           # agenda com os dados dos clientes; new/ = agendamento pelo dono
│   ├── establishments/     # CRUD de estabelecimentos, serviços e profissionais
│   │   ├── [id]/schedule   # funcionamento da barbearia (dias fechados)
│   │   └── [id]/employees/[employeeId]/schedule  # agenda e folgas do profissional
│   ├── users/              # papéis dos usuários (só admin)
│   ├── _actions/           # status, agendamento pelo dono, trocar serviço, mudar papel
│   └── _components/        # abas do painel, filtros, item de agendamento
├── api/auth/               # rota do NextAuth
├── _actions/               # cancel-booking
├── _components/            # componentes compartilhados e ui/ (shadcn/ui)
└── _lib/                   # auth, Prisma, imagens, serialização, utilitários
prisma/                     # schema, migrations e seed
```

**Modelo de dados** (`prisma/schema.prisma`): `User` (papel `CLIENT`, `OWNER` ou `ADMIN`), `Establishment` (`closedWeekdays`, `openingMinutes`, `closingMinutes`), `EstablishmentClosure` (fechamentos por data), `Employee` (`active`, `offWeekdays`), `EmployeeTimeOff` (folgas por data), `Service` (`durationMinutes`), `Booking` (com o `price` cobrado e a `durationMinutes` gravados na reserva, `status`, `source` = `ONLINE` ou `ESTABLISHMENT`, e `guestName` para quem não tem conta), `Review` e `RateLimit` (contador de tentativas), mais as tabelas do NextAuth (`Account`, `Session`, `VerificationToken`).

## Rodando localmente

**Pré-requisitos:** Node.js 18+, um banco PostgreSQL (o projeto usa Supabase) e um cliente OAuth do Google.

1. Instale as dependências (isso também roda `prisma generate`):
   ```bash
   npm install
   ```
2. Crie um arquivo `.env` na raiz:
   ```env
   # Supabase: use o "Session pooler" (porta 5432) nas duas variáveis
   DATABASE_URL="postgresql://postgres.SEU_PROJETO:SENHA@aws-X-REGIAO.pooler.supabase.com:5432/postgres?connection_limit=5"
   DIRECT_URL="postgresql://postgres.SEU_PROJETO:SENHA@aws-X-REGIAO.pooler.supabase.com:5432/postgres"

   GOOGLE_CLIENT_ID="seu-client-id.apps.googleusercontent.com"
   GOOGLE_CLIENT_SECRET="seu-client-secret"
   NEXT_AUTH_SECRET="uma-string-aleatoria-longa"   # ex.: openssl rand -base64 32
   NEXTAUTH_URL="http://localhost:3000"

   # E-mail (conta Google) que vira administrador do site no login
   ADMIN_EMAIL="voce@exemplo.com"

   # Contato para pedidos sobre dados pessoais (aparece na Política e nos Termos)
   NEXT_PUBLIC_PRIVACY_EMAIL="privacidade@exemplo.com"
   ```
3. Aplique as migrations e popule o banco:
   ```bash
   npx prisma migrate deploy
   npx prisma db seed
   ```
4. Suba o servidor e abra http://localhost:3000:
   ```bash
   npm run dev
   ```

### Login com Google

No [Google Cloud Console](https://console.cloud.google.com/auth/clients), no cliente OAuth do tipo "Aplicativo da Web":

- **Origens JavaScript autorizadas:** `http://localhost:3000`
- **URIs de redirecionamento autorizados:** `http://localhost:3000/api/auth/callback/google`
- Com o app em modo **Teste**, só os e-mails cadastrados em **Público-alvo → Usuários de teste** conseguem entrar.

A chave secreta do cliente só aparece uma vez, quando é criada. Se perder, gere outra em "Adicionar chave secreta".

### Desempenho em desenvolvimento

- A primeira visita a cada página no `npm run dev` demora (10–30 s), porque o Next compila a página na hora. Nas visitas seguintes fica rápido. Para medir a velocidade real, use `npm run build && npm run start`.
- No Supabase, prefira o **Session pooler (5432)** para desenvolvimento local. O Transaction pooler (6543, com `pgbouncer=true`) levou ~1 s por consulta neste projeto, contra ~0,2 s do Session pooler.
- O tempo que sobra vem da distância até o banco. Um projeto Supabase na região de São Paulo (`sa-east-1`) deixa cada consulta bem mais rápida para quem está no Brasil.

## Scripts

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Build de produção |
| `npm run start` | Serve o build de produção |
| `npm run lint` | ESLint |
| `npx prisma migrate deploy` | Aplica as migrations |
| `npx prisma db seed` | Popula o banco com barbearias, serviços, profissionais e reservas de exemplo |

## Próximos passos

Proteções contra abuso que ficaram para depois:

- Limite de reservas em aberto por barbearia e antecedência mínima para reservar.
- Prazo mínimo para o cliente cancelar (ex.: até 2 h antes).
- Contador de faltas ("Não veio") visível na agenda do dono e bloqueio automático de quem falta muito (com desbloqueio pelo dono); cancelamento em cima da hora contando como meia falta.
- Confirmação por WhatsApp/e-mail na véspera e sinal via Pix para quem tem histórico de faltas.

Outros:

- Guardar as fotos em um storage (Supabase Storage, por exemplo) em vez de data URL no banco.
- Horário diferente por dia da semana (ex.: sábado até 14:00) e intervalo de almoço.
- Formatar horários no servidor sempre no fuso de São Paulo (na Vercel o servidor roda em UTC).
- Impedir que o mesmo cliente reserve dois horários iguais em barbearias diferentes.
- Avisar os clientes por e-mail ou WhatsApp (confirmação, lembrete e mudanças na agenda do profissional).
- Atualizar para o Next.js 16 quando estável, para fechar os avisos moderados restantes do `npm audit`.
- Testes automatizados do fluxo de reserva.
- Deploy (Vercel + Supabase).
