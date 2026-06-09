export default function LegalLinks() {
  return (
    <div className="mt-6 text-center text-xs font-semibold text-ink-soft space-x-3">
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
  );
}
