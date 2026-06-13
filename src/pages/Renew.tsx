import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Heart, Sparkles, Clock } from 'lucide-react';
import LegalLinks from '../components/app/LegalLinks';

export default function Renew() {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-cream flex flex-col items-center justify-center px-4 py-16">
      <div className="w-full max-w-lg">

        {/* Icon */}
        <div className="flex justify-center mb-6">
          <div className="w-20 h-20 rounded-3xl bg-brand-tint border-2 border-brand-soft flex items-center justify-center shadow-sm">
            <Sparkles className="w-10 h-10 text-brand" />
          </div>
        </div>

        {/* Card */}
        <div className="bg-white border border-line rounded-2xl shadow-sm overflow-hidden">

          {/* Header */}
          <div className="bg-brand-tint border-b border-brand-soft px-7 py-5 text-center">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-white border border-brand-soft rounded-full mb-3 shadow-sm">
              <Heart className="w-3.5 h-3.5 text-brand" />
              <span className="text-xs font-bold text-brand uppercase tracking-wide">Bètatester</span>
            </div>
            <h1 className="font-fredoka font-bold text-2xl text-ink leading-tight">
              Gebruik de app volledig vrij.
            </h1>
          </div>

          {/* Body */}
          <div className="px-7 py-6 space-y-4 text-sm font-semibold text-ink-soft leading-relaxed">
            <p>
              Jij bent een van de eerste gebruikers van tafelvierkant — en dat betekent dat je
              nu <strong className="text-ink">volledige en onbeperkte toegang</strong> hebt tot alle functies, zonder dat je iets hoeft te doen.
            </p>
            <p>
              Binnenkort lanceren we een 90-dagen licentiesysteem op basis van
              <em className="text-ink"> Pay What You Want</em> — waarbij jij kiest hoeveel je het waard vindt.
              Zodra dat systeem klaar is, laten we je weten hoe je een licentie kunt activeren.
            </p>
            <div className="flex items-start gap-3 bg-brand-tint/60 border border-brand-soft/60 rounded-xl px-4 py-3.5">
              <Clock className="w-4 h-4 text-brand flex-shrink-0 mt-0.5" />
              <p className="text-ink-soft">
                Tot die tijd: <strong className="text-ink">geniet en oefen gerust.</strong> Dankjewel om erbij te zijn!
              </p>
            </div>
          </div>

          {/* Footer CTA */}
          <div className="px-7 pb-6 flex flex-col sm:flex-row gap-3">
            <Link
              to="/oefenen"
              className="flex-1 flex items-center justify-center gap-2 py-3 bg-brand hover:bg-brand-dark text-white font-fredoka font-semibold rounded-xl shadow transition-all hover:-translate-y-0.5"
            >
              Start oefenen <ArrowRight className="w-4 h-4" />
            </Link>
            <button
              onClick={() => navigate(-1)}
              className="flex-1 flex items-center justify-center gap-2 py-3 bg-white hover:bg-brand-tint text-ink font-fredoka font-semibold rounded-xl border border-line transition-all hover:-translate-y-0.5"
            >
              Terug
            </button>
          </div>
        </div>

        {/* Note */}
        <p className="mt-5 text-center text-xs font-semibold text-ink-soft">
          Vragen of feedback?{' '}
          <a href="mailto:info@bijleren.eu" className="text-brand hover:text-brand-dark underline">
            info@bijleren.eu
          </a>
        </p>

        <LegalLinks />
      </div>
    </div>
  );
}
