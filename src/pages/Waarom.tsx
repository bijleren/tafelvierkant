import { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, Eye, Layers, Zap, BarChart2, Brain, Clock,
  Target, CheckCircle2, XCircle, Repeat2, TrendingUp,
  Divide, Hash, Square, Minimize2, Lightbulb, Accessibility, Users2, GraduationCap,
  Search, ClipboardList, LayoutGrid, HelpCircle, Percent, Sparkles, PenLine, ScanSearch,
  ChevronLeft, ChevronRight,
} from 'lucide-react';
import LegalLinks from '../components/app/LegalLinks';

// ─── Static demo heatmap ──────────────────────────────────────────────────────

const DEMO_CORRECT: Record<string, boolean> = {
  '2-2': true, '2-3': true, '2-4': true, '2-5': true, '2-6': true,
  '2-7': false, '2-8': false, '2-9': false, '2-10': false,
  '3-2': true, '3-3': true, '3-4': true, '3-5': true,
  '3-6': false, '3-7': false,
  '4-2': true, '4-3': true, '4-4': true,
  '4-5': false, '4-6': false,
  '5-2': true, '5-3': true, '5-4': false, '5-5': false,
  '6-2': true, '6-3': false,
  '7-2': false,
};

const DEMO_SPEED: Record<string, number> = {
  '2-2': 1.1, '2-3': 1.4, '2-4': 1.8, '2-5': 2.2, '2-6': 3.1,
  '3-2': 1.3, '3-3': 1.6, '3-4': 2.0, '3-5': 2.8,
  '4-2': 1.5, '4-3': 1.9, '4-4': 3.5,
  '5-2': 1.7, '5-3': 2.4,
  '6-2': 2.0,
};

