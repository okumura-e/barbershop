import 'server-only';

import { db } from '@/app/_lib/prisma';

/** Limites por usuário: quantas chamadas por janela de tempo. */
export const RATE_LIMITS = {
  booking: { limit: 10, windowSeconds: 60 },
  cancel: { limit: 10, windowSeconds: 60 },
  review: { limit: 10, windowSeconds: 60 },
  export: { limit: 5, windowSeconds: 60 }
} as const;

export const RATE_LIMIT_MESSAGE =
  'Muitas tentativas em pouco tempo. Aguarde um minuto e tente de novo.';

/**
 * Conta mais uma tentativa para `kind` + `subject` (ex.: id do usuário) na
 * janela atual e diz se ainda está dentro do limite. O contador fica no
 * banco (upsert atômico), então vale mesmo com várias instâncias do
 * servidor e não depende de memória do processo.
 */
export const consumeRateLimit = async (
  kind: keyof typeof RATE_LIMITS,
  subject: string
): Promise<boolean> => {
  const { limit, windowSeconds } = RATE_LIMITS[kind];
  const windowMs = windowSeconds * 1000;
  const windowStart = new Date(Math.floor(Date.now() / windowMs) * windowMs);
  const key = `${kind}:${subject}`;

  const rows = await db.$queryRaw<{ count: number }[]>`
    INSERT INTO "RateLimit" ("key", "windowStart", "count")
    VALUES (${key}, ${windowStart}, 1)
    ON CONFLICT ("key", "windowStart")
    DO UPDATE SET "count" = "RateLimit"."count" + 1
    RETURNING "count"
  `;

  // Limpeza ocasional das janelas antigas (não precisa ser a cada chamada)
  if (Math.random() < 0.05) {
    await db.rateLimit.deleteMany({
      where: { windowStart: { lt: new Date(Date.now() - 24 * 60 * 60 * 1000) } }
    });
  }

  return Number(rows[0]?.count ?? 0) <= limit;
};
