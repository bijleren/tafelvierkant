import { useState, useEffect, FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { KeyRound, Eye, EyeOff, CheckCircle, AlertCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useI18n } from '../contexts/I18nContext';
import LegalLinks from '../components/app/LegalLinks';

export default function ResetPassword() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const [ready, setReady] = useState(false);

  // Supabase processes the recovery token from the URL hash automatically.
  // The PASSWORD_RECOVERY event fires once the session is established.
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setReady(true);
      }
    });

    // Also check if there's already a session (e.g. page re-mounted after token exchange)
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) setReady(true);
    });

    return () => subscription.unsubscribe();
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');

    if (password.length < 8) {
      setError(t('resetPasswordPage.passwordTooShort'));
      return;
    }
    if (password !== confirm) {
      setError(t('resetPasswordPage.passwordMismatch'));
      return;
    }

    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);

    if (error) {
      setError(error.message);
    } else {
      setDone(true);
      setTimeout(() => navigate('/login'), 3000);
    }
  }

  return (
    <div className="min-h-screen bg-cream flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md">

        <div className="flex flex-col items-center mb-8 gap-3">
          <a href="https://bijleren.eu" target="_blank" rel="noopener">
            <img src="/bijleren.png" alt="bijleren.eu" className="h-14 w-auto" />
          </a>
          <div className="text-center">
            <h1 className="font-fredoka font-semibold text-2xl text-ink">{t('resetPasswordPage.title')}</h1>
            <p className="text-sm font-semibold text-ink-soft mt-1">{t('resetPasswordPage.subtitle')}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-line shadow-sm p-8">
          {done ? (
            <div className="flex flex-col items-center text-center gap-4 py-4">
              <div className="w-14 h-14 bg-correct-bg border border-correct-line rounded-full flex items-center justify-center">
                <CheckCircle className="w-7 h-7 text-correct-line" />
              </div>
              <div>
                <h2 className="font-fredoka font-semibold text-xl text-ink mb-1">{t('resetPasswordPage.success')}</h2>
                <p className="text-sm font-semibold text-ink-soft">{t('resetPasswordPage.successDesc')}</p>
              </div>
              <Link
                to="/login"
                className="mt-2 inline-flex items-center gap-2 px-5 py-2.5 bg-brand hover:bg-brand-dark text-white font-fredoka font-semibold rounded-xl transition-colors"
              >
                {t('resetPasswordPage.toLogin')}
              </Link>
            </div>
          ) : !ready ? (
            <div className="flex flex-col items-center gap-4 py-6">
              <div className="flex items-center gap-2 bg-wrong-bg border border-wrong-line rounded-xl p-4 text-sm font-semibold text-ink w-full">
                <AlertCircle className="w-4 h-4 text-wrong-line flex-shrink-0" />
                {t('resetPasswordPage.invalidLink')}
              </div>
              <Link
                to="/forgot-password"
                className="text-sm font-bold text-brand hover:text-brand-dark transition-colors"
              >
                {t('forgotPasswordPage.submit')}
              </Link>
            </div>
          ) : (
            <>
              {error && (
                <div className="mb-5 flex items-center gap-2 bg-wrong-bg border border-wrong-line rounded-xl p-3 text-sm font-semibold text-ink">
                  <AlertCircle className="w-4 h-4 text-wrong-line flex-shrink-0" />
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-bold text-ink mb-1.5">{t('resetPasswordPage.newPassword')}</label>
                  <div className="relative">
                    <input
                      type={showPw ? 'text' : 'password'}
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      required
                      minLength={8}
                      placeholder="••••••••"
                      autoComplete="new-password"
                      className="w-full px-4 py-3 pr-12 rounded-xl border border-line text-ink font-semibold placeholder:text-ink-soft/40 focus:outline-none focus:ring-2 focus:ring-brand-soft"
                    />
                    <button type="button" onClick={() => setShowPw(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-soft hover:text-ink">
                      {showPw ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-bold text-ink mb-1.5">{t('resetPasswordPage.confirmPassword')}</label>
                  <input
                    type={showPw ? 'text' : 'password'}
                    value={confirm}
                    onChange={e => setConfirm(e.target.value)}
                    required
                    placeholder="••••••••"
                    autoComplete="new-password"
                    className="w-full px-4 py-3 rounded-xl border border-line text-ink font-semibold placeholder:text-ink-soft/40 focus:outline-none focus:ring-2 focus:ring-brand-soft"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 bg-brand hover:bg-brand-dark disabled:opacity-60 text-white font-fredoka font-semibold text-lg rounded-xl transition-colors flex items-center justify-center gap-2 mt-2"
                >
                  {loading
                    ? <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    : <><KeyRound className="w-5 h-5" /> {t('resetPasswordPage.submit')}</>
                  }
                </button>
              </form>
            </>
          )}
        </div>

        <LegalLinks />
      </div>
    </div>
  );
}
