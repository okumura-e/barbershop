-- Duração do serviço e da reserva. Tudo que já existe fica com 45 min,
-- que era o tamanho fixo da grade antiga.
ALTER TABLE "Service" ADD COLUMN "durationMinutes" INTEGER NOT NULL DEFAULT 45;
ALTER TABLE "Booking" ADD COLUMN "durationMinutes" INTEGER NOT NULL DEFAULT 45;

ALTER TABLE "Service" ADD CONSTRAINT "Service_duration_check"
  CHECK ("durationMinutes" BETWEEN 5 AND 480);
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_duration_check"
  CHECK ("durationMinutes" BETWEEN 5 AND 480);

-- Um profissional não pode ter dois agendamentos ativos que se sobrepõem.
-- O intervalo é [início, início + duração): terminar às 10:45 e começar
-- às 10:45 não conflita. Cancelados (slotActive NULL) ficam de fora.
CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE "Booking" ADD CONSTRAINT "Booking_no_overlap"
  EXCLUDE USING gist (
    "employeeId" WITH =,
    tsrange("date", "date" + ("durationMinutes" * INTERVAL '1 minute'), '[)') WITH &&
  ) WHERE ("slotActive");
