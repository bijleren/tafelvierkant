import { Link } from 'react-router-dom';
import {
  ArrowRight, Grid3X3, Eye, ClipboardList, BarChart2, Users, BookOpen, Trophy, UserCheck,
  HeartHandshake, Search, Divide, HelpCircle, Percent, Sparkles, PenLine, ScanSearch,
  ArrowUpDown, Filter, LayoutGrid, Ruler, Languages,
} from 'lucide-react';
import LegalLinks from '../components/app/LegalLinks';
import ExerciseAnimation from '../components/app/ExerciseAnimation';
import { useI18n } from '../contexts/I18nContext';
import type { ExerciseType } from '../lib/types';

export default function Landing() {
  const { t } = useI18n();

  const MODES: {
    type: ExerciseType;
    icon: React.FC<{ className?: string }>;
    labelKey: string;
    descKey: string;
    color: string;
    iconColor: string;
    groupKey: string;
    badgeKey?: string;
  }[] = [
    { type: 'square',           icon: Grid3X3,     labelKey: 'landing.modes.squareLabel',           descKey: 'landing.modes.squareDesc',           color: 'bg-brand-tint border-brand-soft',     iconColor: 'text-brand',        groupKey: 'exercises.groups.square' },
    { type: 'quiz',             icon: HelpCircle,  labelKey: 'landing.modes.quizLabel',             descKey: 'landing.modes.quizDesc',             color: 'bg-amber-50 border-amber-200',        iconColor: 'text-amber-500',    groupKey: 'exercises.groups.square' },
    { type: 'view',             icon: Eye,         labelKey: 'landing.modes.viewLabel',             descKey: 'landing.modes.viewDesc',             color: 'bg-sky-50 border-sky-200',            iconColor: 'text-sky-500',      groupKey: 'exercises.groups.square' },
    { type: 'zoek-fout',        icon: ScanSearch,  labelKey: 'landing.modes.zoekfoutLabel',         descKey: 'landing.modes.zoekfoutDesc',         color: 'bg-rose-50 border-rose-200',          iconColor: 'text-rose-500',     groupKey: 'exercises.groups.square' },
    { type: 'tafeltest',        icon: ClipboardList, labelKey: 'landing.modes.tafeltestLabel',      descKey: 'landing.modes.tafeltestDesc',        color: 'bg-emerald-50 border-emerald-200',    iconColor: 'text-emerald-600',  groupKey: 'exercises.groups.recognize', badgeKey: 'exercises.accountRequired' },
    { type: 'herkenning',       icon: Search,      labelKey: 'landing.modes.herkenningLabel',       descKey: 'landing.modes.herkenningDesc',       color: 'bg-violet-50 border-violet-200',      iconColor: 'text-violet-500',   groupKey: 'exercises.groups.recognize' },
    { type: 'volgorde',         icon: ArrowRight,  labelKey: 'landing.modes.volgordeLabel',         descKey: 'landing.modes.volgordeDesc',         color: 'bg-cyan-50 border-cyan-200',          iconColor: 'text-cyan-600',     groupKey: 'exercises.groups.recognize' },
    { type: 'breuken',          icon: Divide,      labelKey: 'landing.modes.breukenLabel',          descKey: 'landing.modes.breukenDesc',          color: 'bg-orange-50 border-orange-200',      iconColor: 'text-orange-500',   groupKey: 'exercises.groups.fractions' },
    { type: 'tafelbreuken',     icon: Percent,     labelKey: 'landing.modes.tafelbreukenLabel',     descKey: 'landing.modes.tafelbreukenDesc',     color: 'bg-pink-50 border-pink-200',          iconColor: 'text-pink-500',     groupKey: 'exercises.groups.fractions' },
    { type: 'patronen',         icon: Sparkles,    labelKey: 'landing.modes.patronenLabel',         descKey: 'landing.modes.patronenDesc',         color: 'bg-indigo-50 border-indigo-200',      iconColor: 'text-indigo-500',   groupKey: 'exercises.groups.learn' },
    { type: 'aanvullen',        icon: PenLine,     labelKey: 'landing.modes.aanvullenLabel',        descKey: 'landing.modes.aanvullenDesc',        color: 'bg-teal-50 border-teal-200',          iconColor: 'text-teal-600',     groupKey: 'exercises.groups.learn' },
    { type: 'deeltest',         icon: Divide,      labelKey: 'landing.modes.deeltestLabel',         descKey: 'landing.modes.deeltestDesc',         color: 'bg-emerald-50 border-emerald-200',    iconColor: 'text-emerald-600',  groupKey: 'exercises.groups.recognize', badgeKey: 'exercises.accountRequired' },
    { type: 'breuken_vergelijken', icon: Search,   labelKey: 'landing.modes.breukenVergelijkenLabel', descKey: 'landing.modes.breukenVergelijkenDesc', color: 'bg-orange-50 border-orange-200', iconColor: 'text-orange-500',   groupKey: 'exercises.groups.fractions' },
    { type: 'hoeveel_vakjes',   icon: Grid3X3,     labelKey: 'landing.modes.hoeveelVakjesLabel',    descKey: 'landing.modes.hoeveelVakjesDesc',    color: 'bg-lime-50 border-lime-200',          iconColor: 'text-lime-600',     groupKey: 'exercises.groups.surface' },
    { type: 'breuk_oppervlakte', icon: Percent,    labelKey: 'landing.modes.breukOppervlakteLabel', descKey: 'landing.modes.breukOppervlakteDesc', color: 'bg-sky-50 border-sky-200',            iconColor: 'text-sky-500',      groupKey: 'exercises.groups.surface' },
    { type: 'sorteer_volgorde', icon: ArrowUpDown, labelKey: 'landing.modes.sorteerVolgordeLabel', descKey: 'landing.modes.sorteerVolgordeDesc', color: 'bg-amber-50 border-amber-200',        iconColor: 'text-amber-600',     groupKey: 'exercises.groups.sort' },
    { type: 'sorteer_thuis',    icon: Filter,     labelKey: 'landing.modes.sorteerThuisLabel',    descKey: 'landing.modes.sorteerThuisDesc',    color: 'bg-fuchsia-50 border-fuchsia-200',    iconColor: 'text-fuchsia-500',  groupKey: 'exercises.groups.sort' },
    { type: 'sorteer_tafel',    icon: LayoutGrid,  labelKey: 'landing.modes.sorteerTafelLabel',    descKey: 'landing.modes.sorteerTafelDesc',    color: 'bg-slate-50 border-slate-200',        iconColor: 'text-slate-600',     groupKey: 'exercises.groups.sort' },
    { type: 'liniaal',         icon: Ruler,      labelKey: 'landing.modes.liniaalLabel',           descKey: 'landing.modes.liniaalDesc',           color: 'bg-teal-50 border-teal-200',            iconColor: 'text-teal-600',      groupKey: 'exercises.groups.recognize' },
    { type: 'rekentaal',       icon: Languages,  labelKey: 'landing.modes.rekentaalLabel',         descKey: 'landing.modes.rekentaalDesc',         color: 'bg-cyan-50 border-cyan-200',            iconColor: 'text-cyan-600',      groupKey: 'exercises.groups.recognize' },
  ];

  const AUDIENCE = [
    { icon: <BookOpen className="w-5 h-5" />,      whoKey: 'landing.teachers',  descKey: 'landing.teachersDesc',  color: 'bg-brand-tint border-brand-soft text-brand' },
    { icon: <Users className="w-5 h-5" />,         whoKey: 'landing.students',  descKey: 'landing.studentsDesc',  color: 'bg-sky-50 border-sky-200 text-sky-600' },
    { icon: <HeartHandshake className="w-5 h-5" />, whoKey: 'landing.parents',  descKey: 'landing.parentsDesc',   color: 'bg-rose-50 border-rose-200 text-rose-500' },
    { icon: <UserCheck className="w-5 h-5" />,     whoKey: 'landing.speech',    descKey: 'landing.speechDesc',    color: 'bg-violet-50 border-violet-200 text-violet-500' },
    { icon: <Trophy className="w-5 h-5" />,        whoKey: 'landing.everyone',  descKey: 'landing.everyoneDesc',  color: 'bg-amber-50 border-amber-200 text-amber-500' },
  ];

  const TEACHER_BENEFITS = [
    { icon: <Users className="w-5 h-5" />,    textKey: 'landing.benefitIndividual' },
    { icon: <BarChart2 className="w-5 h-5" />, textKey: 'landing.benefitAnalysis' },
    { icon: <Trophy className="w-5 h-5" />,    textKey: 'landing.benefitCompetence' },
  ];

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
            {t('landing.heroTitle')}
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
            <span className="text-brand font-bold">{t('landing.heroSubtitle')} </span>
            {t('landing.heroSubtitleFor')}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/oefenen"
              className="inline-flex items-center gap-2 px-8 py-3.5 bg-brand hover:bg-brand-dark text-white font-fredoka font-semibold text-lg rounded-2xl shadow-md hover:shadow-lg transition-all duration-200 hover:-translate-y-0.5"
            >
              {t('landing.startPractice')} <ArrowRight className="w-5 h-5" />
            </Link>
            <Link
              to="/register"
              className="inline-flex items-center gap-2 px-8 py-3.5 bg-white hover:bg-brand-tint text-ink font-fredoka font-semibold text-lg rounded-2xl border border-line shadow-sm transition-all duration-200 hover:-translate-y-0.5"
            >
              {t('landing.createAccount')}
            </Link>
          </div>

          <p className="mt-5 text-sm font-semibold text-ink-soft">
            {t('landing.noAccountNeeded')}{' '}
            <Link to="/login" className="text-brand hover:text-brand-dark underline">{t('landing.loginLink')}</Link>
            {' '}{t('landing.toTrackResults')} &middot;{' '}
            <Link to="/pricing" className="text-brand hover:text-brand-dark underline">{t('landing.viewPricing')}</Link>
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
        <h2 className="font-fredoka font-semibold text-2xl text-ink text-center mb-2">{t('landing.modesTitle')}</h2>
        <p className="text-center text-ink-soft font-semibold text-sm mb-8">{t('landing.modesSubtitle')}</p>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {MODES.map(mode => (
            <div key={mode.type} className={`rounded-2xl border p-4 ${mode.color} flex flex-col gap-3`}>
              <div className="h-16 rounded-xl bg-white/60 overflow-hidden flex items-center justify-center">
                <ExerciseAnimation type={mode.type} />
              </div>
              <div>
                <p className="text-[9px] font-bold text-brand/60 uppercase tracking-widest mb-0.5">{t(mode.groupKey)}</p>
                <h3 className="font-fredoka font-bold text-sm text-ink leading-tight">{t(mode.labelKey)}</h3>
                {mode.badgeKey && (
                  <span className="inline-block mt-1 text-[9px] font-bold bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full border border-emerald-200">
                    {t(mode.badgeKey)}
                  </span>
                )}
                <p className="mt-1 text-xs font-semibold text-ink-soft leading-relaxed">{t(mode.descKey)}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ───── FOR WHOM ───── */}
      <section className="bg-white border-t border-b border-line">
        <div className="max-w-3xl mx-auto px-6 py-16">
          <h2 className="font-fredoka font-semibold text-2xl text-ink text-center mb-2">{t('landing.forWhomTitle')}</h2>
          <p className="text-center text-ink-soft font-semibold text-sm mb-10">
            {t('landing.forWhomSubtitle')}
          </p>

          <div className="grid sm:grid-cols-2 gap-4">
            {AUDIENCE.map(a => (
              <div key={a.whoKey} className={`flex items-start gap-4 rounded-2xl border p-5 ${a.color.split(' ').slice(0, 2).join(' ')}`}>
                <div className={`w-10 h-10 rounded-xl bg-white border flex items-center justify-center flex-shrink-0 shadow-sm ${a.color.split(' ')[1]} ${a.color.split(' ')[2]}`}>
                  {a.icon}
                </div>
                <div>
                  <h3 className="font-fredoka font-semibold text-base text-ink">{t(a.whoKey)}</h3>
                  <p className="text-sm font-semibold text-ink-soft mt-0.5 leading-relaxed">{t(a.descKey)}</p>
                </div>
              </div>
            ))}

            {/* Teacher CTA card */}
            <div className="flex flex-col justify-between bg-brand-tint/60 rounded-2xl border border-brand-soft p-5">
              <div>
                <p className="text-xs font-bold text-brand uppercase tracking-wide mb-2">{t('landing.powerfulForAll')}</p>
                <ul className="space-y-2.5">
                  {TEACHER_BENEFITS.map(b => (
                    <li key={b.textKey} className="flex items-center gap-2.5 text-sm font-semibold text-ink">
                      <div className="w-7 h-7 rounded-lg bg-white border border-brand-soft flex items-center justify-center text-brand flex-shrink-0 shadow-sm">
                        {b.icon}
                      </div>
                      {t(b.textKey)}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ───── FINAL CTA ───── */}
      <section className="max-w-3xl mx-auto px-6 pb-16 text-center pt-16">
        <h2 className="font-fredoka font-bold text-3xl text-ink mb-3">{t('landing.ctaTitle')}</h2>
        <p className="text-ink-soft font-semibold mb-8">{t('landing.ctaSubtitle')}</p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/oefenen"
            className="inline-flex items-center gap-2 px-8 py-3.5 bg-brand hover:bg-brand-dark text-white font-fredoka font-semibold text-lg rounded-2xl shadow-md hover:shadow-lg transition-all duration-200 hover:-translate-y-0.5"
          >
            {t('landing.startPractice')} <ArrowRight className="w-5 h-5" />
          </Link>
          <Link
            to="/register"
            className="inline-flex items-center gap-2 px-8 py-3.5 bg-white hover:bg-brand-tint text-ink font-fredoka font-semibold text-lg rounded-2xl border border-line shadow-sm transition-all duration-200 hover:-translate-y-0.5"
          >
            {t('landing.register')}
          </Link>
        </div>
      </section>

      <LegalLinks />
    </div>
  );
}
