-- Horário de atendimento da barbearia, em minutos desde 00:00 (fuso de
-- São Paulo). O padrão é a grade que valia para todas: 09:00 às 21:00.
ALTER TABLE "Establishment" ADD COLUMN "openingMinutes" INTEGER NOT NULL DEFAULT 540;
ALTER TABLE "Establishment" ADD COLUMN "closingMinutes" INTEGER NOT NULL DEFAULT 1260;

-- Abre antes de fechar, dentro do dia, e na grade de 15 em 15 minutos
ALTER TABLE "Establishment" ADD CONSTRAINT "Establishment_hours_check" CHECK (
  "openingMinutes" >= 0
  AND "closingMinutes" <= 1440
  AND "openingMinutes" < "closingMinutes"
  AND "openingMinutes" % 15 = 0
  AND "closingMinutes" % 15 = 0
);
