import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ArrowRight, RefreshCw } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useStudent } from '../contexts/StudentContext';
import { useLicense } from '../contexts/LicenseContext';
import LegalLinks from '../components/app/LegalLinks';

function fmtDate(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('nl-BE', { day: 'numeric', month: 'long', year: 'numeric' });
}

export default function RenewSuccess() {
  const { user } = useAuth();
  const { activeSchool } = useStudent();
  const { licenseStatus, queuedLicense, loading, refresh } = useLicense();

  // Refresh license status once on mount (webhook may have just run)
  useEffect(() => {
    refresh();
  }, [refresh]);

  if (!user) {
    return (
      <div className="min-h-screen bg-cream flex items-center justify-center">
        <div className="text-center space-y-4">
          <CheckCircle2 className="w-16 h-16 text-ok-line mx-auto" />
          <h1 className="font-fredoka font-bold text-2xl text-ink">Bedankt voor je bijdrage!</h1>
          <Link to="/login" className="inline-flex items-center gap-2 px-6 py-3 bg-brand hover:bg-brand-dark text-white font-fredoka font-semibold rounded-xl transition-colors">
            Inloggen <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  const validUntil = queuedLicense?.validUntil ?? licenseStatus?.validUntil ?? null;

  return (
    <div className="min-h-screen bg-cream flex flex-col items-center justify-center px-4 py-16">
      <div className="w-full max-w-md space-y-6">

        {/* Thank-you card */}
        <div className="bg-white border border-line rounded-2xl shadow-sm overflow-hidden">
          <div className="bg-ok-bg border-b border-ok-line px-6 py-8 text-center">
            <div className="text-5xl mb-3">🎉</div>
            <h1 className="font-fredoka font-bold text-2xl text-ink">Bedankt voor je bijdrage!</h1>
            <p className="text-sm font-semibold text-ink-soft mt-2 leading-relaxed">
              Je betaling is gelukt. We activeren je licentie — dat duurt meestal enkele seconden.
            </p>
          </div>

          <div className="px-6 py-5 space-y-4">
            {loading ? (
              <div className="flex items-center justify-center gap-2 py-3 text-ink-soft text-sm font-semibold">
                <RefreshCw className="w-4 h-4 animate-spin" />
                Licentie wordt geladen…
              </div>
            ) : validUntil ? (
              <div className="bg-brand-tint border border-brand-soft rounded-xl px-4 py-3 text-center">
                <p className="text-xs font-bold text-ink-soft uppercase tracking-wide mb-1">Toegang tot en met</p>
                <p className="font-fredoka font-bold text-xl text-ink">{fmtDate(validUntil)}</p>
                {activeSchool && (
                  <p className="text-xs font-semibold text-ink-soft mt-1">{activeSchool.name}</p>
                )}
              </div>
            ) : (
              <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-center text-sm font-semibold text-amber-700">
                Je licentie wordt verwerkt. Ververs de pagina als je ze na een minuut nog niet ziet.
              </div>
            )}

            <div className="space-y-2.5">
              <Link
                to="/oefenen"
                className="w-full flex items-center justify-center gap-2 py-3 bg-brand hover:bg-brand-dark text-white font-fredoka font-semibold text-base rounded-xl transition-colors"
              >
                Naar de app <ArrowRight className="w-4 h-4" />
              </Link>
              <button
                onClick={refresh}
                className="w-full flex items-center justify-center gap-2 py-2.5 bg-white border border-line hover:bg-brand-tint text-ink-soft font-fredoka font-semibold text-sm rounded-xl transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Ververs licentie
              </button>
            </div>
          </div>
        </div>

        <LegalLinks />
      </div>
    </div>
  );
}
