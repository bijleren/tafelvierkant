import { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Lock, X, UserPlus, LogIn, ClipboardList,
  LayoutGrid, HelpCircle, Eye, Search, Divide, ChevronDown, Check, Percent, ArrowRight, Sparkles, PenLine, ScanSearch,
  ChevronLeft, ChevronRight,
} from 'lucide-react';
import type { ExerciseType } from '../../lib/types';
import { useAuth } from '../../contexts/AuthContext';
import { useStudent } from '../../contexts/StudentContext';

const GROUPS = [
  {
    label: 'Tafelvierkant',
    items: [
      { value: 'view'      as ExerciseType, label: 'Ingevuld bekijken',             desc: 'Bekijk het volledige vierkant',           icon: Eye },
      { value: 'square'   as ExerciseType, label: 'Vul tafelvierkant aan',        desc: 'Sleep de tegels op de juiste plek',       icon: LayoutGrid },
      { value: 'quiz'     as ExerciseType, label: 'Los tafel op met tafelvierkant', desc: 'Klik op het antwoord op de tafel',       icon: HelpCircle },
      { value: 'zoek-fout' as ExerciseType, label: 'Zoek de fout',                desc: 'Vind het foutieve getal in het vierkant', icon: ScanSearch },
    ],
  },
  {
    label: 'Tafels (her)kennen',
    items: [
      { value: 'tafeltest'  as ExerciseType, label: 'Tafeltest',        desc: 'Typ het antwoord zo snel mogelijk',      icon: ClipboardList, locked: true },
      { value: 'herkenning' as ExerciseType, label: 'Herkenning',       desc: 'Welke tafel hoort dit getal bij?',        icon: Search },
      { value: 'volgorde'   as ExerciseType, label: 'Tafel in volgorde', desc: 'Klik de tafels in de juiste volgorde',   icon: ArrowRight },
    ],
  },
  {
    label: 'Tafels en breuken',
    items: [
      { value: 'breuken'      as ExerciseType, label: 'Breuken vereenvoudigen',           desc: 'Vereenvoudig breuken met de tabel', icon: Divide },
      { value: 'tafelbreuken' as ExerciseType, label: 'Tafels in breuken', desc: 'Herhaal de tafels via breuken',     icon: Percent },
    ],
  },
  {
    label: 'Tafels aanleren',
    items: [
      { value: 'patronen'  as ExerciseType, label: 'Patronen',  desc: 'Typ de tafel stap voor stap — ontdek het patroon', icon: Sparkles },
      { value: 'aanvullen' as ExerciseType, label: 'Aanvullen', desc: 'Vul het ontbrekende getal in de tafel aan',          icon: PenLine },
    ],
  },
] as const;

// Flat list for the dropdown (needed for lookup)
const OPTIONS = GROUPS.flatMap(g => g.items);

// ─── Guest modal ──────────────────────────────────────────────────────────────

function TafeltestGuestModal({ onClose }: { onClose: () => void }) {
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
            Tafeltest vereist een account
          </h2>
          <p className="text-sm font-semibold text-ink-soft mt-1.5 leading-relaxed">
            De Tafeltest slaat resultaten op per leerling en toont gedetailleerde analyses.
            Daarvoor heb je een account en een leerlingprofiel nodig.
          </p>
        </div>
        <div className="px-6 py-5 space-y-2.5">
          <Link
            to="/register"
            onClick={onClose}
            className="w-full flex items-center justify-center gap-2 py-3 bg-brand hover:bg-brand-dark text-white font-fredoka font-semibold text-base rounded-xl transition-colors shadow-sm"
          >
            <UserPlus className="w-4 h-4" />
            Account aanmaken
          </Link>
          <Link
            to="/login"
            onClick={onClose}
            className="w-full flex items-center justify-center gap-2 py-3 bg-white hover:bg-brand-tint text-ink font-fredoka font-semibold text-base rounded-xl border border-line transition-colors"
          >
            <LogIn className="w-4 h-4" />
            Inloggen
          </Link>
          <p className="text-center text-xs font-semibold text-ink-soft pt-1">
            Ontdek 3 weken de app. Kies nadien zelf hoeveel je het waard vindt.
          </p>
        </div>
      </div>
    </div>
  );
}

// ─── Pick carousel ───────────────────────────────────────────────────────────

type CarouselItem = typeof OPTIONS[number] & { group: string };

