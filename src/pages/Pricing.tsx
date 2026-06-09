import { Link } from 'react-router-dom';
import { CheckCircle2, ArrowRight, School, Users, UserCheck, Zap } from 'lucide-react';
import LegalLinks from '../components/app/LegalLinks';

interface Plan {
  name: string;
  price: string;
  period?: string;
  badge?: string;
  description: string;
  features: string[];
  cta: { label: string; to: string; primary: boolean };
  highlight?: boolean;
}

const PLANS: Plan[] = [
  {
    name: 'Gratis',
    price: '€0',
    description: 'Voor iedereen die gewoon wil oefenen.',
    features: [
      'Tafelvierkant (sleep & tik)',
      'Quiz-modus',
      'Bekijk ingevulde tabel',
      'Tafeltest (zonder opgeslagen resultaten)',
      'Alle tafels van 1 t/m 10',
      'Werkt op tablet en desktop',
    ],
    cta: { label: 'Nu starten', to: '/app', primary: false },
  },
  {
    name: 'Account',
    price: '€0',
    description: 'Gratis account voor leerlingen, ouders en logopedisten.',
    badge: 'Meest gekozen',
    features: [
      'Alles uit Gratis',
      'Oefengeschiedenis per leerling',
      'Tafeltest met gedetailleerde analyse',
      'Overzicht per som: snelheid & fouten',
      'Meerdere leerlingen beheren',
      'Koppeling aan school',
    ],
    cta: { label: 'Gratis registreren', to: '/register', primary: true },
    highlight: true,
  },
  {
    name: 'School',
    price: 'Op aanvraag',
    description: 'Voor scholen met meerdere klassen en leerkrachten.',
    features: [
      'Alles uit Account',
      'Centraal leerlingenbeheer per klas',
      'Meerdere leerkrachten per school',
      'Export van tafeltest-resultaten',
      'Prioritaire ondersteuning',
      'Eén aanspreekpunt voor de school',
    ],
    cta: { label: 'Contact opnemen', to: 'mailto:info@bijleren.eu', primary: false },
  },
];

const FOR_WHO = [
  { icon: <UserCheck className="w-5 h-5" />, who: 'Leerlingen', desc: 'Oefen zelfstandig de tafels, zie je eigen groei terug.' },
  { icon: <Users className="w-5 h-5" />, who: 'Ouders', desc: 'Volg de voortgang van je kind thuis, zonder extra apps.' },
  { icon: <School className="w-5 h-5" />, who: 'Leerkrachten', desc: 'Beheer je klas, volg elke leerling en exporteer resultaten.' },
  { icon: <Zap className="w-5 h-5" />, who: 'Logopedisten', desc: 'Gestructureerde oefening met nauwkeurige tijds- en foutendata.' },
];

