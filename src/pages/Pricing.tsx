import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight, CheckCircle2, School, Heart, RefreshCw,
  Shield, Star, Sparkles, Building2, Home, Clock, Loader2,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useStudent } from '../contexts/StudentContext';
import { supabase } from '../lib/supabase';
import { isAdmin } from '../lib/isAdmin';
import LegalLinks from '../components/app/LegalLinks';

// ─── Price tiers ──────────────────────────────────────────────────────────────

const TIERS = [
  {
    tier: 'solidair',
    name: 'Solidair',
    amount: 0,
    label: '€0',
    desc: 'Voor wie nu niet kan bijdragen',
    color: 'bg-white border-line',
    textColor: 'text-ink-soft',
  },
  {
    tier: 'support',
    name: 'Steun',
    amount: 7.5,
    label: '€7,50',
    desc: 'Kleine bijdrage, dekt een deel van de hostingkosten',
    color: 'bg-white border-line',
    textColor: 'text-ink-soft',
  },
  {
    tier: 'minimum',
    name: 'Budget',
    amount: 15,
    label: '€15',
    desc: 'Basisexploitatie van het platform',
    color: 'bg-white border-line',
    textColor: 'text-ink-soft',
  },
  {
    tier: 'basis',
    name: 'Basis',
    amount: 25,
    label: '€25',
    desc: 'Aanbevolen bijdrage, hiermee blijft het project groeien',
    color: 'bg-brand-tint border-brand-soft',
    textColor: 'text-brand',
    recommended: true,
  },
  {
    tier: 'growth',
    name: 'Groei',
    amount: 45,
    label: '€45',
    desc: 'Steunt nieuwe functies en uitbreidingen',
    color: 'bg-white border-line',
    textColor: 'text-ink-soft',
  },
  {
    tier: 'ambassador',
    name: 'Ambassadeur',
    amount: 90,
    label: '€90',
    desc: 'Maakt het mogelijk om anderen mee te dragen',
    color: 'bg-white border-line',
    textColor: 'text-ink-soft',
  },
];

// ─── Features ────────────────────────────────────────────────────────────────

const FEATURES = [
  'Toegang tot alle bijleer-apps voor ouders',
  'Altijd de laatste versie en de nieuwe tools — elke uitbreiding die we toevoegen, krijg je automatisch',
];

// ─── PWYW reasons ────────────────────────────────────────────────────────────

const PWYW_REASONS = [
  {
    title: 'Geen drempel.',
    body: 'Een gezin met een krap budget en een gezin met meer ademruimte krijgen exact dezelfde toegang. Niemand wordt buitengesloten omdat de prijs te hoog ligt.',
  },
  {
    title: 'Solidariteit ingebouwd.',
    body: 'Wie meer geeft, draagt mee voor wie minder kan. Dat is niet een leuk extraatje — dat is hoe het platform overeind blijft.',
  },
  {
    title: 'Wij blijven scherp.',
    body: 'Als je elke 90 dagen opnieuw beslist, kunnen wij niet op autopilot zitten. We moeten het waard maken — telkens weer.',
  },
  {
    title: 'Vertrouwen, geen contract.',
    body: 'Geen automatische incasso, geen lange opzegtermijnen, geen abonnementsval. Jij bepaalt of we de moeite waard zijn.',
  },
];

// ─── Trust signals ────────────────────────────────────────────────────────────

const TRUST = [
  { icon: '🔒', text: 'Geen advertenties, geen dataverkoop' },
  { icon: '🇧🇪', text: 'Belgische ontwikkeling door Bijleren BV (Leuven)' },
  { icon: '✅', text: 'Volledig GDPR-conform — leerlingengegevens blijven privé' },
  { icon: '👪', text: 'Eén abonnement voor het hele gezin of de hele organisatie' },
  { icon: '📩', text: 'Vragen? Mail ons via info@bijleren.eu' },
];

// ─── Page ────────────────────────────────────────────────────────────────────

