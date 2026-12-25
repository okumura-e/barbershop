import Link from 'next/link';
import { SITE_NAME } from '../_lib/site';

const Footer = () => {
  return (
    <footer className="flex w-full flex-wrap items-center justify-between gap-2 bg-secondary px-5 py-6 text-xs text-gray-400">
      <p className="opacity-75">
        © {new Date().getFullYear()} <b>{SITE_NAME}</b>
      </p>
      <nav className="flex gap-4">
        <Link href="/terms" className="hover:underline">
          Termos de Uso
        </Link>
        <Link href="/privacy" className="hover:underline">
          Privacidade
        </Link>
      </nav>
    </footer>
  );
};

export default Footer;
