import { useState, useEffect } from 'react';
import { Cookie, X } from 'lucide-react';

const STORAGE_KEY = 'cookie_consent';

export default function CookieBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem(STORAGE_KEY)) {
      const t = setTimeout(() => setVisible(true), 600);
      return () => clearTimeout(t);
    }
  }, []);

  function accept() {
    localStorage.setItem(STORAGE_KEY, 'accepted');
    setVisible(false);
  }

  function decline() {
    localStorage.setItem(STORAGE_KEY, 'declined');
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 p-4 sm:p-6 pointer-events-none">
      <div
        className="
          pointer-events-auto
          max-w-2xl mx-auto
          bg-white border border-line rounded-2xl shadow-xl
          p-4 sm:p-5
          flex flex-col sm:flex-row items-start sm:items-center gap-4
          animate-slide-up
        "
      >
        <div className="w-10 h-10 rounded-xl bg-brand-tint border border-brand-soft flex items-center justify-center flex-shrink-0">
          <Cookie className="w-5 h-5 text-brand" />
        </div>

        <div className="flex-1 min-w-0">
          <p className="font-fredoka font-bold text-base text-ink leading-snug">
            We gebruiken cookies
          </p>
          <p className="text-sm font-semibold text-ink-soft mt-0.5 leading-snug">
            Bijleren gebruikt cookies voor een goede werking van de site. Lees meer in ons{' '}
            <a href="https://woordenschat.be/privacy_policy.php" target="_blank" rel="noopener noreferrer" className="text-brand hover:text-brand-dark underline underline-offset-2">
              privacybeleid
            </a>{' '}
            en{' '}
            <a href="https://woordenschat.be/cookie_policy.php" target="_blank" rel="noopener noreferrer" className="text-brand hover:text-brand-dark underline underline-offset-2">
              cookiebeleid
            </a>.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            onClick={decline}
            className="px-3 py-2 text-sm font-semibold text-ink-soft hover:text-ink border border-line rounded-xl transition-colors"
          >
            Weigeren
          </button>
          <button
            onClick={accept}
            className="px-4 py-2 text-sm font-fredoka font-semibold bg-brand hover:bg-brand-dark text-white rounded-xl transition-colors"
          >
            Accepteren
          </button>
          <button
            onClick={decline}
            className="p-2 text-ink-soft hover:text-ink transition-colors rounded-xl"
            aria-label="Sluiten"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
