-- Dias em que a barbearia inteira não abre

-- AlterTable
ALTER TABLE "Establishment" ADD COLUMN "closedWeekdays" INTEGER[] DEFAULT ARRAY[]::INTEGER[];

-- CreateTable
CREATE TABLE "EstablishmentClosure" (
    "id" TEXT NOT NULL,
    "establishmentId" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EstablishmentClosure_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "EstablishmentClosure_establishmentId_date_key" ON "EstablishmentClosure"("establishmentId", "date");

-- AddForeignKey
ALTER TABLE "EstablishmentClosure" ADD CONSTRAINT "EstablishmentClosure_establishmentId_fkey" FOREIGN KEY ("establishmentId") REFERENCES "Establishment"("id") ON DELETE CASCADE ON UPDATE CASCADE;
