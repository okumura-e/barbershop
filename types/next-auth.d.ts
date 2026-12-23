import { UserRole } from '@prisma/client';
import { DefaultSession } from 'next-auth';

// A sessão carrega o id e o papel do usuário (ver callbacks.session em
// app/_lib/auth.ts)
declare module 'next-auth' {
  interface Session {
    user: DefaultSession['user'] & {
      id: string;
      role: UserRole;
    };
  }
}
