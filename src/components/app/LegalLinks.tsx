export default function LegalLinks() {
  const year = new Date().getFullYear();
  return (
    <footer className="mt-8 pb-6 text-center text-xs font-semibold text-ink-soft space-y-2">
      <div className="space-x-3">
        <a href="https://woordenschat.be/terms.php" target="_blank" rel="noopener noreferrer" className="hover:text-ink transition-colors">
          Algemene voorwaarden
        </a>
        <span className="opacity-40">&bull;</span>
        <a href="https://woordenschat.be/privacy_policy.php" target="_blank" rel="noopener noreferrer" className="hover:text-ink transition-colors">
          Privacybeleid
        </a>
        <span className="opacity-40">&bull;</span>
        <a href="https://woordenschat.be/cookie_policy.php" target="_blank" rel="noopener noreferrer" className="hover:text-ink transition-colors">
          Cookiebeleid
        </a>
      </div>
      <div className="opacity-70">
        &copy; {year} tafelvierkant &mdash; een app van{' '}
        <a href="https://bijleren.eu" target="_blank" rel="noopener noreferrer" className="hover:text-ink transition-colors">
          bijleren.eu
        </a>
      </div>
    </footer>
  );
}