export default function Pricing() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { activeSchool } = useStudent();
  const admin = isAdmin(user);
  const [checkingOut, setCheckingOut] = useState<string | null>(null);

  async function handleTierCheckout(tier: string) {
    if (!activeSchool) {
      navigate('/renew');
      return;
    }
    setCheckingOut(tier);
    try {
      const origin = window.location.origin;
      const { data, error: fnErr } = await supabase.functions.invoke('create-checkout', {
        body: {
          tier,
          school_id:   activeSchool.id,
          success_url: `${origin}/renew/success?session_id={CHECKOUT_SESSION_ID}`,
          cancel_url:  `${origin}/pricing?canceled=1`,
        },
      });
      if (fnErr) throw fnErr;
      if (data?.status === 'checkout' && data?.url) { window.location.href = data.url; return; }
      if (data?.status === 'granted') { navigate('/renew/success'); return; }
      navigate('/renew');
    } catch {
      navigate('/renew');
    } finally {
      setCheckingOut(null);
    }
  }

  return (
    <div className="min-h-screen bg-cream font-nunito">

      {/* ── Beta tester banner ── */}
      <section className="max-w-3xl mx-auto px-6 pt-10 pb-2">
        <div className="bg-white border-2 border-brand-soft rounded-2xl shadow-sm overflow-hidden">
          <div className="bg-brand-tint px-6 py-4 flex items-center gap-3 border-b border-brand-soft">
            <div className="w-9 h-9 rounded-xl bg-white border border-brand-soft flex items-center justify-center flex-shrink-0 shadow-sm">
              <Heart className="w-4 h-4 text-brand" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold text-brand uppercase tracking-widest">Bètatester</span>
              </div>
              <p className="font-fredoka font-bold text-base text-ink leading-tight">Gebruik de app volledig vrij.</p>
            </div>
          </div>
          <div className="px-6 py-4 space-y-2 text-sm font-semibold text-ink-soft leading-relaxed">
            <p>
              Jij bent een van de eerste gebruikers van tafelvierkant — en dat betekent dat je nu{' '}
              <strong className="text-ink">volledige en onbeperkte toegang</strong> hebt tot alle functies, zonder dat je iets hoeft te doen.
            </p>
            <div className="flex items-start gap-2.5 bg-brand-tint/60 border border-brand-soft/60 rounded-xl px-4 py-3">
              <Clock className="w-4 h-4 text-brand flex-shrink-0 mt-0.5" />
              <p>
                Zodra het licentiesysteem hieronder live gaat, laten we je weten.{' '}
                <strong className="text-ink">Geniet en oefen gerust. Dankjewel om erbij te zijn!</strong>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Hero ── */}
      <section className="max-w-3xl mx-auto px-6 pt-10 pb-10 text-center">
        <div className="inline-flex items-center gap-2 bg-brand-tint border border-brand-soft rounded-full px-4 py-1.5 mb-5">
          <Heart className="w-3.5 h-3.5 text-brand" />
          <span className="text-xs font-bold text-brand uppercase tracking-wide">Pay What You Want</span>
        </div>
        <h1 className="font-fredoka font-bold text-4xl sm:text-5xl text-ink mb-4 leading-tight">
          90 dagen toegang —<br className="hidden sm:block" /> jij kiest de prijs
        </h1>
        <p className="text-lg font-semibold text-ink-soft max-w-2xl mx-auto leading-relaxed">
          Eén bijdrage = 90 dagen volledige toegang voor je hele gezin of de hele organisatie.
          Geen prijs per gebruiker, geen extra licentiekosten per kind of medewerker —
          wie tot je gezin of organisatie behoort, kan mee.
        </p>
      </section>

      {/* ── Price tiers ── */}
      <section className="max-w-4xl mx-auto px-6 pb-6">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {TIERS.map(tier => (
            <div
              key={tier.name}
              className={`relative rounded-2xl border p-4 flex flex-col gap-1.5 transition-shadow hover:shadow-md ${tier.color} ${tier.recommended ? 'ring-2 ring-brand shadow-md' : ''}`}
            >
              {tier.recommended && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <span className="bg-brand text-white text-[10px] font-bold px-3 py-1 rounded-full shadow flex items-center gap-1">
                    <Star className="w-2.5 h-2.5" /> Aanbevolen
                  </span>
                </div>
              )}
              <div className={`font-fredoka font-bold text-2xl ${tier.recommended ? 'text-brand' : 'text-ink'}`}>{tier.label}</div>
              <div className={`font-fredoka font-semibold text-sm ${tier.recommended ? 'text-brand' : 'text-ink'}`}>{tier.name}</div>
              <p className="text-xs font-semibold text-ink-soft leading-snug">{tier.desc}</p>
              {admin && (
                <button
                  onClick={() => handleTierCheckout(tier.tier)}
                  disabled={checkingOut === tier.tier}
                  className="mt-1.5 w-full flex items-center justify-center gap-1 py-1.5 bg-brand hover:bg-brand-dark disabled:opacity-60 text-white text-[11px] font-bold rounded-lg transition-colors"
                >
                  {checkingOut === tier.tier
                    ? <Loader2 className="w-3 h-3 animate-spin" />
                    : <>{tier.tier === 'solidair' ? 'Activeer gratis' : 'Kies dit bedrag'} <ArrowRight className="w-2.5 h-2.5" /></>
                  }
                </button>
              )}
            </div>
          ))}
        </div>

        {/* CTA row */}
        <div className="mt-5 flex flex-col sm:flex-row items-center gap-3">
          {user ? (
            <Link
              to="/renew"
              className="flex-1 flex items-center justify-center gap-2 py-3.5 bg-brand hover:bg-brand-dark text-white font-fredoka font-semibold text-base rounded-2xl shadow transition-all hover:-translate-y-0.5"
            >
              Start licentie <ArrowRight className="w-4 h-4" />
            </Link>
          ) : (
            <Link
              to="/register"
              className="flex-1 flex items-center justify-center gap-2 py-3.5 bg-brand hover:bg-brand-dark text-white font-fredoka font-semibold text-base rounded-2xl shadow transition-all hover:-translate-y-0.5"
            >
              Registreer en probeer eerst <ArrowRight className="w-4 h-4" />
            </Link>
          )}
        </div>

        <p className="text-center text-xs font-semibold text-ink-soft mt-3">
          Is zelfs het minimumbedrag te veel?{' '}
          <a href="mailto:info@bijleren.eu" className="text-brand underline hover:text-brand-dark">
            Neem contact op voor ons solidariteitsprogramma.
          </a>
        </p>
      </section>

      {/* ── For who: families & orgs vs schools ── */}
      <section className="max-w-4xl mx-auto px-6 py-10">
        <div className="grid sm:grid-cols-2 gap-5">
          {/* Families & orgs */}
          <div className="bg-white border border-line rounded-2xl p-6 shadow-sm flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-brand-tint border border-brand-soft flex items-center justify-center flex-shrink-0">
                <Home className="w-5 h-5 text-brand" />
              </div>
              <div>
                <h2 className="font-fredoka font-semibold text-base text-ink">Gezinnen & organisaties</h2>
                <p className="text-xs font-semibold text-ink-soft">Dezelfde formule, voor iedereen</p>
              </div>
            </div>
            <p className="text-sm font-semibold text-ink-soft leading-relaxed">
              Dezelfde formule werkt voor gezinnen én voor organisaties — denk aan <strong className="text-ink">vzw's, na-schoolse clubs, logopedie-praktijken, bibliotheken, kinderopvang of opvoedingsondersteuning</strong>. Alle kernfuncties zijn inbegrepen, ongeacht het bedrag dat je kiest.
            </p>
            <Link to="/register" className="mt-auto inline-flex items-center gap-1.5 text-sm font-bold text-brand hover:text-brand-dark transition-colors">
              Registreren <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Schools */}
          <div className="bg-white border border-line rounded-2xl p-6 shadow-sm flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center flex-shrink-0">
                <School className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <h2 className="font-fredoka font-semibold text-base text-ink">Scholen</h2>
                <p className="text-xs font-semibold text-ink-soft">Aparte formule, op aanvraag</p>
              </div>
            </div>
            <p className="text-sm font-semibold text-ink-soft leading-relaxed">
              Scholen werken via een aparte formule, <strong className="text-ink">op basis van het aantal leerlingen</strong>. Dit omvat centraal leerlingenbeheer per klas, meerdere leerkrachten, export van resultaten en één vast aanspreekpunt.
            </p>
            <a href="mailto:info@bijleren.eu" className="mt-auto inline-flex items-center gap-1.5 text-sm font-bold text-amber-700 hover:text-amber-800 transition-colors">
              Contact voor een offerte <ArrowRight className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </section>

      {/* ── What's included ── */}
      <section className="bg-white border-t border-b border-line">
        <div className="max-w-3xl mx-auto px-6 py-12">
          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="w-5 h-5 text-brand" />
            <h2 className="font-fredoka font-semibold text-2xl text-ink">Wat zit er allemaal in?</h2>
          </div>
          <p className="text-sm font-semibold text-ink-soft mb-7">
            Alle kernfuncties zijn inbegrepen — ongeacht het bedrag dat je kiest.
          </p>
          <ul className="space-y-3">
            {FEATURES.map(f => (
              <li key={f} className="flex items-start gap-3">
                <CheckCircle2 className="w-4 h-4 text-ok-line flex-shrink-0 mt-1" />
                <span className="text-sm font-semibold text-ink leading-relaxed">{f}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── Why PWYW ── */}
      <section className="max-w-4xl mx-auto px-6 py-12">
        <h2 className="font-fredoka font-semibold text-2xl text-ink mb-2">Waarom Pay-What-You-Want?</h2>
        <p className="text-sm font-semibold text-ink-soft mb-7 max-w-2xl leading-relaxed">
          De meeste platformen vragen één vaste prijs. Wij vragen jou om eerlijk te kiezen wat het je waard is.
          Dat is bewust. Het verandert de relatie tussen ons en jouw gezin of organisatie op vier manieren:
        </p>
        <div className="grid sm:grid-cols-2 gap-4">
          {PWYW_REASONS.map((r, i) => (
            <div key={i} className="bg-white border border-line rounded-2xl p-5 shadow-sm">
              <h3 className="font-fredoka font-semibold text-base text-ink mb-1">{r.title}</h3>
              <p className="text-sm font-semibold text-ink-soft leading-relaxed">{r.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Why 90 days ── */}
      <section className="bg-white border-t border-b border-line">
        <div className="max-w-3xl mx-auto px-6 py-12">
          <div className="flex items-center gap-2 mb-2">
            <RefreshCw className="w-5 h-5 text-brand" />
            <h2 className="font-fredoka font-semibold text-2xl text-ink">Waarom elke 90 dagen verlengen?</h2>
          </div>
          <p className="text-sm font-semibold text-ink-soft mb-5 leading-relaxed">
            De keuze voor 90 dagen is geen factureringstruc — het is de kern van ons model.
            Een abonnement waar je je voor inschrijft en dan vergeet, is precies wat we niet willen zijn.
          </p>
          <div className="space-y-4 mb-6">
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-full bg-brand-tint border border-brand-soft flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-xs font-bold text-brand">1</span>
              </div>
              <div>
                <p className="text-sm font-bold text-ink">Het houdt ons verantwoordelijk.</p>
                <p className="text-sm font-semibold text-ink-soft leading-relaxed">Als we stoppen met leveren, stop jij met betalen. Geen verstopte automatische verlenging die je vergeet op te zeggen.</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-full bg-brand-tint border border-brand-soft flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-xs font-bold text-brand">2</span>
              </div>
              <div>
                <p className="text-sm font-bold text-ink">Het houdt jou bewust.</p>
                <p className="text-sm font-semibold text-ink-soft leading-relaxed">Je kiest actief voor het platform — niet uit gewoonte, maar omdat je kind, je leerlingen of je deelnemers er nog steeds vooruitgang in maken.</p>
              </div>
            </div>
          </div>
          <div className="bg-brand-tint border border-brand-soft rounded-2xl p-5 text-sm font-semibold text-ink-soft leading-relaxed">
            We sturen je een vriendelijke herinnering voordat je periode eindigt, zodat je rustig kan beslissen.
            Wil je niet verlengen? Dan stopt de toegang gewoon — geen telefoongesprek met een retentieteam,
            geen "wachten op een opzegbevestiging". Je gegevens blijven veilig bewaard, mocht je later terugkomen.
          </div>
        </div>
      </section>

      {/* ── Trust & safety ── */}
      <section className="max-w-3xl mx-auto px-6 py-10">
        <div className="flex items-center gap-2 mb-5">
          <Shield className="w-5 h-5 text-brand" />
          <h2 className="font-fredoka font-semibold text-xl text-ink">Veilig en eerlijk</h2>
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          {TRUST.map((t, i) => (
            <div key={i} className="flex items-start gap-3 bg-white border border-line rounded-xl px-4 py-3">
              <span className="text-lg leading-none flex-shrink-0 mt-0.5">{t.icon}</span>
              <span className="text-sm font-semibold text-ink-soft leading-snug">{t.text}</span>
            </div>
          ))}
        </div>
      </section>

      {/* ── Personal note ── */}
      <section className="max-w-3xl mx-auto px-6 pb-12">
        <div className="bg-white border border-line rounded-2xl shadow-sm overflow-hidden">
          <div className="bg-brand-tint border-b border-brand-soft px-6 py-4 flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-brand flex items-center justify-center flex-shrink-0">
              <Heart className="w-4 h-4 text-white" />
            </div>
            <div>
              <p className="font-fredoka font-semibold text-base text-ink">Een persoonlijke noot</p>
              <p className="text-xs font-semibold text-ink-soft">— Lucas & het Bijleren-team</p>
            </div>
          </div>
          <div className="px-6 py-6 space-y-4 text-sm font-semibold text-ink-soft leading-relaxed">
            <p>
              Achter Bijleer zit geen anoniem techbedrijf. Het is gemaakt door een klein Belgisch team —
              leerkrachten, ontwikkelaars, logopedisten, ouders — dat al jaren dag in dag uit werkt aan
              oefenmateriaal dat écht het verschil maakt voor kinderen.
            </p>
            <p>
              Elke oefening, elke klank-bewegingskoppeling, elke voortgangsgrafiek heeft tientallen herwerkingen
              achter de rug. We testen met echte leerlingen, vragen feedback aan leerkrachten en logopedisten,
              en bouwen verder op wetenschappelijke inzichten over hoe kinderen leren lezen en schrijven.
              Het is geen project van zes maanden — het is een ambacht waar we al jaren elke dag tijd, energie en zorg in steken.
            </p>
            <p>
              We geloven sterk in open leren. Kennis hoort niet weggesloten achter een dure paywall.
              Een kind dat thuis geen budget heeft voor extra ondersteuning verdient exact dezelfde kansen
              als een kind uit een gezin dat het wel ruim heeft. Daarom werkt dit platform op basis van vertrouwen,
              eerlijkheid en betaalbaarheid — niet op basis van schaarste.
            </p>
            <p>
              Heb je ideeën, materiaal, of een specifieke uitdaging waarvoor je gerichte oefeningen zoekt?
              Werk gerust met ons mee — leerkrachten, logopedisten, onderzoekers, vzw's, ouders.
              Laat van je horen via{' '}
              <a href="mailto:info@bijleren.eu" className="text-brand underline hover:text-brand-dark">info@bijleren.eu</a>.
              De mooiste verbeteringen komen van mensen die in de praktijk staan.
            </p>
            <p className="text-ink font-bold">Dankjewel om er deel van uit te maken.</p>
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="bg-white border-t border-line">
        <div className="max-w-2xl mx-auto px-6 py-12 text-center">
          <h2 className="font-fredoka font-bold text-3xl text-ink mb-2">Klaar om te beginnen?</h2>
          <p className="text-sm font-semibold text-ink-soft mb-7">
            Probeer de app uit en kies daarna wat het je waard is. Geen verplichtingen.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              to="/register"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 bg-brand hover:bg-brand-dark text-white font-fredoka font-semibold text-lg rounded-2xl shadow-md hover:shadow-lg transition-all hover:-translate-y-0.5"
            >
              Registreren <ArrowRight className="w-5 h-5" />
            </Link>
            <Link
              to="/oefenen"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 bg-white hover:bg-brand-tint text-ink font-fredoka font-semibold text-lg rounded-2xl border border-line shadow-sm transition-all hover:-translate-y-0.5"
            >
              Eerst uitproberen
            </Link>
          </div>
        </div>
      </section>

      <LegalLinks />
    </div>
  );
}
