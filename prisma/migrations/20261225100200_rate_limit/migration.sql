-- Contador de tentativas por usuário e janela de tempo (ex.: reservas por
-- minuto). Funciona em qualquer número de instâncias do servidor, porque o
-- estado fica no banco.
CREATE TABLE "RateLimit" (
    "key" TEXT NOT NULL,
    "windowStart" TIMESTAMP(3) NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "RateLimit_pkey" PRIMARY KEY ("key", "windowStart")
);

CREATE INDEX "RateLimit_windowStart_idx" ON "RateLimit"("windowStart");
