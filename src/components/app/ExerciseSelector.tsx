import { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Lock, X, UserPlus, LogIn, ClipboardList,
  LayoutGrid, HelpCircle, Eye, Search, Divide, ChevronDown, Check, Percent, ArrowRight, Sparkles, PenLine, ScanSearch, Grid3x3, Calculator, ArrowLeftRight, Ruler, Languages,
} from 'lucide-react';
import type { ExerciseType } from '../../lib/types';
import { useAuth } from '../../contexts/AuthContext';
import { useStudent } from '../../contexts/StudentContext';
import { useI18n } from '../../contexts/I18nContext';
import ExerciseAnimation from './ExerciseAnimation';

type OptionDef = {
  value: ExerciseType;
  labelKey: string;
  descKey: string;
  icon: React.FC<{ className?: string }>;
  locked?: true;
};

type GroupDef = {
  labelKey: string;
  items: OptionDef[];
};

const GROUPS: GroupDef[] = [
  {
    labelKey: 'exercises.groups.square',
    items: [
      { value: 'view',       labelKey: 'exercises.view.name',       descKey: 'exercises.view.desc',       icon: Eye },
      { value: 'square',     labelKey: 'exercises.square.name',     descKey: 'exercises.square.desc',     icon: LayoutGrid },
      { value: 'quiz',       labelKey: 'exercises.quiz.name',       descKey: 'exercises.quiz.desc',       icon: HelpCircle },
      { value: 'zoek-fout',  labelKey: 'exercises.zoek-fout.name',  descKey: 'exercises.zoek-fout.desc',  icon: ScanSearch },
    ],
  },
  {
    labelKey: 'exercises.groups.recognize',
    items: [
      { value: 'tafeltest',  labelKey: 'exercises.tafeltest.name',  descKey: 'exercises.tafeltest.desc',  icon: ClipboardList, locked: true },
      { value: 'deeltest',   labelKey: 'exercises.deeltest.name',   descKey: 'exercises.deeltest.desc',   icon: ClipboardList, locked: true },
      { value: 'herkenning', labelKey: 'exercises.herkenning.name', descKey: 'exercises.herkenning.desc', icon: Search },
      { value: 'volgorde',   labelKey: 'exercises.volgorde.name',   descKey: 'exercises.volgorde.desc',   icon: ArrowRight },
      { value: 'liniaal',    labelKey: 'exercises.liniaal.name',    descKey: 'exercises.liniaal.desc',    icon: Ruler },
      { value: 'rekentaal',  labelKey: 'exercises.rekentaal.name',  descKey: 'exercises.rekentaal.desc',  icon: Languages },
    ],
  },
  {
    labelKey: 'exercises.groups.fractions',
    items: [
      { value: 'breuken',             labelKey: 'exercises.breuken.name',             descKey: 'exercises.breuken.desc',             icon: Divide },
      { value: 'tafelbreuken',        labelKey: 'exercises.tafelbreuken.name',        descKey: 'exercises.tafelbreuken.desc',        icon: Percent },
      { value: 'breuken_vergelijken', labelKey: 'exercises.breuken_vergelijken.name', descKey: 'exercises.breuken_vergelijken.desc', icon: ArrowRight },
    ],
  },
  {
    labelKey: 'exercises.groups.learn',
    items: [
      { value: 'patronen',  labelKey: 'exercises.patronen.name',  descKey: 'exercises.patronen.desc',  icon: Sparkles },
      { value: 'aanvullen', labelKey: 'exercises.aanvullen.name', descKey: 'exercises.aanvullen.desc', icon: PenLine },
    ],
  },
  {
    labelKey: 'exercises.groups.surface',
    items: [
      { value: 'hoeveel_vakjes',    labelKey: 'exercises.hoeveel_vakjes.name',    descKey: 'exercises.hoeveel_vakjes.desc',    icon: Grid3x3 },
      { value: 'breuk_oppervlakte', labelKey: 'exercises.breuk_oppervlakte.name', descKey: 'exercises.breuk_oppervlakte.desc', icon: Percent },
    ],
  },
  {
    labelKey: 'exercises.groups.calculator',
    items: [
      { value: 'calc_solve',     labelKey: 'exercises.calc_solve.name',     descKey: 'exercises.calc_solve.desc',     icon: Calculator },
      { value: 'calc_sequence',  labelKey: 'exercises.calc_sequence.name',  descKey: 'exercises.calc_sequence.desc',  icon: Calculator },
    ],
  },
  {
    labelKey: 'exercises.groups.sort',
    items: [
      { value: 'sorteer_volgorde', labelKey: 'exercises.sorteer_volgorde.name', descKey: 'exercises.sorteer_volgorde.desc', icon: ArrowLeftRight },
      { value: 'sorteer_thuis',    labelKey: 'exercises.sorteer_thuis.name',    descKey: 'exercises.sorteer_thuis.desc',    icon: Check },
      { value: 'sorteer_tafel',    labelKey: 'exercises.sorteer_tafel.name',    descKey: 'exercises.sorteer_tafel.desc',    icon: LayoutGrid },
    ],
  },
];

