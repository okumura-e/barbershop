const Footer = () => {
    return (
      <footer className="w-full bg-secondary py-6 px-5">
        <p className="text-gray-400 text-xs opacity-75">
          © {new Date().getFullYear()} <b>FSW Barber</b>
        </p>
      </footer>
    );
  };
  export default Footer;