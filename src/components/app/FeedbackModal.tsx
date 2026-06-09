import { useState, useEffect, useRef } from 'react';
import { X, Bug, Lightbulb, HelpCircle, CheckCircle, AlertCircle, ChevronDown } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

type FeedbackType = 'bug' | 'suggestie' | 'vraag';

const TYPES: { value: FeedbackType; label: string; icon: React.ReactNode; desc: string }[] = [
  { value: 'bug',       label: 'Fout melden',   icon: <Bug className="w-4 h-4" />,         desc: 'Iets werkt niet goed' },
  { value: 'suggestie', label: 'Suggestie',      icon: <Lightbulb className="w-4 h-4" />,   desc: 'Idee of verbetering' },
  { value: 'vraag',     label: 'Vraag',          icon: <HelpCircle className="w-4 h-4" />,  desc: 'Ik heb een vraag' },
];

interface Props {
  open: boolean;
  onClose: () => void;
}

export default function FeedbackModal({ open, onClose }: Props) {
  const { user } = useAuth();
  const [type, setType] = useState<FeedbackType>('bug');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const overlayRef = useRef<HTMLDivElement>(null);

  // Reset state each time the modal opens
  useEffect(() => {
    if (open) {
      setType('bug');
      setTitle('');
      setDescription('');
      setLoading(false);
      setDone(false);
      setError('');
    }
  }, [open]);

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    function handler(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [open, onClose]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const trimTitle = title.trim();
    const trimDesc = description.trim();
    if (!trimTitle) return setError('Geef een korte omschrijving.');
    if (!trimDesc) return setError('Voeg meer details toe.');

    setLoading(true);
    const { error: dbErr } = await supabase.from('bug_reports').insert({
      type,
      title: trimTitle,
      description: trimDesc,
      user_id: user?.id ?? null,
      user_email: user?.email ?? null,
      url: window.location.href,
      user_agent: navigator.userAgent,
      viewport: `${window.innerWidth}x${window.innerHeight}`,
      locale: navigator.language,
      status: 'new',
    });
    setLoading(false);

    if (dbErr) {
      setError('Er ging iets mis. Probeer het later opnieuw.');
    } else {
      setDone(true);
    }
  }

  if (!open) return null;

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
      onMouseDown={e => { if (e.target === overlayRef.current) onClose(); }}
    >
      <div className="bg-white rounded-2xl border border-line shadow-xl w-full max-w-md animate-slide-up">

        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-line">
          <h2 className="font-fredoka font-semibold text-xl text-ink">Feedback geven</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg text-ink-soft hover:text-ink hover:bg-brand-tint transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {done ? (
          <div className="px-6 py-10 text-center space-y-3">
            <CheckCircle className="w-14 h-14 text-ok-line mx-auto" />
            <h3 className="font-fredoka font-semibold text-xl text-ink">Bedankt!</h3>
            <p className="text-sm font-semibold text-ink-soft">
              Je melding is ontvangen. We bekijken het zo snel mogelijk.
            </p>
            <button
              onClick={onClose}
              className="mt-2 px-6 py-2.5 bg-brand hover:bg-brand-dark text-white font-fredoka font-semibold rounded-xl transition-colors"
            >
              Sluiten
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="px-6 py-5 space-y-5">

            {/* Type selector */}
            <div>
              <label className="block text-sm font-bold text-ink mb-2">Type melding</label>
              <div className="grid grid-cols-3 gap-2">
                {TYPES.map(t => (
                  <button
                    key={t.value}
                    type="button"
                    onClick={() => setType(t.value)}
                    className={`py-2.5 px-2 rounded-xl border text-center transition-all ${
                      type === t.value
                        ? 'bg-brand-dark border-brand-dark text-white shadow-sm'
                        : 'bg-white border-line text-ink hover:border-brand-soft hover:bg-brand-tint/50'
                    }`}
                  >
                    <div className={`flex justify-center mb-1 ${type === t.value ? 'text-white' : 'text-brand'}`}>
                      {t.icon}
                    </div>
                    <div className="font-fredoka font-semibold text-[13px] leading-tight">{t.label}</div>
                    <div className={`text-[10px] font-semibold mt-0.5 ${type === t.value ? 'text-white/70' : 'text-ink-soft'}`}>{t.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Title */}
            <div>
              <label className="block text-sm font-bold text-ink mb-1.5">
                Omschrijving <span className="font-semibold text-ink-soft text-xs">({title.length}/200)</span>
              </label>
              <input
                type="text"
                value={title}
                onChange={e => setTitle(e.target.value.slice(0, 200))}
                placeholder={
                  type === 'bug' ? 'Bijv. "Tafelvierkant laadt niet"' :
                  type === 'suggestie' ? 'Bijv. "Kleur per tafel kiezen"' :
                  'Bijv. "Hoe voeg ik een leerling toe?"'
                }
                required
                className="w-full px-4 py-3 rounded-xl border border-line text-ink font-semibold text-sm placeholder:text-ink-soft/40 focus:outline-none focus:ring-2 focus:ring-brand-soft"
              />
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-bold text-ink mb-1.5">
                Details <span className="font-semibold text-ink-soft text-xs">({description.length}/5000)</span>
              </label>
              <textarea
                value={description}
                onChange={e => setDescription(e.target.value.slice(0, 5000))}
                placeholder={
                  type === 'bug' ? 'Beschrijf wat er fout gaat, welke stappen je nam, en wat je verwachtte...' :
                  type === 'suggestie' ? 'Beschrijf je idee en waarom het nuttig zou zijn...' :
                  'Stel gerust je vraag...'
                }
                required
                rows={4}
                className="w-full px-4 py-3 rounded-xl border border-line text-ink font-semibold text-sm placeholder:text-ink-soft/40 focus:outline-none focus:ring-2 focus:ring-brand-soft resize-none"
              />
            </div>

            {error && (
              <div className="flex items-center gap-2 bg-wrong-bg border border-wrong-line rounded-xl p-3 text-sm font-semibold text-ink">
                <AlertCircle className="w-4 h-4 text-wrong-line flex-shrink-0" />
                {error}
              </div>
            )}

            {!user && (
              <p className="text-xs font-semibold text-ink-soft bg-brand-tint border border-brand-soft rounded-xl px-3 py-2">
                Je bent niet ingelogd — je melding wordt anoniem verstuurd.
              </p>
            )}

            <div className="flex gap-3 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-3 rounded-xl border border-line text-ink font-fredoka font-semibold text-base hover:bg-brand-tint transition-colors"
              >
                Annuleren
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 py-3 bg-brand hover:bg-brand-dark disabled:opacity-60 text-white font-fredoka font-semibold text-base rounded-xl transition-colors flex items-center justify-center gap-2"
              >
                {loading
                  ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  : 'Versturen'
                }
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
