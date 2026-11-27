# Barbershop: booking platform for barbershops

A full-stack web app where customers find barbershops, pick a service, a professional and a time slot, and book an appointment. Barbershop owners manage their establishments, services and staff from a dashboard.

Built with **Next.js 14 (App Router)**, **TypeScript**, **Prisma + PostgreSQL** and **NextAuth (Google sign-in)**.

## Features

**Customers**
- Search and browse barbershops, and see each one's services, prices and professionals.
- Book a service: pick a date on the calendar, a professional and an available time slot (09:00–21:00 in 45-minute slots; times already booked that day are hidden).
- See upcoming confirmed bookings on the home page and on the **Bookings** page, and cancel a booking.
- Sign in with Google.

**Owners (dashboard)**
- Protected area: `/dashboard` is only available to signed-in users.
- Create, edit and delete establishments, with their services (name, description, price, image) and employees.
- Each owner sees and changes only their own establishments: update and delete are scoped by `ownerId` on the server.

## Tech stack

| Area | Tools |
|---|---|
| Framework | Next.js 14 (App Router, Server Components, Server Actions) |
| Language | TypeScript |
| Data | Prisma ORM, PostgreSQL |
| Auth | NextAuth.js with the Prisma adapter and the Google provider |
| UI | Tailwind CSS, Radix UI / shadcn/ui components, lucide-react, Sonner, next-themes |
| Forms and validation | React Hook Form, Zod |
| Dates | date-fns (pt-BR locale), react-day-picker |

## How it is built

- **Server Components** read data directly with Prisma. For example, the home page loads the establishments and the signed-in user's upcoming bookings in parallel with `Promise.all`.
- **Server Actions** (`'use server'`) handle the writes: `save-booking`, `cancel-booking`, `get-day-bookings` and `create`/`update`/`delete-establishment`. After a write they call `revalidatePath`, so the affected pages show fresh data.
- **Access control on the server:** `app/dashboard/layout.tsx` checks the session with `getServerSession` and redirects visitors who are not signed in, and the establishment actions check the session again before writing.
- **Data model** (`prisma/schema.prisma`): `User` (role `CLIENT` or `OWNER`), `Establishment`, `Employee`, `Service`, `Booking`, plus the NextAuth tables (`Account`, `Session`, `VerificationToken`). Migrations are in `prisma/migrations` and seed data in `prisma/seed.ts`.

```
app/
├── (home)/            # home: search, establishment list, upcoming bookings
├── establishments/    # listing and detail page with the booking flow
│   └── [id]/_actions  # save-booking, get-day-bookings (server actions)
├── bookings/          # the signed-in user's bookings
├── dashboard/         # owner area (protected): CRUD for establishments
├── api/auth/          # NextAuth route handler
├── _actions/          # cancel-booking
├── _components/       # shared components and ui/ (shadcn/ui)
└── _lib/              # auth options, Prisma client, utils
prisma/                # schema, migrations, seed
```

## Running locally

**Prerequisites:** Node.js 18+, a PostgreSQL database and a Google OAuth client (for sign-in).

1. Install the dependencies (this also runs `prisma generate`):
   ```bash
   npm install
   ```
2. Create a `.env` file in the project root:
   ```env
   DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DATABASE"
   DIRECT_URL="postgresql://USER:PASSWORD@HOST:5432/DATABASE"
   GOOGLE_CLIENT_ID="your-google-client-id"
   GOOGLE_CLIENT_SECRET="your-google-client-secret"
   NEXT_AUTH_SECRET="a-long-random-string"
   NEXTAUTH_URL="http://localhost:3000"
   ```
3. Apply the migrations and seed the database:
   ```bash
   npx prisma migrate deploy
   npx prisma db seed
   ```
4. Start the development server and open http://localhost:3000:
   ```bash
   npm run dev
   ```

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Starts the development server |
| `npm run build` | Builds for production |
| `npm run start` | Serves the production build |
| `npm run lint` | Runs ESLint |

## Next steps

- Add automated tests: unit and component tests with Jest and Testing Library, and an end-to-end test of the booking flow.
- Check slot availability on the server when saving a booking, so two customers can't book the same professional at the same time.
- Deploy it (for example, Vercel with a managed PostgreSQL such as Neon).
