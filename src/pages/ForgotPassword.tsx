import { useState, FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowLeft, CheckCircle, AlertCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useI18n } from '../contexts/I18nContext';
import LegalLinks from '../components/app/LegalLinks';

export default function ForgotPassword() {
  const { t } = useI18n();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setLoading(false);
    if (error) {
      setError(error.message);
    } else {
      setSent(true);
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
            <h1 className="font-fredoka font-semibold text-2xl text-ink">{t('forgotPasswordPage.title')}</h1>
            <p className="text-sm font-semibold text-ink-soft mt-1 max-w-xs">{t('forgotPasswordPage.subtitle')}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-line shadow-sm p-8">
          {sent ? (
            <div className="flex flex-col items-center text-center gap-4 py-4">
              <div className="w-14 h-14 bg-correct-bg border border-correct-line rounded-full flex items-center justify-center">
                <CheckCircle className="w-7 h-7 text-correct-line" />
              </div>
              <div>
                <h2 className="font-fredoka font-semibold text-xl text-ink mb-1">{t('forgotPasswordPage.success')}</h2>
                <p className="text-sm font-semibold text-ink-soft leading-relaxed">{t('forgotPasswordPage.successDesc')}</p>
              </div>
              <Link
                to="/login"
                className="mt-2 flex items-center gap-1.5 text-sm font-bold text-brand hover:text-brand-dark transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                {t('forgotPasswordPage.backToLogin')}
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
                  <label className="block text-sm font-bold text-ink mb-1.5">{t('forgotPasswordPage.email')}</label>
                  <input
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    required
                    placeholder="naam@school.be"
                    autoComplete="email"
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
                    : <><Mail className="w-5 h-5" /> {t('forgotPasswordPage.submit')}</>
                  }
                </button>
              </form>

              <div className="mt-6 text-center">
                <Link
                  to="/login"
                  className="flex items-center justify-center gap-1.5 text-sm font-bold text-ink-soft hover:text-ink transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                  {t('forgotPasswordPage.backToLogin')}
                </Link>
              </div>
            </>
          )}
        </div>

        <LegalLinks />
      </div>
    </div>
  );
}
