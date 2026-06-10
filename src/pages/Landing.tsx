import { Link } from 'react-router-dom';
import { ArrowRight, Grid3X3, Zap, Eye, ClipboardList, BarChart2, Users, BookOpen, Trophy, UserCheck, School, HeartHandshake, Search, Divide } from 'lucide-react';
import LegalLinks from '../components/app/LegalLinks';

const MODES = [
  {
    icon: <Grid3X3 className="w-7 h-7 text-brand" />,
    label: 'Tafelvierkant',
    desc: 'Sleep of tik de juiste antwoorden op de lege vakjes in het tafelvierkant.',
    color: 'bg-brand-tint border-brand-soft',
  },
  {
    icon: <Zap className="w-7 h-7 text-amber-500" />,
    label: 'Quiz',
    desc: 'Tik het juiste vakje zo snel mogelijk aan. Oefenen met tempo.',
    color: 'bg-amber-50 border-amber-200',
  },
  {
    icon: <Eye className="w-7 h-7 text-sky-500" />,
    label: 'Ingevuld',
    desc: 'Bekijk het volledige tafelvierkant als geheugensteuntje.',
    color: 'bg-sky-50 border-sky-200',
  },
  {
    icon: <Search className="w-7 h-7 text-violet-500" />,
    label: 'Herkenning',
    desc: 'Bij welke tafel passen deze getallen? Patroonherkenning als brug naar automatisering.',
    color: 'bg-violet-50 border-violet-200',
  },
  {
    icon: <Divide className="w-7 h-7 text-rose-500" />,
    label: 'Breuken',
    desc: 'Vereenvoudig breuken met het tafelvierkant als hulpmiddel.',
    color: 'bg-rose-50 border-rose-200',
  },
  {
    icon: <ClipboardList className="w-7 h-7 text-emerald-500" />,
    label: 'Tafeltest',
    desc: 'Typ het antwoord op elke som. Vergelijkbaar met een echte tafeltest.',
    color: 'bg-emerald-50 border-emerald-200',
    badge: 'Account vereist',
  },
];

const AUDIENCE = [
  {
    icon: <BookOpen className="w-5 h-5" />,
    who: 'Leerkrachten',
    desc: 'Beheer leerlingen per klas, volg ieders voortgang en exporteer tafeltest-resultaten.',
    color: 'bg-brand-tint border-brand-soft text-brand',
  },
  {
    icon: <Users className="w-5 h-5" />,
    who: 'Leerlingen',
    desc: 'Oefen de tafels op eigen tempo, in vier verschillende modi. Zie je eigen groei terug.',
    color: 'bg-sky-50 border-sky-200 text-sky-600',
  },
  {
    icon: <HeartHandshake className="w-5 h-5" />,
    who: 'Ouders',
    desc: 'Volg de voortgang van je kind thuis. Geen extra app nodig — werkt in de browser.',
    color: 'bg-rose-50 border-rose-200 text-rose-500',
  },
  {
    icon: <UserCheck className="w-5 h-5" />,
    who: 'Logopedisten',
    desc: 'Gestructureerde oefening met nauwkeurige tijds- en foutendata per som. Ideaal voor begeleiding.',
    color: 'bg-violet-50 border-violet-200 text-violet-500',
  },
  {
    icon: <Trophy className="w-5 h-5" />,
    who: 'Iedereen',
    desc: 'Wil je zelf beter worden in tafels? Maak een account aan en oefen op je eigen tempo.',
    color: 'bg-amber-50 border-amber-200 text-amber-500',
  },
];