const OPTIONS = GROUPS.flatMap(g => g.items);

function TafeltestGuestModal({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="bg-white rounded-2xl border border-line shadow-xl w-full max-w-sm overflow-hidden">
        <div className="bg-brand-tint border-b border-brand-soft px-6 pt-6 pb-5">
          <div className="flex items-start justify-between gap-3">
            <div className="w-11 h-11 rounded-xl bg-white border border-brand-soft flex items-center justify-center shadow-sm flex-shrink-0">
              <ClipboardList className="w-5 h-5 text-brand" />
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-ink-soft hover:text-ink hover:bg-white/60 transition-colors flex-shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <h2 className="font-fredoka font-bold text-xl text-ink mt-3 leading-tight">
            {t('exercises.guestModal.title')}
          </h2>
          <p className="text-sm font-semibold text-ink-soft mt-1.5 leading-relaxed">
            {t('exercises.guestModal.body')}
          </p>
        </div>
        <div className="px-6 py-5 space-y-2.5">
          <Link
            to="/register"
            onClick={onClose}
            className="w-full flex items-center justify-center gap-2 py-3 bg-brand hover:bg-brand-dark text-white font-fredoka font-semibold text-base rounded-xl transition-colors shadow-sm"
          >
            <UserPlus className="w-4 h-4" />
            {t('exercises.guestModal.createAccount')}
          </Link>
          <Link
            to="/login"
            onClick={onClose}
            className="w-full flex items-center justify-center gap-2 py-3 bg-white hover:bg-brand-tint text-ink font-fredoka font-semibold text-base rounded-xl border border-line transition-colors"
          >
            <LogIn className="w-4 h-4" />
            {t('exercises.guestModal.login')}
          </Link>
          <p className="text-center text-xs font-semibold text-ink-soft pt-1">
            {t('exercises.guestModal.trial')}
          </p>
        </div>
      </div>
    </div>
  );
}

interface Props {
  mode: 'pick' | 'dropdown';
  value: ExerciseType;
  onChange: (v: ExerciseType) => void;
}

