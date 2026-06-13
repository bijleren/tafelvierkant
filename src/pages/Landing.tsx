import { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, Grid3X3, Eye, ClipboardList, BarChart2, Users, BookOpen, Trophy, UserCheck,
  HeartHandshake, Search, Divide, HelpCircle, Percent, Sparkles, PenLine, ScanSearch,
  ChevronLeft, ChevronRight,
} from 'lucide-react';
import LegalLinks from '../components/app/LegalLinks';

const MODES = [
  {
    icon: Grid3X3,
    label: 'Vul tafelvierkant aan',
    desc: 'Sleep of tik de juiste antwoorden op de lege vakjes. Constructief leren — je bouwt de structuur zelf op.',
    color: 'bg-brand-tint border-brand-soft',
    iconColor: 'text-brand',
    group: 'Tafelvierkant',
  },
  {
    icon: HelpCircle,
    label: 'Quiz',
    desc: 'Klik het juiste vakje zo snel mogelijk aan. Leer het tafelvierkant gebruiken als hulpmiddel.',
    color: 'bg-amber-50 border-amber-200',
    iconColor: 'text-amber-500',
    group: 'Tafelvierkant',
  },
  {
    icon: Eye,
    label: 'Ingevuld bekijken',
    desc: 'Bekijk het volledige tafelvierkant in één oogopslag. Patroonherkenning en naslag.',
    color: 'bg-sky-50 border-sky-200',
    iconColor: 'text-sky-500',
    group: 'Tafelvierkant',
  },
  {
    icon: ScanSearch,
    label: 'Zoek de fout',
    desc: 'Eén getal in het vierkant klopt niet — vind het zo snel mogelijk. Traint kritisch kijken.',
    color: 'bg-rose-50 border-rose-200',
    iconColor: 'text-rose-500',
    group: 'Tafelvierkant',
  },
  {
    icon: ClipboardList,
    label: 'Tafeltest',
    desc: 'Typ het antwoord zo snel mogelijk. Meet echte automatisering met timing per som.',
    color: 'bg-emerald-50 border-emerald-200',
    iconColor: 'text-emerald-600',
    group: 'Tafels (her)kennen',
    badge: 'Account vereist',
  },
  {
    icon: Search,
    label: 'Herkenning',
    desc: 'Bij welke tafel passen deze getallen? Patroondenken als brug naar automatisering.',
    color: 'bg-violet-50 border-violet-200',
    iconColor: 'text-violet-500',
    group: 'Tafels (her)kennen',
  },
  {
    icon: ArrowRight,
    label: 'Tafel in volgorde',
    desc: 'Klik de veelvouden in de juiste volgorde aan. Traint het geordend denken over een tafel.',
    color: 'bg-cyan-50 border-cyan-200',
    iconColor: 'text-cyan-600',
    group: 'Tafels (her)kennen',
  },
  {
    icon: Divide,
    label: 'Breuken vereenvoudigen',
    desc: 'Gebruik het tafelvierkant om breuken stap voor stap te vereenvoudigen.',
    color: 'bg-orange-50 border-orange-200',
    iconColor: 'text-orange-500',
    group: 'Tafels en breuken',
  },
  {
    icon: Percent,
    label: 'Tafels in breuken',
    desc: 'Herhaal de tafels via stambreuken en echte breuken. Rekenen en breuken in één oefening.',
    color: 'bg-pink-50 border-pink-200',
    iconColor: 'text-pink-500',
    group: 'Tafels en breuken',
  },
  {
    icon: Sparkles,
    label: 'Patronen',
    desc: 'Typ de volledige tafel stap voor stap. Bij even tafels ontdek je het patroon in de eenheidscijfers.',
    color: 'bg-indigo-50 border-indigo-200',
    iconColor: 'text-indigo-500',
    group: 'Tafels aanleren',
  },
  {
    icon: PenLine,
    label: 'Aanvullen',
    desc: 'Negen van de tien veelvouden zijn gegeven — vul het ontbrekende getal in.',
    color: 'bg-teal-50 border-teal-200',
    iconColor: 'text-teal-600',
    group: 'Tafels aanleren',
  },
] as const;