function PickCarousel({
  items, canTafeltest, onChange, onGuestModal, showGuestModal, onCloseGuestModal,
}: {
  items: CarouselItem[];
  canTafeltest: boolean;
  onChange: (v: ExerciseType) => void;
  onGuestModal: () => void;
  showGuestModal: boolean;
  onCloseGuestModal: () => void;
}) {
  const [idx, setIdx] = useState(0);
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  const total = items.length;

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

  const item = items[idx];
  const Icon = item.icon;
  const locked = 'locked' in item && item.locked && !canTafeltest;

  return (
    <>
      <div className="relative select-none">
        {/* Prev arrow */}
        <button
          onClick={prev}
          disabled={idx === 0}
          className="absolute left-0 top-1/2 -translate-y-1/2 z-10 -ml-1 w-8 h-8 flex items-center justify-center rounded-full bg-white border border-line shadow-sm text-ink-soft hover:text-brand hover:border-brand-soft disabled:opacity-0 disabled:pointer-events-none transition-all"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        {/* Card viewport */}
        <div
          className="overflow-hidden mx-8"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <div
            ref={trackRef}
            className="flex transition-transform duration-300 ease-out"
            style={{ transform: `translateX(-${idx * 100}%)` }}
          >
            {items.map((it, i) => {
              const Ic = it.icon;
              const lk = 'locked' in it && it.locked && !canTafeltest;
              return (
                <div key={it.value} className="flex-shrink-0 w-full px-1">
                  <div className={`relative bg-white border-2 rounded-2xl p-6 flex flex-col items-center text-center gap-4 shadow-sm transition-shadow ${i === idx ? 'border-brand-soft shadow-md' : 'border-line'}`}>
                    {lk && <Lock className="absolute top-4 right-4 w-4 h-4 text-ink-soft/40" />}
                    <span className="text-[10px] font-bold text-brand/70 uppercase tracking-widest bg-brand-tint border border-brand-soft/50 px-2.5 py-1 rounded-full">
                      {it.group}
                    </span>
                    <div className="w-16 h-16 rounded-2xl bg-brand-tint border border-brand-soft flex items-center justify-center text-brand">
                      <Ic className="w-7 h-7" />
                    </div>
                    <div>
                      <h3 className="font-fredoka font-bold text-xl text-ink leading-tight">{it.label}</h3>
                      <p className="text-sm font-semibold text-ink-soft mt-1.5 leading-relaxed max-w-xs">{it.desc}</p>
                    </div>
                    <button
                      onClick={() => {
                        if (lk) { onGuestModal(); return; }
                        onChange(it.value);
                      }}
                      className={`w-full py-3 font-fredoka font-bold text-base rounded-xl transition-colors shadow-sm ${
                        lk
                          ? 'bg-ink-soft/10 text-ink-soft border border-line'
                          : 'bg-brand hover:bg-brand-dark text-white'
                      }`}
                    >
                      {lk ? 'Account vereist' : 'Kies deze oefening'}
                    </button>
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
          className="absolute right-0 top-1/2 -translate-y-1/2 z-10 -mr-1 w-8 h-8 flex items-center justify-center rounded-full bg-white border border-line shadow-sm text-ink-soft hover:text-brand hover:border-brand-soft disabled:opacity-0 disabled:pointer-events-none transition-all"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Counter + dots */}
      <div className="flex flex-col items-center gap-2 mt-3">
        <p className="text-xs font-bold text-ink-soft tabular-nums">{idx + 1} / {total}</p>
        <div className="flex gap-1.5">
          {items.map((_, i) => (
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

      {showGuestModal && <TafeltestGuestModal onClose={onCloseGuestModal} />}
    </>
  );
}

// ─── Component ────────────────────────────────────────────────────────────────

interface Props {
  mode: 'pick' | 'dropdown';
  value: ExerciseType;
  onChange: (v: ExerciseType) => void;
}

export default function ExerciseSelector({ mode, value, onChange }: Props) {
  const { user } = useAuth();
  const { activeStudent } = useStudent();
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

  function handleSelect(opt: typeof OPTIONS[number]) {
    if (opt.locked && !canTafeltest) { setShowGuestModal(true); return; }
    onChange(opt.value);
    setDropdownOpen(false);
  }

  // ── Pick mode: carousel ──────────────────────────────────────────────────

  if (mode === 'pick') {
    const allItems = GROUPS.flatMap(g => g.items.map(i => ({ ...i, group: g.label })));
    return (
      <PickCarousel
        items={allItems}
        canTafeltest={canTafeltest}
        onChange={onChange}
        onGuestModal={() => setShowGuestModal(true)}
        showGuestModal={showGuestModal}
        onCloseGuestModal={() => setShowGuestModal(false)}
      />
    );
  }

  // ── Dropdown mode: compact selector ──────────────────────────────────────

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
          <span className="flex-1 font-fredoka font-semibold text-ink">{selectedOpt?.label}</span>
          <ChevronDown className={`w-4 h-4 text-ink-soft flex-shrink-0 transition-transform duration-200 ${dropdownOpen ? 'rotate-180' : ''}`} />
        </button>

        {dropdownOpen && (
          <div className="absolute left-0 top-[calc(100%+6px)] w-full bg-white border border-line rounded-xl shadow-xl z-20 overflow-hidden">
            {GROUPS.map((group, gi) => (
              <div key={group.label}>
                {gi > 0 && <div className="h-px bg-line mx-0" />}
                <div className="px-4 pt-2.5 pb-1">
                  <p className="text-[10px] font-bold text-ink-soft uppercase tracking-widest">{group.label}</p>
                </div>
                {group.items.map(opt => {
                  const locked = 'locked' in opt && opt.locked && !canTafeltest;
                  const Icon = opt.icon;
                  const isSelected = value === opt.value;
                  return (
                    <button
                      key={opt.value}
                      onClick={() => handleSelect(opt as typeof OPTIONS[number])}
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
                          {opt.label}
                        </p>
                        <p className="text-[11px] font-semibold text-ink-soft">{opt.desc}</p>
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
