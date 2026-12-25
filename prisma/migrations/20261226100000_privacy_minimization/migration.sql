-- Minimização de dados (LGPD)

-- 1. Tokens do Google: o app usa o Google só para login e nunca chama as
--    APIs dele, então não precisa guardar access/refresh/id token. O
--    adaptador do NextAuth deixou de gravá-los (app/_lib/auth.ts); aqui
--    apagamos os que já existiam. O vínculo (provider + providerAccountId)
--    continua, é o que faz o login funcionar.
UPDATE "Account"
SET "refresh_token" = NULL,
    "access_token" = NULL,
    "id_token" = NULL,
    "expires_at" = NULL,
    "token_type" = NULL,
    "scope" = NULL,
    "session_state" = NULL;

-- 2. Telefone do cliente de balcão: deixou de ser coletado.
ALTER TABLE "Booking" DROP COLUMN "guestPhone";