function ModesCarousel() {
  const [idx, setIdx] = useState(0);
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);
  const total = MODES.length;

  function prev() { setIdx(i => Math.max(0, i - 1)); }
  function next() { setIdx(i => Math.min(total - 1, i + 1)); }

  function onTouchStart(e: React.TouchEvent) {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  }
  function onTouchEnd(e: React.TouchEvent) {
    if (touchStartX.current === null || touchStartY.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    const dy = e.changedTouches[0].clientY - touchStartY.current;
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 40) dx > 0 ? prev() : next();
    touchStartX.current = null;
    touchStartY.current = null;
  }

  return (
    <div className="relative select-none">
      <button
        onClick={prev}
        disabled={idx === 0}
        className="absolute left-0 top-1/2 -translate-y-1/2 z-10 -ml-2 sm:-ml-4 w-9 h-9 flex items-center justify-center rounded-full bg-white border border-line shadow-sm text-ink-soft hover:text-brand hover:border-brand-soft disabled:opacity-0 disabled:pointer-events-none transition-all"
      >
        <ChevronLeft className="w-4 h-4" />
      </button>

      <div className="overflow-hidden mx-8 sm:mx-10" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        <div
          className="flex transition-transform duration-300 ease-out"
          style={{ transform: `translateX(-${idx * 100}%)` }}
        >
          {MODES.map((mode, i) => {
            const Icon = mode.icon;
            return (
              <div key={mode.label} className="flex-shrink-0 w-full px-1">
                <div className={`rounded-2xl border-2 p-6 h-full ${mode.color} ${i === idx ? 'shadow-md' : 'shadow-sm'} transition-shadow`}>
                  <div className="flex items-start gap-4">
                    <div className={`p-3 bg-white rounded-xl border border-white/80 shadow-sm flex-shrink-0 ${mode.iconColor}`}>
                      <Icon className="w-6 h-6" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[10px] font-bold text-brand/60 uppercase tracking-widest mb-1">{mode.group}</p>
                      <h3 className="font-fredoka font-bold text-lg text-ink leading-tight">{mode.label}</h3>
                      {'badge' in mode && mode.badge && (
                        <span className="inline-block mt-1 text-[10px] font-bold bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full border border-emerald-200">
                          {mode.badge}
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="mt-4 text-sm font-semibold text-ink-soft leading-relaxed">{mode.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <button
        onClick={next}
        disabled={idx === total - 1}
        className="absolute right-0 top-1/2 -translate-y-1/2 z-10 -mr-2 sm:-mr-4 w-9 h-9 flex items-center justify-center rounded-full bg-white border border-line shadow-sm text-ink-soft hover:text-brand hover:border-brand-soft disabled:opacity-0 disabled:pointer-events-none transition-all"
      >
        <ChevronRight className="w-4 h-4" />
      </button>

      <div className="flex flex-col items-center gap-2 mt-5">
        <p className="text-xs font-bold text-ink-soft tabular-nums">{idx + 1} / {total}</p>
        <div className="flex gap-1.5 flex-wrap justify-center">
          {MODES.map((_, i) => (
            <button
              key={i}
              onClick={() => setIdx(i)}
              className={`rounded-full transition-all duration-200 ${i === idx ? 'w-5 h-2 bg-brand' : 'w-2 h-2 bg-line hover:bg-brand-soft'}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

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
  { icon: <Users className="w-5 h-5" />, text: 'Individueel opvolgen' },
  { icon: <BarChart2 className="w-5 h-5" />, text: 'Analyse op maat' },
  { icon: <Trophy className="w-5 h-5" />, text: 'Train competentiegevoel' },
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

          <h1 className="font-fredoka font-bold text-5xl sm:text-6xl text-ink leading-tight mb-5">
            tafelvierkant
          </h1>

          {/* Mini table square */}
          <div className="flex justify-center mb-8">
            <div className="overflow-hidden rounded-xl shadow-md border border-line bg-white inline-block">
              <table className="border-collapse text-[9px] leading-none">
                <tbody>
                  <tr>
                    <td className="w-5 h-5 sm:w-6 sm:h-6 text-center bg-brand text-white font-fredoka font-bold text-[8px] border border-brand/40">×</td>
                    {[1,2,3,4,5,6,7,8,9,10].map(j => (
                      <td key={j} className="w-5 h-5 sm:w-6 sm:h-6 text-center bg-brand text-white font-fredoka font-bold text-[8px] border border-brand/40">{j}</td>
                    ))}
                  </tr>
                  {[1,2,3,4,5,6,7,8,9,10].map(i => (
                    <tr key={i}>
                      <td className="w-5 h-5 sm:w-6 sm:h-6 text-center bg-brand text-white font-fredoka font-bold text-[8px] border border-brand/40">{i}</td>
                      {[1,2,3,4,5,6,7,8,9,10].map(j => {
                        const val = i * j;
                        const isDiag = i === j;
                        const isSmall = i + j <= 6;
                        const bg = isDiag ? '#fef3c7' : isSmall ? '#d6f0d6' : '#f5f0e8';
                        return (
                          <td
                            key={j}
                            className="w-5 h-5 sm:w-6 sm:h-6 text-center font-fredoka font-semibold border border-[#e0d4bb]/60"
                            style={{ backgroundColor: bg, fontSize: val >= 100 ? '7px' : '9px', color: isDiag ? '#92400e' : '#4a3f2f' }}
                          >
                            {val}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <p className="text-lg sm:text-xl font-semibold text-ink-soft max-w-xl mx-auto mb-10 leading-relaxed">
           Leer het tafelvierkant echt kennen als een leermiddel en niet gewoon een hulpmiddel. —
            <span className="text-brand font-bold"> Meer inzicht in de tafels </span> voor leerlingen, ouders, logopedisten en leerkrachten.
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
        <div className="mb-8" style={{padding:'56.25% 0 0 0', position:'relative'}}>
          <iframe
            src="https://player.vimeo.com/video/1200408559?h=9693cb2651&badge=0&autopause=0&player_id=0&app_id=58479"
            frameBorder="0"
            allow="autoplay; fullscreen; picture-in-picture; clipboard-write; encrypted-media; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            style={{position:'absolute', top:0, left:0, width:'100%', height:'100%'}}
            title="Ecamm Live Recording on 2026-06-10 at 10.20.18"
          />
        </div>
        <script src="https://player.vimeo.com/api/player.js" />
        <h2 className="font-fredoka font-semibold text-2xl text-ink text-center mb-2">Elf oefenvormen</h2>
        <p className="text-center text-ink-soft font-semibold text-sm mb-8">Elke aanpak oefent andere doelen: van visueel inzicht tot patroonherkenning en breuken.</p>

        <ModesCarousel />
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
                <p className="text-xs font-bold text-brand uppercase tracking-wide mb-2">Krachtig voor iedereen</p>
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
              
            </div>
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
