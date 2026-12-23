import { PrismaAdapter } from '@auth/prisma-adapter';
import { UserRole } from '@prisma/client';
import { AuthOptions, getServerSession } from 'next-auth';
import { Adapter } from 'next-auth/adapters';
import GoogleProvider from 'next-auth/providers/google';
import { cache } from 'react';
import { db } from './prisma';

const isAdminEmail = (email?: string | null) =>
  Boolean(
    email &&
      process.env.ADMIN_EMAIL &&
      email.toLowerCase() === process.env.ADMIN_EMAIL.trim().toLowerCase()
  );

export const authOptions: AuthOptions = {
  adapter: PrismaAdapter(db) as Adapter,
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string
    })
  ],
  callbacks: {
    async session({ session, user }) {
      const { role } = user as unknown as { role: UserRole };
      session.user = { ...session.user, id: user.id, role };
      return session;
    }
  },
  events: {
    // Todo usuário novo nasce CLIENT (default do schema). Só o e-mail de
    // ADMIN_EMAIL é promovido a ADMIN, no primeiro login e nos seguintes.
    async signIn({ user }) {
      if (isAdminEmail(user.email)) {
        await db.user.updateMany({
          where: { id: user.id, role: { not: 'ADMIN' } },
          data: { role: 'ADMIN' }
        });
      }
    }
  },
  secret: process.env.NEXT_AUTH_SECRET
};

// Uma busca de sessão por requisição: layout e página compartilham o resultado
export const getSession = cache(() => getServerSession(authOptions));