export default function ExerciseSelector({ mode, value, onChange }: Props) {
  const { user } = useAuth();
  const { activeStudent } = useStudent();
  const { t } = useI18n();
  const [showGuestModal, setShowGuestModal] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const canTafeltest = !!(user && activeStudent);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    if (dropdownOpen) document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [dropdownOpen]);

  function handleSelect(opt: OptionDef) {
    if (opt.locked && !canTafeltest) { setShowGuestModal(true); return; }
    onChange(opt.value);
    setDropdownOpen(false);
  }

  if (mode === 'pick') {
    return (
      <>
        <div className="space-y-5">
          {GROUPS.map(group => (
            <div key={group.labelKey}>
              <p className="text-[11px] font-bold text-ink-soft uppercase tracking-widest mb-2 px-0.5">
                {t(group.labelKey)}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {group.items.map(opt => {
                  const locked = opt.locked && !canTafeltest;
                  const Icon = opt.icon;
                  return (
                    <button
                      key={opt.value}
                      onClick={() => locked ? setShowGuestModal(true) : onChange(opt.value)}
                      className="relative flex flex-col gap-3 p-3 bg-white border border-line rounded-2xl shadow-sm hover:border-brand-soft hover:bg-brand-tint/30 hover:shadow-md transition-all text-left group"
                    >
                      {locked && (
                        <Lock className="absolute top-2.5 right-2.5 w-3.5 h-3.5 text-ink-soft/40" />
                      )}
                      <div className="h-14 rounded-xl bg-brand-tint/40 overflow-hidden flex items-center justify-center">
                        <ExerciseAnimation type={opt.value} />
                      </div>
                      <div>
                        <p className="font-fredoka font-semibold text-sm text-ink leading-tight">{t(opt.labelKey)}</p>
                        <p className="text-[11px] font-semibold text-ink-soft mt-0.5 leading-relaxed">{t(opt.descKey)}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
        {showGuestModal && <TafeltestGuestModal onClose={() => setShowGuestModal(false)} />}
      </>
    );
  }

  const selectedOpt = OPTIONS.find(o => o.value === value);
  const SelectedIcon = selectedOpt?.icon ?? LayoutGrid;

  return (
    <>
      <div className="relative" ref={dropdownRef}>
        <button
          onClick={() => setDropdownOpen(v => !v)}
          className="w-full flex items-center gap-3 px-4 py-3 bg-white border border-line rounded-xl hover:border-brand-soft transition-colors text-left"
        >
          <div className="w-7 h-7 rounded-lg bg-brand-tint border border-brand-soft flex items-center justify-center text-brand flex-shrink-0">
            <SelectedIcon className="w-3.5 h-3.5" />
          </div>
          <span className="flex-1 font-fredoka font-semibold text-ink">{selectedOpt ? t(selectedOpt.labelKey) : ''}</span>
          <ChevronDown className={`w-4 h-4 text-ink-soft flex-shrink-0 transition-transform duration-200 ${dropdownOpen ? 'rotate-180' : ''}`} />
        </button>

        {dropdownOpen && (
          <div className="absolute left-0 top-[calc(100%+6px)] w-full bg-white border border-line rounded-xl shadow-xl z-20 overflow-hidden">
            {GROUPS.map((group, gi) => (
              <div key={group.labelKey}>
                {gi > 0 && <div className="h-px bg-line mx-0" />}
                <div className="px-4 pt-2.5 pb-1">
                  <p className="text-[10px] font-bold text-ink-soft uppercase tracking-widest">{t(group.labelKey)}</p>
                </div>
                {group.items.map(opt => {
                  const locked = opt.locked && !canTafeltest;
                  const Icon = opt.icon;
                  const isSelected = value === opt.value;
                  return (
                    <button
                      key={opt.value}
                      onClick={() => handleSelect(opt)}
                      className={`w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors ${
                        isSelected ? 'bg-brand-tint' : 'hover:bg-brand-tint/40'
                      }`}
                    >
                      <div className={`w-7 h-7 rounded-lg border flex items-center justify-center flex-shrink-0 ${
                        isSelected ? 'bg-brand border-brand text-white' : 'bg-brand-tint border-brand-soft text-brand'
                      }`}>
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className={`font-fredoka font-semibold text-sm leading-tight ${isSelected ? 'text-brand' : 'text-ink'}`}>
                          {t(opt.labelKey)}
                        </p>
                        <p className="text-[11px] font-semibold text-ink-soft">{t(opt.descKey)}</p>
                      </div>
                      {locked && <Lock className="w-3.5 h-3.5 text-ink-soft/40 flex-shrink-0" />}
                      {isSelected && !locked && <Check className="w-3.5 h-3.5 text-brand flex-shrink-0" />}
                    </button>
                  );
                })}
                <div className="pb-1" />
              </div>
            ))}
          </div>
        )}
      </div>
      {showGuestModal && <TafeltestGuestModal onClose={() => setShowGuestModal(false)} />}
    </>
  );
}
