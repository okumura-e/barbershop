import { authOptions } from '@/app/_lib/auth';
import { BOOKING_STATUS_LABELS } from '@/app/_lib/booking-status';
import { db } from '@/app/_lib/prisma';
import { RATE_LIMIT_MESSAGE, consumeRateLimit } from '@/app/_lib/rate-limit';
import { TIME_ZONE, toDateKey, toTimeKey } from '@/app/_lib/schedule';
import { SITE_NAME } from '@/app/_lib/site';
import { getServerSession } from 'next-auth';

/** "2026-12-28 15:00" no fuso da barbearia. */
const localDateTime = (date: Date | null) =>
  date ? `${toDateKey(date)} ${toTimeKey(date)}` : null;

/**
 * "Baixar meus dados" (LGPD art. 18, II e V): devolve em JSON tudo o que o
 * site guarda sobre o usuário logado. Nunca inclui tokens de sessão nem
 * dados de outras pessoas.
 */
export const GET = async () => {
  const session = await getServerSession(authOptions);
  const userId = session?.user?.id;
  if (!userId) {
    return Response.json({ error: 'Entre na sua conta.' }, { status: 401 });
  }
  if (!(await consumeRateLimit('export', userId))) {
    return Response.json({ error: RATE_LIMIT_MESSAGE }, { status: 429 });
  }

  const user = await db.user.findUnique({
    where: { id: userId },
    select: {
      name: true,
      email: true,
      image: true,
      role: true,
      accounts: { select: { provider: true } },
      sessions: { select: { expires: true } },
      establishments: { select: { name: true, address: true } },
      bookings: {
        orderBy: { date: 'desc' },
        select: {
          date: true,
          durationMinutes: true,
          price: true,
          status: true,
          statusChangedAt: true,
          createdAt: true,
          service: { select: { name: true } },
          employee: { select: { name: true } },
          establishment: { select: { name: true, address: true } }
        }
      },
      reviews: {
        orderBy: { createdAt: 'desc' },
        select: {
          rating: true,
          comment: true,
          createdAt: true,
          updatedAt: true,
          establishment: { select: { name: true } }
        }
      }
    }
  });
  if (!user) {
    return Response.json({ error: 'Conta não encontrada.' }, { status: 404 });
  }

  const roleLabels = { CLIENT: 'Cliente', OWNER: 'Dono de barbearia', ADMIN: 'Administrador' };

  const data = {
    sobre: {
      site: SITE_NAME,
      geradoEm: localDateTime(new Date()),
      fusoHorario: TIME_ZONE,
      observacao:
        'Todos os dados pessoais que guardamos sobre você. Contagens de tentativas (proteção contra robôs) são apagadas em até 24 horas e não estão aqui.'
    },
    perfil: {
      nome: user.name,
      email: user.email,
      foto: user.image,
      papel: roleLabels[user.role],
      loginCom: user.accounts.map(account => account.provider),
      sessoesAtivas: user.sessions.map(item => ({ expiraEm: localDateTime(item.expires) }))
    },
    reservas: user.bookings.map(booking => ({
      dataHora: localDateTime(booking.date),
      duracaoMinutos: booking.durationMinutes,
      barbearia: booking.establishment.name,
      endereco: booking.establishment.address,
      profissional: booking.employee.name,
      servico: booking.service.name,
      valor: Number(booking.price),
      situacao: BOOKING_STATUS_LABELS[booking.status],
      situacaoAlteradaEm: localDateTime(booking.statusChangedAt),
      reservadaEm: localDateTime(booking.createdAt)
    })),
    avaliacoes: user.reviews.map(review => ({
      barbearia: review.establishment.name,
      nota: review.rating,
      comentario: review.comment,
      criadaEm: localDateTime(review.createdAt),
      atualizadaEm: localDateTime(review.updatedAt)
    })),
    ...(user.establishments.length > 0 && {
      estabelecimentosQueVoceAdministra: user.establishments.map(item => ({
        nome: item.name,
        endereco: item.address
      }))
    })
  };

  const fileName = `meus-dados-${toDateKey(new Date())}.json`;
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="${fileName}"`,
      'Cache-Control': 'no-store'
    }
  });
};
