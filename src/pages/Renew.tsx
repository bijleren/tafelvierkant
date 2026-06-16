import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight, Heart, Sparkles, Clock, Star, Loader2, CheckCircle2,
  AlertCircle, ChevronDown, History, CalendarDays,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useStudent } from '../contexts/StudentContext';
import { supabase } from '../lib/supabase';
import { isAdmin } from '../lib/isAdmin';
import LegalLinks from '../components/app/LegalLinks';

const TIERS = [
  { tier: 'solidair',   label: '€0',    monthly: 'gratis',       name: 'Solidair',    desc: 'Voor wie nu niet kan bijdragen' },
  { tier: 'support',    label: '€7,50', monthly: '€2,50/maand',  name: 'Steun',       desc: 'Kleine bijdrage, dekt een deel van de hostingkosten' },
  { tier: 'minimum',    label: '€15',   monthly: '€5/maand',     name: 'Budget',      desc: 'Basisexploitatie van het platform' },
  { tier: 'basis',      label: '€25',   monthly: '≈€8,33/maand', name: 'Basis',       desc: 'Aanbevolen bijdrage, hiermee blijft het project groeien', recommended: true },
  { tier: 'growth',     label: '€45',   monthly: '€15/maand',    name: 'Groei',       desc: 'Steunt nieuwe functies en uitbreidingen' },
  { tier: 'ambassador', label: '€90',   monthly: '€30/maand',    name: 'Ambassadeur', desc: 'Maakt het mogelijk om anderen mee te dragen' },
] as const;

const TIER_LABELS: Record<string, string> = {
  solidair: 'Solidair', support: 'Steun', minimum: 'Budget',
  basis: 'Basis', growth: 'Groei', ambassador: 'Ambassadeur',
};

function fmtDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('nl-BE', { day: 'numeric', month: 'long', year: 'numeric' });
}

function fmtEur(cents: number | null | undefined): string {
  if (cents == null) return '—';
  return new Intl.NumberFormat('nl-BE', { style: 'currency', currency: 'EUR' }).format(cents / 100);
}

interface SchoolLicenseStatus {
  status: string;
  valid_until: string | null;
  days_remaining: number | null;
  tier_chosen: string | null;
}

interface PurchaseStateRow {
  covered_until: string | null;
  has_active: boolean;
  has_queued: boolean;
  can_purchase: boolean;
  queued_from: string | null;
  queued_until: string | null;
}

interface PurchaseHistoryRow {
  license_id: string;
  purchased_at: string;
  school_id: string;
  tier_chosen: string | null;
  amount_cents: number | null;
  valid_from: string;
  valid_until: string;
  is_current: boolean;
  is_queued: boolean;
}

