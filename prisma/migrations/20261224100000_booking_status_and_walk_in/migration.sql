-- Status do agendamento e agendamentos registrados pelo dono (cliente sem conta)

-- CreateEnum
CREATE TYPE "BookingStatus" AS ENUM ('CONFIRMED', 'COMPLETED', 'NO_SHOW', 'CANCELED_BY_CLIENT', 'CANCELED_BY_ESTABLISHMENT');
CREATE TYPE "BookingSource" AS ENUM ('ONLINE', 'ESTABLISHMENT');

-- status: texto -> enum (hoje todos são 'CONFIRMED')
ALTER TABLE "Booking" ALTER COLUMN "status" TYPE "BookingStatus" USING "status"::"BookingStatus";
ALTER TABLE "Booking" ALTER COLUMN "status" SET DEFAULT 'CONFIRMED';

-- Reservas que já passaram contavam como receita: viram "atendido"
UPDATE "Booking" SET "status" = 'COMPLETED' WHERE "date" < now();

-- Cliente sem conta
ALTER TABLE "Booking" ALTER COLUMN "userId" DROP NOT NULL;
ALTER TABLE "Booking" ADD COLUMN "guestName" TEXT;
ALTER TABLE "Booking" ADD COLUMN "guestPhone" TEXT;
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_client_check" CHECK ("userId" IS NOT NULL OR "guestName" IS NOT NULL);

ALTER TABLE "Booking" ADD COLUMN "statusChangedAt" TIMESTAMP(3);
ALTER TABLE "Booking" ADD COLUMN "source" "BookingSource" NOT NULL DEFAULT 'ONLINE';

-- Horário ocupado só enquanto o agendamento não foi cancelado
ALTER TABLE "Booking" ADD COLUMN "slotActive" BOOLEAN DEFAULT true;
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_slot_active_check" CHECK (
  ("status" IN ('CANCELED_BY_CLIENT', 'CANCELED_BY_ESTABLISHMENT')) = ("slotActive" IS NULL)
);

DROP INDEX "Booking_employeeId_date_key";
CREATE UNIQUE INDEX "Booking_employeeId_date_slotActive_key" ON "Booking"("employeeId", "date", "slotActive");
CREATE INDEX "Booking_establishmentId_date_idx" ON "Booking"("establishmentId", "date");
