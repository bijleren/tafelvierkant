import { useState } from 'react';
import { X, Star, CheckCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useRatingPrompt } from '../../hooks/useRatingPrompt';

interface Props {
  appId: string;
  triggerAfterMs?: number;
  question?: string;
  placeholder?: string;
}

export default function RatingBanner({
  appId,
  triggerAfterMs,
  question = 'Hoeveel sterren geef je tafelvierkant.be op dit moment?',
  placeholder = 'Wil je iets kwijt? (niet verplicht)',
}: Props) {
  const { user } = useAuth();
  const { visible, dismiss, markDone, sessionMs } = useRatingPrompt({ appId, triggerAfterMs });

  const [hovered, setHovered] = useState(0);
  const [selected, setSelected] = useState(0);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  if (!visible) return null;

  async function handleSubmit() {
    if (!selected) return;
    setLoading(true);
    await supabase.from('app_ratings').insert({
      app_id: appId,
      rating: selected,
      comment: comment.trim() || null,
      user_id: user?.id ?? null,
      user_email: user?.email ?? null,
      session_ms: sessionMs(),
      url: window.location.href,
      user_agent: navigator.userAgent,
      locale: navigator.language,
    });
    setLoading(false);
    setDone(true);
    setTimeout(() => markDone(), 2000);
  }

  const displayStars = hovered || selected;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-[60] p-4 sm:p-6 pointer-events-none">
      <div className="pointer-events-auto max-w-lg mx-auto bg-white border border-line rounded-2xl shadow-xl animate-slide-up">

        {done ? (
          <div className="flex items-center gap-3 px-5 py-4">
            <CheckCircle className="w-6 h-6 text-ok-line flex-shrink-0" />
            <p className="font-fredoka font-semibold text-base text-ink">
              Bedankt voor je beoordeling!
            </p>
          </div>
        ) : (
          <div className="px-5 py-4 space-y-3">

            {/* Header row */}
            <div className="flex items-start justify-between gap-3">
              <p className="font-fredoka font-bold text-base text-ink leading-snug pt-0.5">
                {question}
              </p>
              <button
                onClick={dismiss}
                className="p-1.5 rounded-lg text-ink-soft hover:text-ink hover:bg-brand-tint transition-colors flex-shrink-0"
                aria-label="Sluiten"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Stars */}
            <div
              className="flex gap-1.5"
              onMouseLeave={() => setHovered(0)}
            >
              {[1, 2, 3, 4, 5].map(n => (
                <button
                  key={n}
                  onClick={() => setSelected(n)}
                  onMouseEnter={() => setHovered(n)}
                  className="p-0.5 transition-transform hover:scale-110 active:scale-95"
                  aria-label={`${n} ster${n !== 1 ? 'ren' : ''}`}
                >
                  <Star
                    className="w-8 h-8 transition-colors"
                    style={{
                      color: n <= displayStars ? '#f59e0b' : '#d1cfc9',
                      fill: n <= displayStars ? '#f59e0b' : 'none',
                    }}
                  />
                </button>
              ))}
            </div>

            {/* Comment + submit — only show after a star is chosen */}
            {selected > 0 && (
              <div className="space-y-2.5 pt-0.5">
                <textarea
                  value={comment}
                  onChange={e => setComment(e.target.value.slice(0, 2000))}
                  placeholder={placeholder}
                  rows={2}
                  className="w-full px-4 py-2.5 rounded-xl border border-line text-ink font-semibold text-sm placeholder:text-ink-soft/40 focus:outline-none focus:ring-2 focus:ring-brand-soft resize-none"
                />
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs font-semibold text-ink-soft">
                    {comment.length > 0 ? `${comment.length}/2000` : ''}
                  </p>
                  <button
                    onClick={handleSubmit}
                    disabled={loading}
                    className="flex items-center gap-2 px-5 py-2 bg-brand hover:bg-brand-dark disabled:opacity-60 text-white font-fredoka font-semibold text-sm rounded-xl transition-colors"
                  >
                    {loading
                      ? <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      : 'Versturen'
                    }
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
