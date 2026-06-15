import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Heart, Sparkles, Clock, Star, Loader2, CheckCircle2, AlertCircle, ChevronDown } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useStudent } from '../contexts/StudentContext';
import { useLicense } from '../contexts/LicenseContext';
import { supabase } from '../lib/supabase';
import { isAdmin } from '../lib/isAdmin';
import LegalLinks from '../components/app/LegalLinks';

const TIERS = [
  { tier: 'solidair',   label: '€0',    monthly: 'gratis',      name: 'Solidair',    desc: 'Voor wie nu niet kan bijdragen' },
  { tier: 'support',    label: '€7,50', monthly: '€2,50/maand', name: 'Steun',       desc: 'Kleine bijdrage, dekt een deel van de hostingkosten' },
  { tier: 'minimum',    label: '€15',   monthly: '€5/maand',    name: 'Budget',      desc: 'Basisexploitatie van het platform' },
  { tier: 'basis',      label: '€25',   monthly: '≈€8,33/maand',name: 'Basis',       desc: 'Aanbevolen bijdrage, hiermee blijft het project groeien', recommended: true },
  { tier: 'growth',     label: '€45',   monthly: '€15/maand',   name: 'Groei',       desc: 'Steunt nieuwe functies en uitbreidingen' },
  { tier: 'ambassador', label: '€90',   monthly: '€30/maand',   name: 'Ambassadeur', desc: 'Maakt het mogelijk om anderen mee te dragen' },
] as const;

function fmtDate(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('nl-BE', { day: 'numeric', month: 'long', year: 'numeric' });
}

