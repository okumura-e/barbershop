import Link from 'next/link';

/** Aviso mostrado junto aos botões de login. */
const LoginNotice = ({ className }: { className?: string }) => (
  <p className={className ?? 'text-xs text-gray-400'}>
    Ao entrar, você concorda com os{' '}
    <Link href="/terms" className="underline">
      Termos de Uso
    </Link>{' '}
    e a{' '}
    <Link href="/privacy" className="underline">
      Política de Privacidade
    </Link>
    .
  </p>
);

export default LoginNotice;