function DemoHeatmap({ mode }: { mode: 'correct' | 'speed' }) {
  const allSpeeds = Object.values(DEMO_SPEED);
  const minS = Math.min(...allSpeeds);
  const maxS = Math.max(...allSpeeds);
  const range = maxS - minS || 1;

  function lerp(t: number) {
    const r = Math.round(76 + (217 - 76) * t);
    const g = Math.round(175 + (102 - 175) * t);
    const b = Math.round(80 + (63 - 80) * t);
    return `rgb(${r},${g},${b})`;
  }

  function bg(i: number, j: number) {
    const key = `${i}-${j}`;
    if (mode === 'correct') {
      if (DEMO_CORRECT[key] === true) return '#d6f0d6';
      if (DEMO_CORRECT[key] === false) return '#f7d9d2';
      return '#ece7dd';
    }
    if (DEMO_CORRECT[key] === false) return '#f7d9d2';
    const s = DEMO_SPEED[key];
    if (!s) return '#ece7dd';
    return lerp((s - minS) / range);
  }

  function text(i: number, j: number) {
    const key = `${i}-${j}`;
    if (mode === 'correct') {
      if (DEMO_CORRECT[key] === true) return '✓';
      if (DEMO_CORRECT[key] === false) return '✗';
      return '';
    }
    if (DEMO_CORRECT[key] === false) return '✗';
    const s = DEMO_SPEED[key];
    return s ? s.toFixed(1) + 's' : '';
  }

  function color(i: number, j: number) {
    const key = `${i}-${j}`;
    if (mode === 'correct') {
      if (DEMO_CORRECT[key] === true) return '#2e7d32';
      if (DEMO_CORRECT[key] === false) return '#c0392b';
      return '#9a8c70';
    }
    if (DEMO_CORRECT[key] === false) return '#c0392b';
    return '#ffffff';
  }

  const rows = [2, 3, 4, 5, 6, 7];
  const cols = [2, 3, 4, 5, 6, 7, 8, 9, 10];

  return (
    <div className="overflow-x-auto rounded-xl">
      <table className="border-collapse mx-auto rounded-xl overflow-hidden shadow-sm bg-white text-[11px]">
        <tbody>
          <tr>
            <td className="w-8 h-8 text-center border border-[#e0d4bb] bg-brand text-white font-fredoka font-bold text-xs">×</td>
            {cols.map(j => (
              <td key={j} className="w-8 h-8 text-center border border-[#e0d4bb] bg-brand text-white font-fredoka font-bold text-xs">{j}</td>
            ))}
          </tr>
          {rows.map(i => (
            <tr key={i}>
              <td className="w-8 h-8 text-center border border-[#e0d4bb] bg-brand text-white font-fredoka font-bold text-xs">{i}</td>
              {cols.map(j => (
                <td
                  key={j}
                  style={{ backgroundColor: bg(i, j), color: color(i, j) }}
                  className="w-8 h-8 border border-[#e0d4bb] text-center font-fredoka font-bold leading-none text-[10px]"
                >
                  {text(i, j)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {mode === 'speed' && (
        <div className="mt-2 flex items-center gap-2 justify-center">
          <span className="text-xs font-semibold text-ink-soft">Snel</span>
          <div className="h-2 w-24 rounded-full" style={{ background: 'linear-gradient(to right, #4CAF50, #d9663f)' }} />
          <span className="text-xs font-semibold text-ink-soft">Traag</span>
        </div>
      )}
    </div>
  );
}

// ─── Exercise type carousel ───────────────────────────────────────────────────

const EXERCISE_ITEMS = [
  {
    icon: LayoutGrid,
    step: '01',
    group: 'Tafelvierkant',
    label: 'Vul tafelvierkant aan',
    desc: 'De leerling bouwt de tabel actief op door tegels op de juiste plek te slepen. Dit is constructief leren — je verwerkt de structuur, je drilt niet.',
    color: 'bg-brand-tint border-brand-soft',
    iconColor: 'text-brand',
  },
  {
    icon: HelpCircle,
    step: '02',
    group: 'Tafelvierkant',
    label: 'Quiz',
    desc: 'Herkenning: Leer de tafels opzoeken. Klik op het antwoord in het vierkant. Zo leer je het hulpmiddel gebruiken.',
    color: 'bg-sky-50 border-sky-200',
    iconColor: 'text-sky-600',
  },
  {
    icon: Eye,
    step: '03',
    group: 'Tafelvierkant',
    label: 'Ingevuld bekijken',
    desc: 'Het volledige tafelvierkant in één oogopslag. Gebruik dit om patronen te bespreken, fouten te situeren, of gewoon om te controleren.',
    color: 'bg-amber-50 border-amber-200',
    iconColor: 'text-amber-600',
  },
  {
    icon: ScanSearch,
    step: '04',
    group: 'Tafelvierkant',
    label: 'Zoek de fout',
    desc: 'Het vierkant staat ingevuld maar één getal klopt niet. Vind het foutieve getal zo snel mogelijk. Traint kritisch kijken en patroonherkenning.',
    color: 'bg-rose-50 border-rose-200',
    iconColor: 'text-rose-600',
  },
  {
    icon: ClipboardList,
    step: '05',
    group: 'Tafels (her)kennen',
    label: 'Tafeltest',
    desc: 'Typ het antwoord zo snel mogelijk. Dit meet echte automatisering. Krijg inzicht in nauwkeurigheid en snelheid per som.',
    color: 'bg-emerald-50 border-emerald-200',
    iconColor: 'text-emerald-600',
  },
  {
    icon: Search,
    step: '06',
    group: 'Tafels (her)kennen',
    label: 'Herkenning',
    desc: 'Gegeven een reeks getallen: bij welke tafel passen ze allemaal? Dit traint patroondenken en het zien van gemeenschappelijke factoren.',
    color: 'bg-violet-50 border-violet-200',
    iconColor: 'text-violet-600',
  },
  {
    icon: ArrowRight,
    step: '07',
    group: 'Tafels (her)kennen',
    label: 'Tafel in volgorde',
    desc: 'Klik de veelvouden van een tafel in de juiste volgorde aan. Traint het geordend denken en de mentale lijn van een tafel.',
    color: 'bg-cyan-50 border-cyan-200',
    iconColor: 'text-cyan-600',
  },
  {
    icon: Divide,
    step: '08',
    group: 'Tafels en breuken',
    label: 'Breuken vereenvoudigen',
    desc: 'Het tafelvierkant als hulpmiddel bij breuken. De leerling kiest een gemeenschappelijke deler en vereenvoudigt de breuk stap voor stap.',
    color: 'bg-orange-50 border-orange-200',
    iconColor: 'text-orange-600',
  },
  {
    icon: Percent,
    step: '09',
    group: 'Tafels en breuken',
    label: 'Tafels in breuken',
    desc: 'Herhaal de tafels via breuken. Een stambreuk of echte breuk van een getal: de leerling redeneert vanuit de tafel naar de breukwaarde.',
    color: 'bg-pink-50 border-pink-200',
    iconColor: 'text-pink-600',
  },
  {
    icon: Sparkles,
    step: '10',
    group: 'Tafels aanleren',
    label: 'Patronen',
    desc: 'Typ de volledige tafel in stap voor stap. Bij even tafels zijn de eenheidscijfers van de tweede rij gelijk aan de eerste — ontdek het patroon.',
    color: 'bg-indigo-50 border-indigo-200',
    iconColor: 'text-indigo-600',
  },
  {
    icon: PenLine,
    step: '11',
    group: 'Tafels aanleren',
    label: 'Aanvullen',
    desc: 'Vul het ontbrekende getal in de rij aan. Gegeven zijn 9 van de 10 veelvouden — de leerling vindt de ontbrekende.',
    color: 'bg-teal-50 border-teal-200',
    iconColor: 'text-teal-600',
  },
] as const;

function ExerciseCarousel() {
  const [idx, setIdx] = useState(0);
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);
  const total = EXERCISE_ITEMS.length;

  function prev() { setIdx(i => Math.max(0, i - 1)); }
  function next() { setIdx(i => Math.min(total - 1, i + 1)); }

  function handleTouchStart(e: React.TouchEvent) {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  }
  function handleTouchEnd(e: React.TouchEvent) {
    if (touchStartX.current === null || touchStartY.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    const dy = e.changedTouches[0].clientY - touchStartY.current;
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 40) {
      dx > 0 ? prev() : next();
    }
    touchStartX.current = null;
    touchStartY.current = null;
  }

  return (
    <div className="relative select-none">
      {/* Prev arrow */}
      <button
        onClick={prev}
        disabled={idx === 0}
        className="absolute left-0 top-1/2 -translate-y-1/2 z-10 -ml-2 w-9 h-9 flex items-center justify-center rounded-full bg-white border border-line shadow-sm text-ink-soft hover:text-brand hover:border-brand-soft disabled:opacity-0 disabled:pointer-events-none transition-all"
      >
        <ChevronLeft className="w-4 h-4" />
      </button>

      {/* Viewport */}
      <div
        className="overflow-hidden mx-8"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div
          className="flex transition-transform duration-300 ease-out"
          style={{ transform: `translateX(-${idx * 100}%)` }}
        >
          {EXERCISE_ITEMS.map((item, i) => {
            const Icon = item.icon;
            return (
              <div key={item.step} className="flex-shrink-0 w-full px-1">
                <div className={`rounded-2xl border-2 p-6 h-full ${item.color} ${i === idx ? 'shadow-md' : 'shadow-sm'} transition-shadow`}>
                  <div className="flex items-start gap-4 mb-4">
                    <div className={`w-12 h-12 rounded-2xl bg-white/80 border border-white flex items-center justify-center flex-shrink-0 shadow-sm ${item.iconColor}`}>
                      <Icon className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-brand/60 uppercase tracking-widest">Stap {item.step} · {item.group}</p>
                      <h3 className="font-fredoka font-bold text-xl text-ink leading-tight mt-0.5">{item.label}</h3>
                    </div>
                  </div>
                  <p className="text-sm font-semibold text-ink-soft leading-relaxed">{item.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Next arrow */}
      <button
        onClick={next}
        disabled={idx === total - 1}
        className="absolute right-0 top-1/2 -translate-y-1/2 z-10 -mr-2 w-9 h-9 flex items-center justify-center rounded-full bg-white border border-line shadow-sm text-ink-soft hover:text-brand hover:border-brand-soft disabled:opacity-0 disabled:pointer-events-none transition-all"
      >
        <ChevronRight className="w-4 h-4" />
      </button>

      {/* Counter + dots */}
      <div className="flex flex-col items-center gap-2 mt-5">
        <p className="text-xs font-bold text-ink-soft tabular-nums">{idx + 1} / {total}</p>
        <div className="flex gap-1.5 flex-wrap justify-center">
          {EXERCISE_ITEMS.map((_, i) => (
            <button
              key={i}
              onClick={() => setIdx(i)}
              className={`rounded-full transition-all duration-200 ${
                i === idx ? 'w-5 h-2 bg-brand' : 'w-2 h-2 bg-line hover:bg-brand-soft'
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Section components ───────────────────────────────────────────────────────

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="inline-flex items-center gap-1.5 text-xs font-bold text-brand uppercase tracking-widest mb-3">
      {children}
    </p>
  );
}

function FeatureRow({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return (
    <div className="flex items-start gap-4">
      <div className="w-10 h-10 rounded-xl bg-brand-tint border border-brand-soft flex items-center justify-center text-brand flex-shrink-0 shadow-sm mt-0.5">
        {icon}
      </div>
      <div>
        <h3 className="font-fredoka font-semibold text-lg text-ink leading-tight">{title}</h3>
        <p className="text-sm font-semibold text-ink-soft mt-1 leading-relaxed">{body}</p>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function Waarom() {
  return (
    <div className="min-h-screen bg-cream">

      {/* ── Hero ── */}
      <section className="relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-[0.05] pointer-events-none"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='56' height='100'%3E%3Cpath d='M28 66L0 50L0 16L28 0L56 16L56 50L28 66L28 100' fill='none' stroke='%23946B29' stroke-width='1.5'/%3E%3Cpath d='M28 0L28 34L0 50L0 84L28 100L56 84L56 50L28 34' fill='none' stroke='%23946B29' stroke-width='1.5'/%3E%3C/svg%3E")`,
            backgroundSize: '56px 100px',
          }}
        />
        <div className="relative max-w-3xl mx-auto px-6 pt-16 pb-14 text-center">
          <SectionLabel><Brain className="w-3.5 h-3.5" /> De didactische aanpak</SectionLabel>
          <h1 className="font-fredoka font-bold text-4xl sm:text-5xl text-ink leading-tight mb-4">
            Waarom werkt<br />het tafelvierkant?
          </h1>
          <p className="text-lg font-semibold text-ink-soft max-w-xl mx-auto leading-relaxed">
            Tafels leren gaat niet over drillen alleen — het gaat over <span className="text-brand font-bold">begrijpen</span>.
            Het tafelvierkant toont de structuur en activeert het redeneren.
          </p>
        </div>
      </section>

      {/* ── Het model ── */}
      <section className="bg-white border-t border-b border-line">
        <div className="max-w-3xl mx-auto px-6 py-14">
          <SectionLabel><Eye className="w-3.5 h-3.5" /> Het model</SectionLabel>
          <h2 className="font-fredoka font-bold text-3xl text-ink mb-4">
            Een 10×10 rooster dat doet begrijpen
          </h2>
          <div className="grid sm:grid-cols-2 gap-8 items-start">
            <div className="space-y-4 text-sm font-semibold text-ink-soft leading-relaxed">
              <p>
                Het tafelvierkant plaatst alle tafels in één overzicht.
                In plaats van "de tafel van 3" als een rijtje te herhalen, ziet de leerling
                <strong className="text-ink"> de samenhang</strong> — hoe 3×4 en 4×3 hetzelfde antwoord geven,
                hoe de tafels van 5 altijd op 0 of 5 eindigen.
              </p>
              <p>
                Die structuur is niet alleen een trucje. Ze legt een <strong className="text-ink">verband</strong> aan
                in het werkgeheugen. Niet gewoon vanbuiten leren dus, maar echt begrijpen
              </p>
              <p>
                Klassiek drillen werkt voor korte tests, maar van zodra je met breuken begint moet je tafels herkennen en niet gewoon kennen.
                Begrijpen is de essentie.
              </p>
            </div>
            <div className="bg-cream rounded-2xl border border-line p-5 flex items-center justify-center">
              <div className="overflow-x-auto rounded-xl">
                <table className="border-collapse rounded-xl overflow-hidden shadow-sm bg-white text-[10px]">
                  <tbody>
                    <tr>
                      <td className="w-7 h-7 text-center border border-[#e0d4bb] bg-brand text-white font-fredoka font-bold text-xs">×</td>
                      {[1,2,3,4,5,6,7,8,9,10].map(j => (
                        <td key={j} className="w-7 h-7 text-center border border-[#e0d4bb] bg-brand text-white font-fredoka font-bold text-xs">{j}</td>
                      ))}
                    </tr>
                    {[1,2,3,4,5,6,7,8,9,10].map(i => (
                      <tr key={i}>
                        <td className="w-7 h-7 text-center border border-[#e0d4bb] bg-brand text-white font-fredoka font-bold text-xs">{i}</td>
                        {[1,2,3,4,5,6,7,8,9,10].map(j => (
                          <td
                            key={j}
                            className="w-7 h-7 border border-[#e0d4bb] text-center font-fredoka font-semibold text-[10px] leading-none"
                            style={{
                              backgroundColor: i === j ? '#fef3c7' : (i + j <= 6 ? '#d6f0d6' : '#ece7dd'),
                              color: '#4a3f2e',
                            }}
                          >
                            {i * j}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Alle oefenvormen ── */}
      <section className="max-w-3xl mx-auto px-6 py-14">
        <SectionLabel><Layers className="w-3.5 h-3.5" /> Elf niveaus van kennis</SectionLabel>
        <h2 className="font-fredoka font-bold text-3xl text-ink mb-3">
          Elke oefenvorm oefent iets anders
        </h2>
        <p className="text-sm font-semibold text-ink-soft mb-8 max-w-xl">
          Begrip, herkenning, patroondenken en automatisering zijn verschillende dingen.
          De oefeningen bouwen die vaardigheden in de juiste volgorde op.
        </p>
        <ExerciseCarousel />
      </section>

      {/* ── Altijd het volledig vierkant ── */}
      <section className="bg-white border-t border-b border-line">
        <div className="max-w-3xl mx-auto px-6 py-14">
          <SectionLabel><Eye className="w-3.5 h-3.5" /> Volledigheid als didactisch principe</SectionLabel>
          <h2 className="font-fredoka font-bold text-3xl text-ink mb-4">
            Toon altijd het volledige vierkant —<br className="hidden sm:block" /> nooit alleen de ongekende tafels
          </h2>
          <div className="grid sm:grid-cols-2 gap-8 items-start">
            <div className="space-y-4 text-sm font-semibold text-ink-soft leading-relaxed">
              <p>
                Het kan verleidelijk lijken om het tafelvierkant aan te passen aan de zwakke punten
                van een leerling — alleen de tafels tonen die ze nog niet kennen, en de rest
                weglaten. Maar dat haalt precies de kracht weg die het vierkant zo effectief maakt.
              </p>
              <p>
                Het gehele 10×10-rooster is geen toevallige keuze. De <strong className="text-ink">structuur werkt alleen
                als de leerling het geheel ziet</strong>. Dat 6×7 = 42 dringt pas echt door als de leerling
                ook 7×6 ziet, de diagonaal herkent, de 5-kolom ziet eindigen op 0 of 5,
                en ziet hoe het getal 42 zich verhoudt tot zijn buren.
              </p>
              <p>
                Sommen die de leerling al beheerst zijn geen verspilde ruimte — ze zijn
                <strong className="text-ink"> ankerpunten</strong>. Ze geven houvast bij het navigeren naar de moeilijkere sommen.
                Een leerling die weet dat 5×5 = 25 kan van daaruit 5×6 en 5×7 situeren.
                Verberg je 5×5, dan verberg je ook die kapstok.
              </p>
              <p>
                Kortom: pas de <em>oefening</em> aan aan de leerling (welke oefenvorm, welke tijdsdruk,
                welk tempo), maar pas het <em>vierkant zelf</em> nooit aan.
                Het volledige rooster is het didactisch model.
              </p>
            </div>

            {/* Visual: full vs partial */}
            <div className="space-y-5">
              {/* Full square – positive */}
              <div className="rounded-2xl border-2 border-ok-line bg-ok-bg p-4">
                <div className="flex items-center gap-2 mb-3">
                  <CheckCircle2 className="w-4 h-4 text-ok-line flex-shrink-0" />
                  <span className="text-xs font-bold text-ok-line uppercase tracking-wide">Zo wel — het volledige vierkant</span>
                </div>
                <div className="overflow-x-auto rounded-lg">
                  <table className="border-collapse mx-auto text-[9px] rounded-lg overflow-hidden shadow-sm bg-white">
                    <tbody>
                      <tr>
                        <td className="w-6 h-6 text-center border border-[#e0d4bb] bg-brand text-white font-bold">×</td>
                        {[1,2,3,4,5,6,7,8,9,10].map(j => (
                          <td key={j} className="w-6 h-6 text-center border border-[#e0d4bb] bg-brand text-white font-bold">{j}</td>
                        ))}
                      </tr>
                      {[1,2,3,4,5,6,7,8,9,10].map(i => (
                        <tr key={i}>
                          <td className="w-6 h-6 text-center border border-[#e0d4bb] bg-brand text-white font-bold">{i}</td>
                          {[1,2,3,4,5,6,7,8,9,10].map(j => {
                            const known = i <= 4 && j <= 4;
                            return (
                              <td
                                key={j}
                                className="w-6 h-6 border border-[#e0d4bb] text-center font-bold leading-none"
                                style={{
                                  backgroundColor: i === j ? '#fef3c7' : known ? '#d6f0d6' : '#ece7dd',
                                  color: '#4a3f2e',
                                }}
                              >
                                {i * j}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="text-[11px] font-semibold text-ok-line mt-2">
                  Groen = al gekend. De leerling ziet de structuur én de context voor elke som.
                </p>
              </div>

              {/* Partial square – negative */}
              <div className="rounded-2xl border-2 border-wrong-line bg-wrong-bg p-4">
                <div className="flex items-center gap-2 mb-3">
                  <XCircle className="w-4 h-4 text-wrong-line flex-shrink-0" />
                  <span className="text-xs font-bold text-wrong-line uppercase tracking-wide">Zo niet — ongekende tafels</span>
                </div>
                <div className="overflow-x-auto rounded-lg">
                  {(() => {
                    // Full 10×10 grid but only "unknown" cells (i>4 AND j>4) show their value
                    const unknown = new Set(['5-6','6-5','5-7','7-5','5-8','8-5','6-7','7-6','6-9','9-6','7-8','8-7','7-9','9-7','8-9','9-8','7-10','10-7','9-10','10-9']);
                    return (
                      <table className="border-collapse mx-auto text-[9px] rounded-lg overflow-hidden shadow-sm bg-white">
                        <tbody>
                          <tr>
                            <td className="w-6 h-6 text-center border border-[#e0d4bb] bg-brand text-white font-bold">×</td>
                            {[1,2,3,4,5,6,7,8,9,10].map(j => (
                              <td key={j} className="w-6 h-6 text-center border border-[#e0d4bb] bg-brand text-white font-bold">{j}</td>
                            ))}
                          </tr>
                          {[1,2,3,4,5,6,7,8,9,10].map(i => (
                            <tr key={i}>
                              <td className="w-6 h-6 text-center border border-[#e0d4bb] bg-brand text-white font-bold">{i}</td>
                              {[1,2,3,4,5,6,7,8,9,10].map(j => {
                                const key = `${i}-${j}`;
                                const show = unknown.has(key);
                                return (
                                  <td
                                    key={j}
                                    className="w-6 h-6 border border-[#e0d4bb] text-center font-bold leading-none"
                                    style={{
                                      backgroundColor: show ? '#f7d9d2' : '#ffffff',
                                      color: show ? '#c0392b' : 'transparent',
                                    }}
                                  >
                                    {i * j}
                                  </td>
                                );
                              })}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    );
                  })()}
                </div>
                <p className="text-[11px] font-semibold text-wrong-line mt-2">
                  Geen context. Geen ankerpunten. Geen patroonherkenning. De structuur verdwijnt.
                </p>
              </div>
            </div>
          </div>

          {/* Three-point callout */}
          <div className="mt-8 grid sm:grid-cols-3 gap-4">
            {[
              {
                icon: <Brain className="w-4 h-4" />,
                title: 'Patronen zichtbaar',
                body: 'Commutatief rekenen, kwadraten op de diagonaal, de 5-regel — die patronen zijn alleen zichtbaar in het volledige rooster.',
              },
              {
                icon: <Target className="w-4 h-4" />,
                title: 'Ankerpunten behouden',
                body: 'Bekende sommen geven houvast. Een leerling navigeert vanuit wat ze al weet naar wat nog moeilijk is — dat werkt niet in een deelrooster.',
              },
              {
                icon: <Users2 className="w-4 h-4" />,
                title: 'Motiverend volledig beeld',
                body: 'Een leerling die het volledig vierkant ziet, ziet ook welk deel al groen is. Dat is zichtbare groei — niet alleen een lijst tekortkomingen.',
              },
            ].map(item => (
              <div key={item.title} className="flex items-start gap-3 bg-brand-tint/50 rounded-xl border border-brand-soft/40 p-4">
                <div className="w-8 h-8 rounded-lg bg-white border border-brand-soft flex items-center justify-center text-brand flex-shrink-0 shadow-sm">
                  {item.icon}
                </div>
                <div>
                  <h3 className="font-fredoka font-semibold text-sm text-ink">{item.title}</h3>
                  <p className="text-xs font-semibold text-ink-soft mt-0.5 leading-relaxed">{item.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Snelheid als maatstaf ── */}
      <section className="bg-white border-t border-b border-line">
        <div className="max-w-3xl mx-auto px-6 py-14">
          <SectionLabel><Clock className="w-3.5 h-3.5" /> Snelheid als maatstaf</SectionLabel>
          <h2 className="font-fredoka font-bold text-3xl text-ink mb-4">
            Juist is niet genoeg —<br />snel én juist is het doel. Enkel kan niet iedereen op het geheugen rekenen.
          </h2>
          <div className="grid sm:grid-cols-2 gap-8 items-start">
            <div className="space-y-4 text-sm font-semibold text-ink-soft leading-relaxed">
              <p>
                We willen snel en nauwkeurig. Voor leeringen met dyscalculie is dit enkel mogelijk met een krachtig hulpmiddel. Hier keren we het om en maken we van het hulpmiddel een leermiddel.
              </p>
              <p>
                Rekenen kost werkgeheugen. Bij complexere opgaven (breukberekeningen, tekstopgaven)
                heeft de leerling datzelfde werkgeheugen nodig voor hogere-orde redenering.
                Automatisch kennen van tafels <strong className="text-ink">bevrijdt die capaciteit</strong>.
              </p>
              <p>
                De snelheidskaart in de Tafeltest maakt dit zichtbaar: welke sommen gaan vlot,
                en welke kosten nog moeite? Dat is de basis voor gerichte oefening. Zo zie je ook hoe een leerling scoort met en zonder het hulpmiddel.
              </p>
            </div>
            <div className="space-y-4">
              <div>
                <p className="text-xs font-bold text-ink-soft uppercase tracking-wide mb-2">Goed / Fout</p>
                <DemoHeatmap mode="correct" />
              </div>
              <div>
                <p className="text-xs font-bold text-ink-soft uppercase tracking-wide mb-2">Snelheid</p>
                <DemoHeatmap mode="speed" />
              </div>
              <p className="text-[11px] font-semibold text-ink-soft text-center">
                Dezelfde leerling — dezelfde test. Groen = snel &amp; juist. Rood = fout of traag.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Data-gedreven feedback ── */}
      <section className="max-w-3xl mx-auto px-6 py-14">
        <SectionLabel><BarChart2 className="w-3.5 h-3.5" /> Data-gedreven feedback</SectionLabel>
        <h2 className="font-fredoka font-bold text-3xl text-ink mb-3">
          Niet gokken, maar opzoeken en begrijpen.
        </h2>
        <p className="text-sm font-semibold text-ink-soft mb-8 max-w-xl">
          Zonder data herhaal je wat de leerling al kent en sla je over wat moeilijk is.
          Met data oefen je gericht.
        </p>

        <div className="space-y-4">
          <FeatureRow
            icon={<Target className="w-5 h-5" />}
            title="Per som: snelheid én nauwkeurigheid"
            body="Niet alleen hoeveel fout, maar welke sommen fout gaan en hoe lang elke som duurt. Dat zijn twee heel verschillende problemen die een andere aanpak vragen."
          />
          <FeatureRow
            icon={<TrendingUp className="w-5 h-5" />}
            title="Voortgang over tijd"
            body="Eén test zegt weinig. Vijf tests over vier weken laat zien of 7×8 verbetert, stabiliseert of blijft haperen. Die trend is wat telt voor begeleiders."
          />
          <FeatureRow
            icon={<Repeat2 className="w-5 h-5" />}
            title="Exporteerbaar voor rapportage"
            body="CSV-export van tafeltest-resultaten, inclusief timing per som. Bruikbaar voor oudergesprekken, leerlingdossiers of verslagen."
          />
          <FeatureRow
            icon={<XCircle className="w-5 h-5" />}
            title="Fouten contextualiseren"
            body="Was een fout random (tiepfout, haast)? Of structureel (alle sommen van 7 gaan fout)? De data onderscheidt dit — het gevoel van de begeleider vaak niet."
          />
        </div>
      </section>

      {/* ── Voor wie ── */}
      <section className="bg-white border-t border-b border-line">
        <div className="max-w-3xl mx-auto px-6 py-14">
          <SectionLabel><Brain className="w-3.5 h-3.5" /> Voor wie</SectionLabel>
          <h2 className="font-fredoka font-bold text-3xl text-ink mb-8">
            Ontworpen voor iedereen die begeleidt
          </h2>
          <div className="grid sm:grid-cols-3 gap-4">
            {[
              {
                who: 'Leerkrachten',
                body: 'Gebruik de Tafeltest als wekelijkse meting. Exporteer resultaten voor rapportages. Zie in één oogopslag welke leerlingen extra aandacht nodig hebben.',
              },
              {
                who: 'Logopedisten',
                body: 'Nauwkeurige timing per som — ook bij dyscalculie of trage verwerkingssnelheid. Onderbouw je begeleiding met objectieve gegevens.',
              },
              {
                who: 'Ouders',
                body: 'Oefen thuis met je kind. Geen app te installeren, geen account voor je kind nodig. Jij ziet de voortgang, zij oefenen.',
              },
            ].map(w => (
              <div key={w.who} className="bg-brand-tint/40 rounded-2xl border border-brand-soft/40 p-5">
                <h3 className="font-fredoka font-semibold text-base text-ink mb-2">{w.who}</h3>
                <p className="text-sm font-semibold text-ink-soft leading-relaxed">{w.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Wat kun je ermee doen ── */}
      <section className="max-w-3xl mx-auto px-6 py-14">
        <SectionLabel><Layers className="w-3.5 h-3.5" /> Verschillende toepassingen</SectionLabel>
        <h2 className="font-fredoka font-bold text-3xl text-ink mb-3">
          Meer dan maaltafels
        </h2>
        <p className="text-sm font-semibold text-ink-soft mb-8 max-w-xl">
          Het tafelvierkant is één model dat meerdere rekenconcepten tegelijk inzichtelijk maakt —
          niet alleen voor de tafelfeiten, maar ook voor wat eromheen hangt.
        </p>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            {
              icon: <Hash className="w-5 h-5" />,
              label: 'Maaltafels',
              body: 'De kern: rij × kolom = cel. Het vierkant toont alle 100 producten in één overzicht en maakt de structuur achter de feiten zichtbaar.',
              color: 'bg-brand-tint border-brand-soft text-brand',
            },
            {
              icon: <Divide className="w-5 h-5" />,
              label: 'Deeltafels',
              body: 'Omgekeerd redeneren: welke rij en kolom leiden tot deze cel? 42 in de tabel → rij 6 en kolom 7 → 42 ÷ 6 = 7. Hetzelfde model, omgekeerde richting.',
              color: 'bg-sky-50 border-sky-200 text-sky-600',
            },
            {
              icon: <Square className="w-5 h-5" />,
              label: 'Kwadraten',
              body: 'De diagonaal van het vierkant (1×1, 2×2 … 10×10) bevat alle kwadraten. Leerlingen herkennen ze meteen als het vierkant vertrouwd is.',
              color: 'bg-amber-50 border-amber-200 text-amber-600',
            },
            {
              icon: <Minimize2 className="w-5 h-5" />,
              label: 'Vereenvoudigen',
              body: 'Een breuk als 6/9 vereenvoudigen: zoek de kolom van de GGD (hier: 3). De rijen 2 en 3 geven de vereenvoudigde breuk 2/3. De tabel IS de vereenvoudigingstool.',
              color: 'bg-emerald-50 border-emerald-200 text-emerald-600',
            },
            {
              icon: <Lightbulb className="w-5 h-5" />,
              label: 'Inzicht & geheugenbesparend',
              body: 'Door commutatief rekenen (3×7 = 7×3) hoeft een leerling maar de helft van het vierkant te kennen. Inzicht vervangt de helft van het geheugenwerk.',
              color: 'bg-violet-50 border-violet-200 text-violet-600',
            },
          ].map(item => (
            <div key={item.label} className={`rounded-2xl border p-5 ${item.color.split(' ').slice(0, 2).join(' ')}`}>
              <div className="flex items-start gap-3 mb-3">
                <div className={`w-9 h-9 rounded-xl bg-white border flex items-center justify-center flex-shrink-0 shadow-sm ${item.color.split(' ')[1]} ${item.color.split(' ')[2]}`}>
                  {item.icon}
                </div>
                <h3 className="font-fredoka font-semibold text-base text-ink leading-tight pt-1.5">{item.label}</h3>
              </div>
              <p className="text-sm font-semibold text-ink-soft leading-relaxed">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Didactisch hulpmiddel voor alle leerlingen ── */}
      <section className="bg-white border-t border-b border-line">
        <div className="max-w-3xl mx-auto px-6 py-14">
          <SectionLabel><GraduationCap className="w-3.5 h-3.5" /> Voor elke leerling</SectionLabel>
          <h2 className="font-fredoka font-bold text-3xl text-ink mb-4">
            Een goed ondersteuningshulpmiddel<br className="hidden sm:block" /> is ook een sterk didactisch middel
          </h2>
          <div className="grid sm:grid-cols-2 gap-8 items-start">
            <div className="space-y-4 text-sm font-semibold text-ink-soft leading-relaxed">
              <p>
                Het tafelvierkant werd ontwikkeld als ondersteuningsmiddel voor leerlingen met dyscalculie of trage verwerkingssnelheid.
                Maar een hulpmiddel dat <strong className="text-ink">begrip opbouwt</strong> in plaats van antwoorden direct te geven,
                is per definitie waardevol voor iedere leerling.
              </p>
              <p>
                Sterk rekenende leerlingen ontdekken via het vierkant patronen die ze bij stampen nooit hadden gevonden:
                de symmetrie, de kwadraten, hoe deeltafels en maaltafels twee kanten van dezelfde munt zijn.
                Die inzichten maken rekenen sneller, niet trager.
              </p>
              <p>
                Zwakkere leerlingen krijgen via het vierkant een kapstok waaraan losse feiten hangen — in plaats van
                een onsamenhangend lijstje dat steeds opnieuw ingestampt moet worden.
                Begrip is <strong className="text-ink">robuuster dan geheugen</strong>.
              </p>
            </div>
            <div className="space-y-3">
              {[
                {
                  icon: <Users2 className="w-4 h-4" />,
                  title: 'Klasbrede inzet',
                  body: 'Gebruik het tafelvierkant klassikaal als introductie — niet alleen als remediëring. Alle leerlingen profiteren van het structuuroverzicht.',
                },
                {
                  icon: <Brain className="w-4 h-4" />,
                  title: 'Diepere verwerking',
                  body: 'Actief slepen en herkennen zorgt voor diepere cognitieve verwerking dan passief herhalen of invulbladen.',
                },
                {
                  icon: <TrendingUp className="w-4 h-4" />,
                  title: 'Zichtbare groei',
                  body: 'Omdat de data per som wordt bijgehouden, ziet elke leerling zelf welke sommen groeien — dat is motiverend, ongeacht het niveau.',
                },
              ].map(item => (
                <div key={item.title} className="flex items-start gap-4 bg-brand-tint/40 rounded-2xl border border-brand-soft/40 p-4">
                  <div className="w-8 h-8 rounded-lg bg-white border border-brand-soft flex items-center justify-center text-brand flex-shrink-0 shadow-sm">
                    {item.icon}
                  </div>
                  <div>
                    <h3 className="font-fredoka font-semibold text-sm text-ink">{item.title}</h3>
                    <p className="text-xs font-semibold text-ink-soft mt-0.5 leading-relaxed">{item.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Redelijke aanpassing ── */}
      <section className="max-w-3xl mx-auto px-6 py-14">
        <div className="bg-white border border-line rounded-2xl shadow-sm overflow-hidden">
          <div className="bg-sky-50 border-b border-sky-200 px-6 pt-6 pb-5">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-white border border-sky-200 flex items-center justify-center text-sky-600 flex-shrink-0 shadow-sm">
                <Accessibility className="w-6 h-6" />
              </div>
              <div>
                <p className="text-[10px] font-bold text-sky-600 uppercase tracking-widest mb-1">Inclusief onderwijs</p>
                <h2 className="font-fredoka font-bold text-2xl text-ink leading-tight">
                  Het tafelvierkant als redelijke aanpassing
                </h2>
              </div>
            </div>
          </div>
          <div className="px-6 py-6 space-y-4 text-sm font-semibold text-ink-soft leading-relaxed">
            <p>
              In het kader van <strong className="text-ink">inclusief onderwijs</strong> en het VN-verdrag inzake de rechten van personen met een handicap
              hebben leerlingen met dyscalculie, een vertraagde verwerkingssnelheid of andere leerproblemen recht op
              <strong className="text-ink"> redelijke aanpassingen</strong>.
            </p>
            <p>
              Het tafelvierkant kan als redelijke aanpassing worden ingezet bij toetsen en taken waarbij
              tafels een hulpmiddel zijn — niet het onderwerp van meting.
              In die context fungeert het vierkant als <strong className="text-ink">compensatiehulpmiddel</strong>:
              het verlaagt de drempel voor hogere rekenvaardigheden zonder het leerdoel te omzeilen.
            </p>
            <div className="bg-sky-50 border border-sky-200 rounded-xl p-4 space-y-2">
              <p className="font-bold text-sky-800">Praktische toepassingen als redelijke aanpassing:</p>
              <ul className="space-y-1.5">
                {[
                  'Gebruik het ingevulde tafelvierkant bij toetsen waarbij rekenvaardigheid (niet tafels) getoetst wordt.',
                  'Bied het vierkant aan als naslagkaart bij brede wiskunde-opdrachten.',
                  'Combineer het met extra tijd of een calculator voor leerlingen met dyscalculie.',
                  'Documenteer het gebruik als formele aanpassing in het individueel handelingsplan, maar zorg voor voldoende oefentijd om het hulpmiddel eigen te maken.',
                ].map((item, i) => (
                  <li key={i} className="flex items-start gap-2 text-sky-700">
                    <CheckCircle2 className="w-4 h-4 text-sky-500 flex-shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <p className="text-xs text-ink-soft">
             Redelijke aanpassingen zijn een basisrecht. <a href="https://eureka.eu/redelijke-aanpassingen">Lees meer over redelijke aanpassingen op de website van eureka.eu</a>
            </p>
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="max-w-2xl mx-auto px-6 py-16 text-center">
        <h2 className="font-fredoka font-bold text-3xl text-ink mb-3">Klaar om te starten?</h2>
        <p className="text-ink-soft font-semibold mb-8">
          Ontdek 3 weken de app. Kies nadien zelf hoeveel je het waard vindt.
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
            Account aanmaken
          </Link>
        </div>
      </section>

      <LegalLinks />
    </div>
  );
}
