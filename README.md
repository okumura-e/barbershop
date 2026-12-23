# FSW Barber: agendamento online para barbearias

Aplicação web full-stack em que clientes encontram barbearias, escolhem um serviço, uma data, um profissional e um horário livre, e fazem a reserva. Donos de barbearia cadastram estabelecimentos, serviços e profissionais (com foto de perfil) e acompanham a agenda e os números em um painel.

Feito com **Next.js 14 (App Router)**, **TypeScript**, **Prisma + PostgreSQL (Supabase)** e **NextAuth (login com Google)**.

## Funcionalidades

### Para o cliente

- Buscar e navegar pelas barbearias, com a equipe (foto e nome) e os serviços de cada uma.
- Reservar em três passos, na ordem da tela: **data** no calendário, **profissional** e **horário** (das 09:00 às 21:00, em intervalos de 45 minutos).
- Horários já reservados com aquele profissional aparecem riscados e desativados. O mesmo horário continua livre com os outros profissionais.
- Reservar para **hoje**: horários que já passaram ficam desativados.
- Dias em que o profissional não atende (folga semanal ou dia específico) ficam bloqueados no calendário, com o selo "Folga" no profissional.
- Ver as próximas reservas na home e todas em **Minhas reservas**, e cancelar uma reserva futura.
- **Avaliar a barbearia**: de 1 a 5 estrelas, com comentário opcional, **uma avaliação por usuário** (dá para editar ou remover). A média e o total aparecem na página, na home e na busca. Os "Recomendados" da home são ordenados pela nota, e os "Populares" pelas reservas dos últimos 30 dias.
- Login com Google.

### Papéis

| Papel | Quem é | O que pode |
|---|---|---|
| `CLIENT` | Todo usuário novo | Reservar, cancelar as próprias reservas e avaliar |
| `OWNER` | Promovido pelo admin | Tudo do cliente, mais a área `/dashboard` dos **próprios** estabelecimentos |
| `ADMIN` | Só o e-mail em `ADMIN_EMAIL` | Tudo, em **todos** os estabelecimentos, e definir quem é dono em **Usuários** |

O admin é promovido automaticamente no login quando o e-mail bate com `ADMIN_EMAIL`. Ninguém vira admin pela interface, e o admin não pode ser rebaixado por ela.

### Para o dono (área `/dashboard`)

- **Painel** (`/dashboard/reports`): agendamentos, receita estimada, ticket médio, próximos clientes, ranking por profissional e serviços mais agendados, filtrados por período e por estabelecimento.
- **Agendamentos** (`/dashboard/bookings`): agenda dos estabelecimentos agrupada por dia, mostrando **foto, nome e e-mail do cliente**, serviço, valor e profissional. Filtros: próximos, hoje e anteriores.
- **Trocar serviço**: se o cliente mudou de ideia na hora, o dono troca o serviço do agendamento. O valor passa a ser o do novo serviço, e a diferença no caixa aparece antes de salvar. Cada agendamento guarda o próprio `price`, então mudar o preço de um serviço depois não altera o que já foi cobrado.
- **Estabelecimentos**: criar, editar e excluir estabelecimentos com seus serviços e profissionais. O admin vê todos, com o dono de cada um, e pode escolher ou trocar o dono.
- **Agenda do profissional** (`/dashboard/establishments/[id]/employees/[employeeId]/schedule`): dias da semana sem atendimento e folgas em datas específicas. Ao salvar, os agendamentos que já existiam nesses dias são listados para o dono avisar os clientes, mas não são apagados.
- **Desativar profissional**: ele some da reserva e da página da barbearia, mas o histórico continua no painel (marcado como "Inativo"). Pode ser reativado.
- **Excluir profissional definitivamente**: apaga o profissional, a agenda dele e **todos os agendamentos** dele. Um aviso mostra quantos agendamentos serão perdidos e exige digitar o nome do profissional.
- **Usuários** (`/dashboard/users`, só admin): busca e filtro por papel. Alterna entre Cliente e Dono. Não deixa rebaixar quem ainda é dono de estabelecimentos.
- **Foto de perfil do profissional**: enviada pelo formulário. O navegador recorta a imagem em quadrado e a reduz para 256×256 px antes de enviar. Também dá para usar uma URL.

## Regras importantes

- **Um horário, um cliente.** O servidor recusa a reserva se o profissional já tiver alguém naquele horário. O banco também tem um índice único em `Booking(employeeId, date)`, então nem dois cliques simultâneos conseguem reservar o mesmo horário. Quem chega em segundo recebe a mensagem "Este horário acabou de ser reservado" e a lista de horários se atualiza.
- **Cada um só mexe no que é seu.** Reservar, cancelar e avaliar exigem login, e só o próprio cliente cancela a reserva dele. A área `/dashboard` exige papel `OWNER` ou `ADMIN`. O dono só enxerga e altera os próprios estabelecimentos, e o admin enxerga todos. Toda Server Action do painel checa isso de novo no servidor (`app/_lib/permissions.ts`), não só a tela.
- **Folga é regra do servidor.** `save-booking` recusa reservas com profissional inativo, em dia da semana sem atendimento ou em folga (datas no fuso de São Paulo).
- **Uma avaliação por usuário e estabelecimento**, garantida por índice único (`Review(userId, establishmentId)`). O dono não avalia o próprio estabelecimento.
- **Dados mínimos no navegador.** Para montar os horários livres, o cliente recebe só as datas ocupadas, nunca quem reservou.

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
├── dashboard/              # área do dono (exige login)
│   ├── reports/            # painel com métricas
│   ├── bookings/           # agenda com os dados dos clientes
│   ├── establishments/     # CRUD de estabelecimentos, serviços e profissionais
│   │   └── [id]/employees/[employeeId]/schedule  # agenda e folgas do profissional
│   ├── users/              # papéis dos usuários (só admin)
│   ├── _actions/           # trocar serviço, mudar papel
│   └── _components/        # abas do painel, filtros, item de agendamento
├── api/auth/               # rota do NextAuth
├── _actions/               # cancel-booking
├── _components/            # componentes compartilhados e ui/ (shadcn/ui)
└── _lib/                   # auth, Prisma, imagens, serialização, utilitários
prisma/                     # schema, migrations e seed
```

**Modelo de dados** (`prisma/schema.prisma`): `User` (papel `CLIENT`, `OWNER` ou `ADMIN`), `Establishment`, `Employee` (`active`, `offWeekdays`), `EmployeeTimeOff` (folgas por data), `Service`, `Booking` (com o `price` cobrado) e `Review`, mais as tabelas do NextAuth (`Account`, `Session`, `VerificationToken`).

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

- Guardar as fotos em um storage (Supabase Storage, por exemplo) em vez de data URL no banco.
- Duração por serviço e horário de funcionamento por barbearia, no lugar da grade fixa de 45 minutos.
- Impedir que o mesmo cliente reserve dois horários iguais em barbearias diferentes.
- Avisar os clientes por e-mail ou WhatsApp (confirmação, lembrete e mudanças na agenda do profissional).
- Atualizar para o Next.js 16 quando estável, para fechar os avisos moderados restantes do `npm audit`.
- Testes automatizados do fluxo de reserva.
- Deploy (Vercel + Supabase).