export default function Pricing() {
  return (
    <div className="min-h-screen bg-cream">

      {/* Hero */}
      <section className="max-w-3xl mx-auto px-6 pt-14 pb-10 text-center">
        <h1 className="font-fredoka font-bold text-4xl sm:text-5xl text-ink mb-3">Eenvoudige prijzen</h1>
        <p className="text-lg font-semibold text-ink-soft max-w-xl mx-auto">
          Tafelvierkant is gratis te gebruiken. Een account kost niets — en geeft je toegang tot alle analyse-functies.
        </p>
      </section>

      {/* Plans */}
      <section className="max-w-4xl mx-auto px-6 pb-16">
        <div className="grid sm:grid-cols-3 gap-5">
          {PLANS.map(plan => (
            <div
              key={plan.name}
              className={`relative bg-white rounded-2xl border p-6 flex flex-col ${
                plan.highlight
                  ? 'border-brand shadow-lg ring-2 ring-brand/20'
                  : 'border-line shadow-sm'
              }`}
            >
              {plan.badge && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <span className="bg-brand text-white text-xs font-bold px-3 py-1 rounded-full shadow-sm">
                    {plan.badge}
                  </span>
                </div>
              )}

              <div className="mb-5">
                <h2 className="font-fredoka font-semibold text-xl text-ink">{plan.name}</h2>
                <div className="flex items-baseline gap-1 mt-1 mb-2">
                  <span className="font-fredoka font-bold text-3xl text-ink">{plan.price}</span>
                  {plan.period && <span className="text-sm font-semibold text-ink-soft">{plan.period}</span>}
                </div>
                <p className="text-sm font-semibold text-ink-soft leading-relaxed">{plan.description}</p>
              </div>

              <ul className="space-y-2.5 mb-6 flex-1">
                {plan.features.map(f => (
                  <li key={f} className="flex items-start gap-2.5 text-sm font-semibold text-ink">
                    <CheckCircle2 className="w-4 h-4 text-ok-line flex-shrink-0 mt-0.5" />
                    {f}
                  </li>
                ))}
              </ul>

              {plan.cta.to.startsWith('mailto:') ? (
                <a
                  href={plan.cta.to}
                  className={`w-full py-3 rounded-xl font-fredoka font-semibold text-center transition-colors ${
                    plan.cta.primary
                      ? 'bg-brand hover:bg-brand-dark text-white'
                      : 'bg-white hover:bg-brand-tint text-ink border border-line'
                  }`}
                >
                  {plan.cta.label}
                </a>
              ) : (
                <Link
                  to={plan.cta.to}
                  className={`w-full py-3 rounded-xl font-fredoka font-semibold text-center transition-colors block ${
                    plan.cta.primary
                      ? 'bg-brand hover:bg-brand-dark text-white'
                      : 'bg-white hover:bg-brand-tint text-ink border border-line'
                  }`}
                >
                  {plan.cta.label}
                </Link>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* For who */}
      <section className="bg-white border-t border-b border-line">
        <div className="max-w-3xl mx-auto px-6 py-14">
          <h2 className="font-fredoka font-semibold text-2xl text-ink text-center mb-2">Voor wie is een account bedoeld?</h2>
          <p className="text-center text-ink-soft font-semibold text-sm mb-10">Één gratis account, voor iedereen die tafels begeleidt of leert.</p>
          <div className="grid sm:grid-cols-2 gap-5">
            {FOR_WHO.map(w => (
              <div key={w.who} className="flex items-start gap-4 bg-brand-tint/40 rounded-2xl border border-brand-soft/40 p-5">
                <div className="w-10 h-10 rounded-xl bg-white border border-brand-soft flex items-center justify-center text-brand flex-shrink-0 shadow-sm">
                  {w.icon}
                </div>
                <div>
                  <h3 className="font-fredoka font-semibold text-base text-ink">{w.who}</h3>
                  <p className="text-sm font-semibold text-ink-soft mt-0.5 leading-relaxed">{w.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="max-w-2xl mx-auto px-6 py-14 space-y-6">
        <h2 className="font-fredoka font-semibold text-2xl text-ink text-center mb-6">Veelgestelde vragen</h2>
        {[
          {
            q: 'Is de app echt gratis?',
            a: 'Ja. Alle oefenvormen zijn volledig gratis beschikbaar, ook met een account. Er is geen premium laag voor individuele gebruikers.',
          },
          {
            q: 'Moet mijn kind een account aanmaken?',
            a: 'Nee. Kinderen hoeven zelf geen account te hebben. Een leerkracht of ouder maakt een account aan en voegt leerlingen toe.',
          },
          {
            q: 'Wat kost de schoolversie?',
            a: 'De prijs voor scholen hangt af van het aantal leerlingen en klassen. Neem contact op via info@bijleren.eu voor een offerte.',
          },
          {
            q: 'Werkt de app op een tablet?',
            a: 'Ja, de app is volledig responsief en werkt op tablets, laptops en desktopcomputers.',
          },
        ].map(({ q, a }) => (
          <div key={q} className="bg-white border border-line rounded-2xl p-5">
            <h3 className="font-fredoka font-semibold text-base text-ink mb-1.5">{q}</h3>
            <p className="text-sm font-semibold text-ink-soft leading-relaxed">{a}</p>
          </div>
        ))}
      </section>

      {/* CTA */}
      <section className="max-w-2xl mx-auto px-6 pb-16 text-center">
        <h2 className="font-fredoka font-bold text-3xl text-ink mb-3">Klaar om te beginnen?</h2>
        <p className="text-ink-soft font-semibold mb-8">Maak gratis een account aan en start vandaag nog.</p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/register"
            className="inline-flex items-center gap-2 px-8 py-3.5 bg-brand hover:bg-brand-dark text-white font-fredoka font-semibold text-lg rounded-2xl shadow-md hover:shadow-lg transition-all duration-200 hover:-translate-y-0.5"
          >
            Gratis registreren <ArrowRight className="w-5 h-5" />
          </Link>
          <Link
            to="/app"
            className="inline-flex items-center gap-2 px-8 py-3.5 bg-white hover:bg-brand-tint text-ink font-fredoka font-semibold text-lg rounded-2xl border border-line shadow-sm transition-all duration-200 hover:-translate-y-0.5"
          >
            Probeer eerst
          </Link>
        </div>
      </section>

      <LegalLinks />
    </div>
  );
}