export default function Renew() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { schools, activeSchool } = useStudent();
  const admin = isAdmin(user);

  // Only family and organisation types can renew here
  const eligibleSchools = schools.filter(
    s => s.organization_type === 'family' || s.organization_type === 'organisation',
  );

  const defaultId = eligibleSchools.find(s => s.id === activeSchool?.id)?.id
    ?? eligibleSchools[0]?.id
    ?? '';

  const [selectedSchoolId, setSelectedSchoolId] = useState<string>(defaultId);
  const selectedSchool = eligibleSchools.find(s => s.id === selectedSchoolId) ?? null;

  const [selectedTier, setSelectedTier] = useState<string | null>(null);
  const [herroepingAccepted, setHerroepingAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Per-school data fetched independently of LicenseContext
  const [licenseStatus, setLicenseStatus] = useState<SchoolLicenseStatus | null>(null);
  const [purchaseState, setPurchaseState] = useState<PurchaseStateRow | null>(null);
  const [history, setHistory] = useState<PurchaseHistoryRow[]>([]);
  const [dataLoading, setDataLoading] = useState(false);

  useEffect(() => {
    if (!selectedSchoolId || !user) {
      setLicenseStatus(null);
      setPurchaseState(null);
      setHistory([]);
      return;
    }
    setDataLoading(true);
    Promise.all([
      supabase.rpc('school_license_status',  { p_school_id: selectedSchoolId, p_product: 'woordenschat' }),
      supabase.rpc('family_purchase_state',  { p_school_id: selectedSchoolId, p_product: 'woordenschat' }),
      supabase.rpc('user_purchase_history',  { p_user_id: user.id, p_limit: 20 }),
    ]).then(([statusRes, psRes, histRes]) => {
      const sr = Array.isArray(statusRes.data) ? statusRes.data[0] : statusRes.data;
      setLicenseStatus(sr ?? null);

      const pr = Array.isArray(psRes.data) ? psRes.data[0] : psRes.data;
      setPurchaseState(pr ?? null);

      const all = (histRes.data ?? []) as PurchaseHistoryRow[];
      setHistory(all.filter(r => r.school_id === selectedSchoolId));

      setDataLoading(false);
    });
  }, [selectedSchoolId, user]);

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
      if (fnErr) {
        // Try to extract the actual error detail from the edge function response
        let detail: string | null = null;
        try {
          const body = await (fnErr as { context?: Response }).context?.json();
          detail = body?.detail ?? body?.error ?? null;
        } catch { /* ignore */ }
        throw new Error(detail ?? fnErr.message ?? 'Er ging iets mis. Probeer opnieuw.');
      }
      if (data?.status === 'checkout' && data?.url) { window.location.href = data.url; return; }
      if (data?.status === 'granted')               { navigate('/renew/success');        return; }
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

  // ── Non-admin: beta-tester message ───────────────────────────────────────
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
  const alreadyQueued = purchaseState?.has_queued === true;
  const statusColor = licenseStatus?.status === 'active' ? 'text-ok-line'
    : licenseStatus?.status === 'trial' ? 'text-brand'
    : 'text-ink-soft';

  return (
    <div className="min-h-screen bg-cream flex flex-col items-center px-4 py-16">
      <div className="w-full max-w-xl space-y-5">

        {/* Header */}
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

        {/* Dropdown: family / organisation only */}
        {eligibleSchools.length > 0 ? (
          <div className="bg-white border border-line rounded-2xl px-5 py-4">
            <label className="block text-xs font-bold text-ink-soft uppercase tracking-wide mb-2">
              Gezin of organisatie
            </label>
            <div className="relative">
              <select
                value={selectedSchoolId}
                onChange={e => { setSelectedSchoolId(e.target.value); setSelectedTier(null); setHerroepingAccepted(false); setError(null); }}
                className="w-full appearance-none bg-brand-tint/40 border border-brand-soft rounded-xl px-4 py-2.5 pr-9 text-sm font-semibold text-ink focus:outline-none focus:ring-2 focus:ring-brand/40 transition-colors"
              >
                <option value="">— Selecteer een gezin of organisatie —</option>
                {eligibleSchools.map(s => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-soft pointer-events-none" />
            </div>
          </div>
        ) : (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl px-5 py-4 text-sm font-semibold text-amber-700">
            Je hebt geen gekoppeld gezin of organisatie. Scholen kunnen geen licentie verlengen via dit formulier.
          </div>
        )}

        {/* Current license status */}
        {selectedSchool && (
          <div className="bg-white border border-line rounded-2xl overflow-hidden shadow-sm">
            <div className="px-5 py-3 border-b border-line bg-white">
              <p className="text-xs font-bold text-ink-soft uppercase tracking-wide">Huidige licentie</p>
            </div>
            {dataLoading ? (
              <div className="px-5 py-4 flex items-center gap-2 text-sm font-semibold text-ink-soft">
                <Loader2 className="w-4 h-4 animate-spin" /> Laden…
              </div>
            ) : (
              <div className="px-5 py-4 flex items-center gap-4">
                <CheckCircle2 className={`w-6 h-6 flex-shrink-0 ${statusColor}`} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-ink">{selectedSchool.name}</p>
                  {licenseStatus?.valid_until ? (
                    <p className="text-sm font-semibold text-ink-soft">
                      Actief tot{' '}
                      <span className="text-ink font-bold">{fmtDate(licenseStatus.valid_until)}</span>
                      {licenseStatus.days_remaining != null && (
                        <span className="ml-1.5 text-xs text-ink-soft">
                          ({licenseStatus.days_remaining} dag{licenseStatus.days_remaining !== 1 ? 'en' : ''} resterend)
                        </span>
                      )}
                    </p>
                  ) : (
                    <p className="text-sm font-semibold text-ink-soft">Geen actieve licentie</p>
                  )}
                  {licenseStatus?.tier_chosen && (
                    <p className="text-xs font-semibold text-ink-soft mt-0.5">
                      Tier: {TIER_LABELS[licenseStatus.tier_chosen] ?? licenseStatus.tier_chosen}
                    </p>
                  )}
                </div>
                {alreadyQueued && purchaseState?.queued_until && (
                  <div className="text-right flex-shrink-0 bg-brand-tint rounded-xl px-3 py-2">
                    <p className="text-[10px] font-bold text-brand uppercase tracking-wide">Gepland</p>
                    <p className="text-xs font-bold text-ink">{fmtDate(purchaseState.queued_until)}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Already queued — block new purchase */}
        {selectedSchool && alreadyQueued ? (
          <div className="bg-white border border-line rounded-2xl overflow-hidden shadow-sm">
            <div className="bg-brand-tint border-b border-brand-soft px-6 py-5 flex items-start gap-3">
              <Clock className="w-5 h-5 text-brand flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-fredoka font-bold text-base text-ink">Volgende periode al ingepland</p>
                <p className="text-sm font-semibold text-ink-soft mt-1 leading-relaxed">
                  Je hebt de volgende periode al verlengd t.e.m.{' '}
                  <strong className="text-ink">{fmtDate(purchaseState?.queued_until)}</strong>.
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
        ) : selectedSchool ? (
          /* Tier chooser */
          <div className="bg-white border border-line rounded-2xl overflow-hidden shadow-sm">
            <div className="px-6 pt-6 pb-4">
              <div className="flex items-baseline justify-between mb-4">
                <p className="font-fredoka font-semibold text-base text-ink">Kies je bijdrage</p>
                <p className="text-[11px] font-semibold text-ink-soft">incl. 21% btw</p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {TIERS.map(t => {
                  const sel = selectedTier === t.tier;
                  const rec = 'recommended' in t && t.recommended;
                  return (
                    <button
                      key={t.tier}
                      onClick={() => setSelectedTier(t.tier)}
                      className={`relative rounded-xl border p-3 text-left transition-all hover:shadow-md focus:outline-none ${
                        sel ? 'border-brand bg-brand-tint ring-2 ring-brand shadow-sm'
                          : rec ? 'border-brand-soft bg-brand-tint/40 hover:border-brand'
                          : 'border-line bg-white hover:border-brand-soft'
                      }`}
                    >
                      {rec && (
                        <div className="absolute -top-2.5 left-1/2 -translate-x-1/2">
                          <span className="bg-brand text-white text-[9px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                            <Star className="w-2 h-2" /> Aanbevolen
                          </span>
                        </div>
                      )}
                      <div className={`font-fredoka font-bold text-xl ${sel || rec ? 'text-brand' : 'text-ink'}`}>{t.label}</div>
                      <div className={`text-[10px] font-bold mt-0.5 ${sel || rec ? 'text-brand/70' : 'text-ink-soft'}`}>{t.monthly}</div>
                      <div className={`font-fredoka font-semibold text-xs mt-1 ${sel || rec ? 'text-brand' : 'text-ink'}`}>{t.name}</div>
                      <p className="text-[10px] font-semibold text-ink-soft leading-snug mt-0.5">{t.desc}</p>
                      {sel && <CheckCircle2 className="absolute top-2 right-2 w-3.5 h-3.5 text-brand" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {error && (
              <div className="mx-6 mb-4 flex items-start gap-2 bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm font-semibold text-red-700">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" /> {error}
              </div>
            )}

            {(() => {
              const base = licenseStatus?.valid_until
                ? new Date(Math.max(Date.now(), new Date(licenseStatus.valid_until).getTime()))
                : new Date();
              const until = new Date(base);
              until.setDate(until.getDate() + 90);
              const untilStr = until.toLocaleDateString('nl-BE', { day: 'numeric', month: 'long', year: 'numeric' });
              return (
            <div className="px-6 pb-6 flex flex-col gap-2.5">
              <div className="flex items-center justify-center gap-2 py-2.5 bg-brand-tint/60 border border-brand-soft/60 rounded-xl text-sm font-semibold text-ink">
                <CalendarDays className="w-4 h-4 text-brand flex-shrink-0" />
                Licentie geldig tot <strong className="text-brand">{untilStr}</strong>
              </div>

              {/* EU herroepingsrecht — mandatory consent */}
              <div className={`rounded-xl border px-4 py-3.5 transition-colors ${herroepingAccepted ? 'bg-green-50 border-green-200' : 'bg-amber-50 border-amber-200'}`}>
                <p className="text-[11px] font-bold text-ink uppercase tracking-wide mb-2">
                  Onmiddellijke toegang &amp; herroepingsrecht
                </p>
                <p className="text-xs font-semibold text-ink-soft leading-relaxed mb-3">
                  Je krijgt direct na bevestiging toegang tot de digitale dienst (90 dagen platformtoegang).
                  Volgens EU-consumentenrecht moet je hiervoor uitdrukkelijk instemmen.
                </p>
                <label className="flex items-start gap-2.5 cursor-pointer group">
                  <input
                    type="checkbox"
                    checked={herroepingAccepted}
                    onChange={e => setHerroepingAccepted(e.target.checked)}
                    className="mt-0.5 w-4 h-4 flex-shrink-0 accent-brand cursor-pointer"
                  />
                  <span className="text-xs font-semibold text-ink leading-relaxed group-hover:text-brand transition-colors">
                    Ik geef uitdrukkelijk toestemming voor onmiddellijke uitvoering van deze overeenkomst
                    en ik aanvaard dat ik daardoor mijn wettelijk herroepingsrecht van 14 dagen verlies
                    zodra de dienst start.
                  </span>
                </label>
                <details className="mt-2.5">
                  <summary className="text-[11px] font-bold text-brand cursor-pointer hover:text-brand-dark transition-colors select-none">
                    Meer informatie over je herroepingsrecht
                  </summary>
                  <div className="mt-2 text-[11px] font-semibold text-ink-soft leading-relaxed space-y-1.5">
                    <p>
                      Bij digitale diensten die onmiddellijk worden uitgevoerd, vervalt het wettelijk herroepingsrecht
                      van 14 dagen zodra de uitvoering met jouw uitdrukkelijke voorafgaande toestemming is begonnen
                      (art.&nbsp;VI.53, 13°&nbsp;WER).
                    </p>
                    <p>
                      Als je deze toestemming niet geeft, kunnen we de toegang niet onmiddellijk activeren.
                      Voor vragen of een verzoek tot terugbetaling — ook na de waiver — kun je altijd contact opnemen via{' '}
                      <a href="mailto:info@bijleren.eu" className="text-brand underline hover:text-brand-dark">info@bijleren.eu</a>.
                      We behandelen elke vraag eerlijk en kijken naar de specifieke situatie.
                    </p>
                  </div>
                </details>
              </div>

              <button
                onClick={handleCheckout}
                disabled={!selectedTier || !herroepingAccepted || loading}
                className="w-full flex items-center justify-center gap-2 py-3.5 bg-brand hover:bg-brand-dark disabled:opacity-50 disabled:cursor-not-allowed text-white font-fredoka font-semibold text-base rounded-xl shadow transition-all hover:-translate-y-0.5 disabled:hover:translate-y-0"
              >
                {loading ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> Even geduld…</>
                ) : (
                  <>Verleng nu <ArrowRight className="w-4 h-4" /></>
                )}
              </button>
              <p className="text-center text-xs font-semibold text-ink-soft">
                Betalingen verlopen veilig via Stripe (kaart of Bancontact). Kies je Solidair, dan activeren we meteen — zonder betaling.
              </p>
            </div>
              );
            })()}
          </div>
        ) : null}

        {/* Purchase history */}
        {selectedSchool && history.length > 0 && (
          <div className="bg-white border border-line rounded-2xl overflow-hidden shadow-sm">
            <div className="px-5 py-3 border-b border-line flex items-center gap-2">
              <History className="w-4 h-4 text-ink-soft" />
              <p className="text-xs font-bold text-ink-soft uppercase tracking-wide">Aankoopgeschiedenis</p>
            </div>
            <ul className="divide-y divide-line">
              {history.map(row => (
                <li key={row.license_id} className="px-5 py-3.5 flex items-center gap-3">
                  <div className={`w-2 h-2 rounded-full flex-shrink-0 ${row.is_current ? 'bg-ok-line' : row.is_queued ? 'bg-brand' : 'bg-line'}`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-ink">
                        {row.tier_chosen ? (TIER_LABELS[row.tier_chosen] ?? row.tier_chosen) : '—'}
                      </span>
                      {row.amount_cents != null && (
                        <span className="text-xs font-semibold text-ink-soft">{fmtEur(row.amount_cents)}</span>
                      )}
                      {row.is_current && (
                        <span className="text-[10px] font-bold text-ok-line bg-green-50 border border-green-200 px-1.5 py-0.5 rounded-full">Actief</span>
                      )}
                      {row.is_queued && (
                        <span className="text-[10px] font-bold text-brand bg-brand-tint border border-brand-soft px-1.5 py-0.5 rounded-full">Gepland</span>
                      )}
                    </div>
                    <div className="flex items-center gap-1 mt-0.5 text-xs font-semibold text-ink-soft">
                      <CalendarDays className="w-3 h-3" />
                      {fmtDate(row.valid_from)} – {fmtDate(row.valid_until)}
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0 text-[10px] font-semibold text-ink-soft">
                    {new Date(row.purchased_at).toLocaleDateString('nl-BE', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </div>
                </li>
              ))}
            </ul>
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