const TEACHER_BENEFITS = [
  { icon: <Users className="w-5 h-5" />, text: 'Beheer leerlingen per klas en school' },
  { icon: <BarChart2 className="w-5 h-5" />, text: 'Volg de voortgang van elke leerling' },
  { icon: <Trophy className="w-5 h-5" />, text: 'Exporteer tafeltest-resultaten' },
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-cream">

      {/* ───── HERO ───── */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 opacity-[0.06] pointer-events-none"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='56' height='100'%3E%3Cpath d='M28 66L0 50L0 16L28 0L56 16L56 50L28 66L28 100' fill='none' stroke='%23946B29' stroke-width='1.5'/%3E%3Cpath d='M28 0L28 34L0 50L0 84L28 100L56 84L56 50L28 34' fill='none' stroke='%23946B29' stroke-width='1.5'/%3E%3C/svg%3E")`,
            backgroundSize: '56px 100px',
          }}
        />

        <div className="relative max-w-3xl mx-auto px-6 py-20 text-center">
          <a href="https://bijleren.eu" target="_blank" rel="noopener" className="inline-block mb-8">
            <img src="/bijleren.png" alt="bijleren.eu" className="h-16 w-auto mx-auto" />
          </a>

          <h1 className="font-fredoka font-bold text-5xl sm:text-6xl text-ink leading-tight mb-4">
            tafelvierkant
          </h1>
          <p className="text-lg sm:text-xl font-semibold text-ink-soft max-w-xl mx-auto mb-10 leading-relaxed">
            De interactieve oefentool voor vermenigvuldigingstafels —
            <span className="text-brand font-bold"> speels en effectief</span> voor leerlingen, ouders, logopedisten en leerkrachten.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/app"
              className="inline-flex items-center gap-2 px-8 py-3.5 bg-brand hover:bg-brand-dark text-white font-fredoka font-semibold text-lg rounded-2xl shadow-md hover:shadow-lg transition-all duration-200 hover:-translate-y-0.5"
            >
              Start oefenen <ArrowRight className="w-5 h-5" />
            </Link>
            <Link
              to="/register"
              className="inline-flex items-center gap-2 px-8 py-3.5 bg-white hover:bg-brand-tint text-ink font-fredoka font-semibold text-lg rounded-2xl border border-line shadow-sm transition-all duration-200 hover:-translate-y-0.5"
            >
              Maak een account
            </Link>
          </div>

          <p className="mt-5 text-sm font-semibold text-ink-soft">
            Geen account nodig om te starten &mdash;{' '}
            <Link to="/login" className="text-brand hover:text-brand-dark underline">log in</Link>
            {' '}om resultaten bij te houden &middot;{' '}
            <Link to="/pricing" className="text-brand hover:text-brand-dark underline">bekijk prijzen</Link>
          </p>
        </div>
      </section>

      {/* ───── MODES ───── */}
      <section className="max-w-3xl mx-auto px-6 pb-16">
        <h2 className="font-fredoka font-semibold text-2xl text-ink text-center mb-2">Zes oefenmodi</h2>
        <p className="text-center text-ink-soft font-semibold text-sm mb-8">Elke aanpak oefent anders — van visueel inzicht tot patroonherkenning en breuken.</p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {MODES.map(mode => (
            <div key={mode.label} className={`relative bg-white rounded-2xl border p-5 shadow-sm ${mode.color}`}>
              {mode.badge && (
                <span className="absolute top-3 right-3 text-[10px] font-bold bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full border border-emerald-200">
                  {mode.badge}
                </span>
              )}
              <div className="flex items-start gap-4">
                <div className="p-2.5 bg-white rounded-xl border border-line shadow-sm flex-shrink-0">
                  {mode.icon}
                </div>
                <div>
                  <h3 className="font-fredoka font-semibold text-lg text-ink leading-tight">{mode.label}</h3>
                  <p className="mt-1 text-sm font-semibold text-ink-soft leading-relaxed">{mode.desc}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ───── FOR WHOM ───── */}
      <section className="bg-white border-t border-b border-line">
        <div className="max-w-3xl mx-auto px-6 py-16">
          <h2 className="font-fredoka font-semibold text-2xl text-ink text-center mb-2">Voor wie is dit?</h2>
          <p className="text-center text-ink-soft font-semibold text-sm mb-10">
            Tafelvierkant werkt voor iedereen die tafels leert, begeleidt of onderwijst.
          </p>

          <div className="grid sm:grid-cols-2 gap-4">
            {AUDIENCE.map(a => (
              <div key={a.who} className={`flex items-start gap-4 rounded-2xl border p-5 ${a.color.split(' ').slice(0, 2).join(' ')}`}>
                <div className={`w-10 h-10 rounded-xl bg-white border flex items-center justify-center flex-shrink-0 shadow-sm ${a.color.split(' ')[1]} ${a.color.split(' ')[2]}`}>
                  {a.icon}
                </div>
                <div>
                  <h3 className="font-fredoka font-semibold text-base text-ink">{a.who}</h3>
                  <p className="text-sm font-semibold text-ink-soft mt-0.5 leading-relaxed">{a.desc}</p>
                </div>
              </div>
            ))}

            {/* Teacher CTA card */}
            <div className="flex flex-col justify-between bg-brand-tint/60 rounded-2xl border border-brand-soft p-5">
              <div>
                <p className="text-xs font-bold text-brand uppercase tracking-wide mb-2">Voor scholen</p>
                <ul className="space-y-2.5">
                  {TEACHER_BENEFITS.map(b => (
                    <li key={b.text} className="flex items-center gap-2.5 text-sm font-semibold text-ink">
                      <div className="w-7 h-7 rounded-lg bg-white border border-brand-soft flex items-center justify-center text-brand flex-shrink-0 shadow-sm">
                        {b.icon}
                      </div>
                      {b.text}
                    </li>
                  ))}
                </ul>
              </div>
              <Link to="/pricing" className="inline-flex items-center gap-1.5 mt-4 text-sm font-bold text-brand hover:text-brand-dark transition-colors">
                Bekijk schoolprijzen <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ───── PRICING TEASER ───── */}
      <section className="max-w-3xl mx-auto px-6 py-16">
        <div className="bg-white border border-line rounded-2xl p-8 text-center shadow-sm">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-ok-bg border border-ok-line rounded-xl mb-4">
            <span className="text-sm font-bold text-ok-line">Ontdek 3 weken de app</span>
          </div>
          <h2 className="font-fredoka font-bold text-3xl text-ink mb-2">Kies zelf hoeveel je het waard vindt</h2>
          <p className="text-ink-soft font-semibold mb-6 max-w-lg mx-auto">
            Ontdek 3 weken de app. Kies nadien zelf hoeveel je het waard vindt. Scholen en logopedenpraktijken kunnen voor uitgebreid beheer contact opnemen.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/pricing"
              className="inline-flex items-center gap-2 px-6 py-3 bg-brand hover:bg-brand-dark text-white font-fredoka font-semibold rounded-2xl transition-all shadow-md hover:shadow-lg hover:-translate-y-0.5"
            >
              Bekijk alle plannen <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/register"
              className="inline-flex items-center gap-2 px-6 py-3 bg-white hover:bg-brand-tint text-ink font-fredoka font-semibold rounded-2xl border border-line transition-all hover:-translate-y-0.5"
            >
              Registreren
            </Link>
          </div>
        </div>
      </section>

      {/* ───── FINAL CTA ───── */}
      <section className="max-w-3xl mx-auto px-6 pb-16 text-center">
        <h2 className="font-fredoka font-bold text-3xl text-ink mb-3">Klaar om te beginnen?</h2>
        <p className="text-ink-soft font-semibold mb-8">
          Geen installatie nodig. Open de app en start meteen met oefenen.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/app"
            className="inline-flex items-center gap-2 px-8 py-3.5 bg-brand hover:bg-brand-dark text-white font-fredoka font-semibold text-lg rounded-2xl shadow-md hover:shadow-lg transition-all duration-200 hover:-translate-y-0.5"
          >
            Start oefenen <ArrowRight className="w-5 h-5" />
          </Link>
          <Link
            to="/register"
            className="inline-flex items-center gap-2 px-8 py-3.5 bg-white hover:bg-brand-tint text-ink font-fredoka font-semibold text-lg rounded-2xl border border-line shadow-sm transition-all duration-200 hover:-translate-y-0.5"
          >
            Registreren
          </Link>
        </div>
      </section>

      <LegalLinks />
    </div>
  );
}
