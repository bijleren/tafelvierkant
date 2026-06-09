import { useState, useEffect } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2, AlertCircle, ArrowRight, ArrowLeft,
  Mail, RefreshCw, Clock,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useStudent } from '../contexts/StudentContext';
import { useLicense, type LicenseStatusInfo } from '../contexts/LicenseContext';
import LegalLinks from '../components/app/LegalLinks';

// ─── Tiers ────────────────────────────────────────────────────────────────────

interface Tier {
  key: string;
  label: string;
  amount: string;
  description: string;
  recommended?: boolean;
  dashed?: boolean;
}

const TIERS: Tier[] = [
  { key: 'solidair',   label: 'Solidair',    amount: '€0',    description: 'Voor wie nu niet kan bijdragen. Deel van het solidariteitsprogramma.', dashed: true },
  { key: 'support',    label: 'Steun',       amount: '€7,50', description: 'Kleine bijdrage. Helpt onze hostingkosten dekken.' },
  { key: 'minimum',    label: 'Budget',      amount: '€15',   description: 'Dekt de basisexploitatie van het platform.' },
  { key: 'basis',      label: 'Basis',       amount: '€25',   description: 'Standaardbijdrage. Hiermee kunnen we blijven groeien.', recommended: true },
  { key: 'growth',     label: 'Groei',       amount: '€45',   description: 'Steunt nieuwe functies en uitbreidingen.' },
  { key: 'ambassador', label: 'Ambassadeur', amount: '€90',   description: 'Maakt het mogelijk om anderen met beperkte middelen mee te dragen.' },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmtDate(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('nl-BE', { day: 'numeric', month: 'long', year: 'numeric' });
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatusBanner({ info }: { info: LicenseStatusInfo }) {
  const { status, daysRemaining, validUntil } = info;
  if (status === 'none') return null;

  type Config = { bg: string; icon: React.ReactNode; content: React.ReactNode };
  const map: Record<string, Config> = {
    trial: {
      bg: 'bg-amber-50 border-amber-200',
      icon: <Clock className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />,
      content: (
        <p className="text-sm font-semibold text-amber-800 leading-relaxed">
          <strong>Je bent in proefperiode.</strong>{' '}
          {daysRemaining !== null ? `Nog ${daysRemaining} dag${daysRemaining === 1 ? '' : 'en'}. ` : ''}
          Verleng hieronder om na de trial zonder onderbreking door te gaan.
        </p>
      ),
    },
    active: {
      bg: 'bg-ok-bg border-ok-line',
      icon: <CheckCircle2 className="w-5 h-5 text-ok-line flex-shrink-0 mt-0.5" />,
      content: (
        <p className="text-sm font-semibold text-ok-line leading-relaxed">
          Je licentie is actief tot <strong>{fmtDate(validUntil)}</strong>.
          Verleng hier al voor je periode afloopt — de nieuwe 90 dagen starten daarna naadloos.
        </p>
      ),
    },
    grace: {
      bg: 'bg-orange-50 border-orange-200',
      icon: <AlertCircle className="w-5 h-5 text-orange-600 flex-shrink-0 mt-0.5" />,
      content: (
        <p className="text-sm font-semibold text-orange-800 leading-relaxed">
          <strong>Je licentie is net verlopen.</strong> Je hebt nog een korte toegangsperiode — verleng nu om geen onderbreking te hebben.
        </p>
      ),
    },
    expired: {
      bg: 'bg-wrong-bg border-wrong-line',
      icon: <AlertCircle className="w-5 h-5 text-wrong-line flex-shrink-0 mt-0.5" />,
      content: (
        <p className="text-sm font-semibold text-wrong-line leading-relaxed">
          <strong>Je licentie is verlopen.</strong> Verleng hieronder om opnieuw volledige toegang te krijgen.
        </p>
      ),
    },
  };

  const cfg = map[status];
  if (!cfg) return null;

  return (
    <div className={`rounded-xl border px-4 py-3 flex items-start gap-3 ${cfg.bg}`}>
      {cfg.icon}
      <div>{cfg.content}</div>
    </div>
  );
}

function TierCard({ tier, selected, onSelect }: { tier: Tier; selected: boolean; onSelect: () => void }) {
  return (
    <label
      className={`relative flex flex-col text-center p-4 rounded-xl border-2 cursor-pointer transition-all select-none ${
        selected ? 'border-brand bg-brand-tint shadow-sm' : 'border-line bg-white hover:border-brand-soft'
      } ${tier.dashed ? 'border-dashed' : ''}`}
      onClick={onSelect}
    >
      <input type="radio" name="tier" value={tier.key} checked={selected} onChange={onSelect} className="sr-only" />
      {tier.recommended && (
        <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-ok-line text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full whitespace-nowrap shadow-sm">
          Aanbevolen
        </span>
      )}
      <span className="text-[10px] font-bold text-ink-soft uppercase tracking-wide">{tier.label}</span>
      <span className="font-fredoka font-bold text-2xl text-ink mt-0.5 leading-none">{tier.amount}</span>
      <span className="text-[10px] font-semibold text-ink-soft">voor 90 dagen</span>
      <span className="text-[11px] font-semibold text-ink-soft mt-2 leading-snug">{tier.description}</span>
    </label>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function Renew() {
  const { user, loading: authLoading } = useAuth();
  const { activeSchool, loadingSchools } = useStudent();
  const { licenseStatus, queuedLicense, loading: licLoading, refresh } = useLicense();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [selectedTier, setSelectedTier] = useState<string>('basis');
  const [waiverAccepted, setWaiverAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Pre-select based on last paid tier once loaded
  useEffect(() => {
    if (licenseStatus?.tierChosen) {
      setSelectedTier(licenseStatus.tierChosen);
    }
  }, [licenseStatus?.tierChosen]);

  // Show cancellation message from Stripe
  useEffect(() => {
    if (searchParams.get('canceled')) {
      setErrorMsg('Je betaling is geannuleerd. Er is niets aangerekend — je kunt het hieronder opnieuw proberen.');
    }
  }, [searchParams]);

  if (authLoading || loadingSchools) {
    return (
      <div className="min-h-screen bg-cream flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-brand border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) return <Navigate to="/login?redirect=/renew" replace />;
  if (!activeSchool) return <Navigate to="/app" replace />;

  const isSchoolOrg = activeSchool.organization_type === 'school';

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedTier || !waiverAccepted || !activeSchool) return;
    setSubmitting(true);
    setErrorMsg(null);

    try {
      const { data, error } = await supabase.functions.invoke('create-checkout', {
        body: {
          tier: selectedTier,
          school_id: activeSchool.id,
          success_url: `${window.location.origin}/renew/success`,
          cancel_url: `${window.location.origin}/renew?canceled=1`,
        },
      });

      if (error) throw new Error(error.message);

      if (data?.status === 'checkout' && data?.url) {
        window.location.href = data.url;
      } else if (data?.status === 'granted' || data?.status === 'already_active') {
        refresh();
        navigate('/renew/success');
      } else if (data?.status === 'already_queued') {
        setErrorMsg('Je hebt de volgende periode al verlengd. Je kunt pas opnieuw verlengen wanneer die periode ingaat.');
        refresh();
      } else {
        setErrorMsg(data?.message ?? 'Er ging iets mis. Probeer het opnieuw.');
      }
    } catch {
      setErrorMsg('Netwerkfout. Controleer je verbinding en probeer het opnieuw.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-cream pb-20">
      {/* Header bar */}
      <div className="bg-white border-b border-line sticky top-0 z-10 px-4 py-3 flex items-center gap-3">
        <Link
          to="/app"
          className="p-1.5 rounded-lg hover:bg-brand-tint text-ink-soft hover:text-ink transition-colors"
          title="Terug naar de app"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div className="flex-1">
          <h1 className="font-fredoka font-bold text-lg text-ink leading-none">Verleng je toegang</h1>
          <p className="text-xs font-semibold text-ink-soft">{activeSchool.name}</p>
        </div>
        {licLoading && (
          <div className="w-4 h-4 border-2 border-brand border-t-transparent rounded-full animate-spin" />
        )}
      </div>

      <div className="max-w-xl mx-auto px-4 py-8 space-y-5">

        {/* Schools: sales-led flow only */}
        {isSchoolOrg && (
          <div className="bg-white border border-line rounded-2xl shadow-sm overflow-hidden">
            <div className="bg-sky-50 border-b border-sky-200 px-6 py-6 text-center">
              <div className="text-4xl mb-2">🏫</div>
              <h2 className="font-fredoka font-bold text-xl text-ink">Schoollicentie</h2>
              <p className="text-sm font-semibold text-ink-soft mt-1 max-w-xs mx-auto">
                Schoollicenties worden op maat opgesteld op basis van het aantal leerlingen en de gewenste ondersteuning.
              </p>
            </div>
            <div className="px-6 py-5 space-y-4 text-sm font-semibold text-ink-soft">
              <p>Stuur ons een mailtje en we bezorgen je binnen 24 uur een offerte op maat van je school.</p>
              <a
                href="mailto:info@bijleren.eu?subject=Schoollicentie%20Tafelvierkant"
                className="w-full flex items-center justify-center gap-2 py-3 bg-brand hover:bg-brand-dark text-white font-fredoka font-semibold text-base rounded-xl transition-colors"
              >
                <Mail className="w-4 h-4" />
                Mail info@bijleren.eu
              </a>
            </div>
          </div>
        )}

        {/* Family / organisation: self-service PWYW */}
        {!isSchoolOrg && (
          <>
            {licenseStatus && <StatusBanner info={licenseStatus} />}

            {/* Already has a queued (prepaid) period */}
            {queuedLicense && (
              <div className="bg-ok-bg border border-ok-line rounded-xl px-4 py-3 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-ok-line flex-shrink-0 mt-0.5" />
                <div className="text-sm font-semibold text-ok-line leading-relaxed">
                  <strong>Volgende periode al vooruitbetaald.</strong>{' '}
                  Je 90 dagen lopen tot <strong>{fmtDate(queuedLicense.validUntil)}</strong>.
                  Je kunt pas opnieuw verlengen wanneer die periode ingaat.
                </div>
              </div>
            )}

            {/* Tier chooser — hidden when already queued */}
            {!queuedLicense && (
              <form onSubmit={handleSubmit} className="space-y-5">

                {/* Intro */}
                <div className="text-center">
                  <h2 className="font-fredoka font-bold text-2xl text-ink">Kies je bijdrage</h2>
                  <p className="text-sm font-semibold text-ink-soft mt-1">
                    Één bijdrage = <strong>90 dagen toegang</strong> voor je hele profiel. Geen prijs per leerling.
                  </p>
                </div>

                {/* Tier grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {TIERS.map(tier => (
                    <TierCard
                      key={tier.key}
                      tier={tier}
                      selected={selectedTier === tier.key}
                      onSelect={() => setSelectedTier(tier.key)}
                    />
                  ))}
                </div>

                {/* EU withdrawal waiver (required for digital goods) */}
                <label className="flex items-start gap-3 bg-white border border-line rounded-xl px-4 py-3.5 cursor-pointer hover:bg-brand-tint/30 transition-colors">
                  <input
                    type="checkbox"
                    checked={waiverAccepted}
                    onChange={e => setWaiverAccepted(e.target.checked)}
                    className="w-4 h-4 mt-0.5 accent-brand flex-shrink-0"
                  />
                  <span className="text-sm font-semibold text-ink-soft leading-relaxed">
                    Ik begrijp dat ik het herroepingsrecht verlies zodra de digitale dienst direct van start gaat
                    en ga akkoord met de onmiddellijke uitvoering van de overeenkomst.
                  </span>
                </label>

                {/* Error message */}
                {errorMsg && (
                  <div className="flex items-start gap-3 bg-wrong-bg border border-wrong-line rounded-xl px-4 py-3">
                    <AlertCircle className="w-5 h-5 text-wrong-line flex-shrink-0 mt-0.5" />
                    <p className="text-sm font-semibold text-wrong-line leading-relaxed">{errorMsg}</p>
                  </div>
                )}

                {/* Submit */}
                <button
                  type="submit"
                  disabled={!selectedTier || !waiverAccepted || submitting}
                  className="w-full flex items-center justify-center gap-2 py-3.5 bg-brand hover:bg-brand-dark disabled:opacity-40 disabled:cursor-not-allowed text-white font-fredoka font-semibold text-base rounded-xl transition-colors shadow-sm"
                >
                  {submitting ? (
                    <><RefreshCw className="w-4 h-4 animate-spin" /> Even geduld…</>
                  ) : (
                    <>Verleng nu <ArrowRight className="w-4 h-4" /></>
                  )}
                </button>

                <p className="text-center text-xs font-semibold text-ink-soft leading-relaxed">
                  Betalingen verlopen veilig via Stripe (kaart of Bancontact).
                  Kies je Solidair, dan activeren we meteen — zonder betaling.
                </p>
              </form>
            )}
          </>
        )}

        <LegalLinks />
      </div>
    </div>
  );
}