export default function Renew() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { schools, activeSchool } = useStudent();
  const { purchaseState, licenseStatus } = useLicense();
  const admin = isAdmin(user);

  const [selectedSchoolId, setSelectedSchoolId] = useState<string>(activeSchool?.id ?? '');
  const selectedSchool = schools.find(s => s.id === selectedSchoolId) ?? activeSchool;

  const [selectedTier, setSelectedTier] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCheckout() {
    if (!selectedTier || !selectedSchool) return;
    setLoading(true);
    setError(null);

    try {
      const origin = window.location.origin;
      const { data, error: fnErr } = await supabase.functions.invoke('create-checkout', {
        body: {
          tier:        selectedTier,
          school_id:   selectedSchool.id,
          success_url: `${origin}/renew/success?session_id={CHECKOUT_SESSION_ID}`,
          cancel_url:  `${origin}/renew?canceled=1`,
        },
      });

      if (fnErr) throw fnErr;

      if (data?.status === 'checkout' && data?.url) {
        window.location.href = data.url;
        return;
      }
      if (data?.status === 'granted') {
        navigate('/renew/success');
        return;
      }
      if (data?.status === 'already_queued') {
        setError('Je hebt de volgende periode al verlengd. Je kunt pas opnieuw verlengen als die periode is begonnen.');
        return;
      }
      throw new Error(data?.error ?? 'Onbekende fout');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Er ging iets mis. Probeer opnieuw.');
    } finally {
      setLoading(false);
    }
  }

  // ── Non-admin: show beta-tester message unchanged ─────────────────────────
  if (!admin) {
    return (
      <div className="min-h-screen bg-cream flex flex-col items-center justify-center px-4 py-16">
        <div className="w-full max-w-lg">
          <div className="flex justify-center mb-6">
            <div className="w-20 h-20 rounded-3xl bg-brand-tint border-2 border-brand-soft flex items-center justify-center shadow-sm">
              <Sparkles className="w-10 h-10 text-brand" />
            </div>
          </div>
          <div className="bg-white border border-line rounded-2xl shadow-sm overflow-hidden">
            <div className="bg-brand-tint border-b border-brand-soft px-7 py-5 text-center">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-white border border-brand-soft rounded-full mb-3 shadow-sm">
                <Heart className="w-3.5 h-3.5 text-brand" />
                <span className="text-xs font-bold text-brand uppercase tracking-wide">Bètatester</span>
              </div>
              <h1 className="font-fredoka font-bold text-2xl text-ink leading-tight">
                Gebruik de app volledig vrij.
              </h1>
            </div>
            <div className="px-7 py-6 space-y-4 text-sm font-semibold text-ink-soft leading-relaxed">
              <p>
                Jij bent een van de eerste gebruikers van tafelvierkant — en dat betekent dat je
                nu <strong className="text-ink">volledige en onbeperkte toegang</strong> hebt tot alle functies, zonder dat je iets hoeft te doen.
              </p>
              <p>
                Binnenkort lanceren we een 90-dagen licentiesysteem op basis van
                <em className="text-ink"> Pay What You Want</em> — waarbij jij kiest hoeveel je het waard vindt.
                Zodra dat systeem klaar is, laten we je weten hoe je een licentie kunt activeren.
              </p>
              <div className="flex items-start gap-3 bg-brand-tint/60 border border-brand-soft/60 rounded-xl px-4 py-3.5">
                <Clock className="w-4 h-4 text-brand flex-shrink-0 mt-0.5" />
                <p className="text-ink-soft">
                  Tot die tijd: <strong className="text-ink">geniet en oefen gerust.</strong> Dankjewel om erbij te zijn!
                </p>
              </div>
            </div>
            <div className="px-7 pb-6 flex flex-col sm:flex-row gap-3">
              <Link
                to="/oefenen"
                className="flex-1 flex items-center justify-center gap-2 py-3 bg-brand hover:bg-brand-dark text-white font-fredoka font-semibold rounded-xl shadow transition-all hover:-translate-y-0.5"
              >
                Start oefenen <ArrowRight className="w-4 h-4" />
              </Link>
              <button
                onClick={() => navigate(-1)}
                className="flex-1 flex items-center justify-center gap-2 py-3 bg-white hover:bg-brand-tint text-ink font-fredoka font-semibold rounded-xl border border-line transition-all hover:-translate-y-0.5"
              >
                Terug
              </button>
            </div>
          </div>
          <p className="mt-5 text-center text-xs font-semibold text-ink-soft">
            Vragen of feedback?{' '}
            <a href="mailto:info@bijleren.eu" className="text-brand hover:text-brand-dark underline">
              info@bijleren.eu
            </a>
          </p>
          <LegalLinks />
        </div>
      </div>
    );
  }

  // ── Admin: full checkout UI ───────────────────────────────────────────────
  const alreadyQueued = purchaseState?.hasQueued === true;

  return (
    <div className="min-h-screen bg-cream flex flex-col items-center justify-center px-4 py-16">
      <div className="w-full max-w-xl space-y-5">

        <div className="text-center">
          <div className="flex justify-center mb-4">
            <div className="w-16 h-16 rounded-2xl bg-brand-tint border-2 border-brand-soft flex items-center justify-center shadow-sm">
              <Sparkles className="w-8 h-8 text-brand" />
            </div>
          </div>
          <h1 className="font-fredoka font-bold text-3xl text-ink mb-1">Licentie verlengen</h1>
          <p className="text-sm font-semibold text-ink-soft">
            90 dagen volledige toegang — jij kiest de prijs
          </p>
        </div>

        {/* School / family dropdown */}
        {schools.length > 0 && (
          <div className="bg-white border border-line rounded-2xl px-5 py-4">
            <label className="block text-xs font-bold text-ink-soft uppercase tracking-wide mb-2">
              Gezin of organisatie
            </label>
            <div className="relative">
              <select
                value={selectedSchoolId}
                onChange={e => setSelectedSchoolId(e.target.value)}
                className="w-full appearance-none bg-brand-tint/40 border border-brand-soft rounded-xl px-4 py-2.5 pr-9 text-sm font-semibold text-ink focus:outline-none focus:ring-2 focus:ring-brand/40 transition-colors"
              >
                <option value="">— Selecteer een gezin of organisatie —</option>
                {schools.map(s => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-soft pointer-events-none" />
            </div>
          </div>
        )}

        {/* Current status bar */}
        {selectedSchool && licenseStatus && (
          <div className="bg-white border border-line rounded-2xl px-5 py-4 flex items-center gap-3">
            <CheckCircle2 className={`w-5 h-5 flex-shrink-0 ${licenseStatus.status === 'active' ? 'text-ok-line' : 'text-ink-soft'}`} />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-ink">{selectedSchool.name}</p>
              {licenseStatus.validUntil ? (
                <p className="text-xs font-semibold text-ink-soft">Toegang tot {fmtDate(licenseStatus.validUntil)}</p>
              ) : (
                <p className="text-xs font-semibold text-ink-soft">Geen actieve licentie</p>
              )}
            </div>
            {alreadyQueued && purchaseState?.queuedUntil && (
              <div className="text-right flex-shrink-0">
                <p className="text-[10px] font-bold text-brand uppercase tracking-wide">Gepland</p>
                <p className="text-xs font-semibold text-ink">{fmtDate(purchaseState.queuedUntil)}</p>
              </div>
            )}
          </div>
        )}

        {alreadyQueued ? (
          <div className="bg-white border border-line rounded-2xl overflow-hidden shadow-sm">
            <div className="bg-brand-tint border-b border-brand-soft px-6 py-5 flex items-start gap-3">
              <Clock className="w-5 h-5 text-brand flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-fredoka font-bold text-base text-ink">Volgende periode al ingepland</p>
                <p className="text-sm font-semibold text-ink-soft mt-1 leading-relaxed">
                  Je hebt de volgende periode al verlengd t.e.m.{' '}
                  <strong className="text-ink">{fmtDate(purchaseState?.queuedUntil ?? null)}</strong>.
                  Je kunt pas opnieuw verlengen als die periode aanbreekt.
                </p>
              </div>
            </div>
            <div className="px-6 py-4">
              <Link
                to="/oefenen"
                className="w-full flex items-center justify-center gap-2 py-3 bg-brand hover:bg-brand-dark text-white font-fredoka font-semibold rounded-xl transition-all hover:-translate-y-0.5"
              >
                Naar de app <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        ) : (
          <div className="bg-white border border-line rounded-2xl overflow-hidden shadow-sm">
            <div className="px-6 pt-6 pb-4">
              <p className="font-fredoka font-semibold text-base text-ink mb-4">Kies je bijdrage</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {TIERS.map(t => {
                  const selected = selectedTier === t.tier;
                  return (
                    <button
                      key={t.tier}
                      onClick={() => setSelectedTier(t.tier)}
                      className={`relative rounded-xl border p-3 text-left transition-all hover:shadow-md focus:outline-none ${
                        selected
                          ? 'border-brand bg-brand-tint ring-2 ring-brand shadow-sm'
                          : t.recommended
                          ? 'border-brand-soft bg-brand-tint/40 hover:border-brand'
                          : 'border-line bg-white hover:border-brand-soft'
                      }`}
                    >
                      {'recommended' in t && t.recommended && (
                        <div className="absolute -top-2.5 left-1/2 -translate-x-1/2">
                          <span className="bg-brand text-white text-[9px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                            <Star className="w-2 h-2" /> Aanbevolen
                          </span>
                        </div>
                      )}
                      <div className={`font-fredoka font-bold text-xl ${selected || ('recommended' in t && t.recommended) ? 'text-brand' : 'text-ink'}`}>
                        {t.label}
                      </div>
                      <div className={`text-[10px] font-bold mt-0.5 ${selected || ('recommended' in t && t.recommended) ? 'text-brand/70' : 'text-ink-soft'}`}>
                        {t.monthly}
                      </div>
                      <div className={`font-fredoka font-semibold text-xs mt-1 ${selected || ('recommended' in t && t.recommended) ? 'text-brand' : 'text-ink'}`}>
                        {t.name}
                      </div>
                      <p className="text-[10px] font-semibold text-ink-soft leading-snug mt-0.5">{t.desc}</p>
                      {selected && (
                        <div className="absolute top-2 right-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-brand" />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {error && (
              <div className="mx-6 mb-4 flex items-start gap-2 bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm font-semibold text-red-700">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                {error}
              </div>
            )}

            <div className="px-6 pb-6 flex flex-col gap-2.5">
              <button
                onClick={handleCheckout}
                disabled={!selectedTier || loading || !selectedSchool}
                className="w-full flex items-center justify-center gap-2 py-3.5 bg-brand hover:bg-brand-dark disabled:opacity-50 disabled:cursor-not-allowed text-white font-fredoka font-semibold text-base rounded-xl shadow transition-all hover:-translate-y-0.5 disabled:hover:translate-y-0"
              >
                {loading ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> Even geduld…</>
                ) : selectedTier === 'solidair' ? (
                  <>Activeer gratis licentie <ArrowRight className="w-4 h-4" /></>
                ) : (
                  <>Betalen via Stripe <ArrowRight className="w-4 h-4" /></>
                )}
              </button>
              {!selectedSchool && (
                <p className="text-center text-xs font-semibold text-amber-600">
                  Selecteer eerst een gezin of organisatie hierboven.
                </p>
              )}
              <p className="text-center text-xs font-semibold text-ink-soft">
                Geen automatische verlenging · Veilig betalen via Stripe
              </p>
            </div>
          </div>
        )}

        <p className="text-center text-xs font-semibold text-ink-soft">
          Vragen?{' '}
          <a href="mailto:info@bijleren.eu" className="text-brand hover:text-brand-dark underline">
            info@bijleren.eu
          </a>
        </p>

        <LegalLinks />
      </div>
    </div>
  );
}
