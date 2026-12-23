-- Valor cobrado fica gravado na reserva. Reservas antigas recebem o
-- preço atual do serviço antes de a coluna virar obrigatória.
ALTER TABLE "Booking" ADD COLUMN "price" DECIMAL(10,2);

UPDATE "Booking" b SET "price" = s."price"
FROM "Service" s
WHERE s."id" = b."serviceId";

ALTER TABLE "Booking" ALTER COLUMN "price" SET NOT NULL;
