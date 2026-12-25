/**
 * Nome do site e contato de privacidade, num lugar só (trocar quando a
 * marca própria estiver definida). O e-mail vem de NEXT_PUBLIC_PRIVACY_EMAIL.
 */
export const SITE_NAME = 'FSW Barber';

export const PRIVACY_EMAIL = process.env.NEXT_PUBLIC_PRIVACY_EMAIL?.trim() || null;

/** Data da versão atual da Política e dos Termos. */
export const LEGAL_LAST_UPDATED = '26 de dezembro de 2026';
