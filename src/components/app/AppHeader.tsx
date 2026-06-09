export default function AppHeader() {
  return (
    <div className="pt-5 pb-4 border-b-[3px] border-brand flex items-center gap-4">
      <a href="https://bijleren.eu" target="_blank" rel="noopener" className="flex-shrink-0">
        <img src="/bijleren.png" alt="bijleren.eu" className="h-12 w-auto" />
      </a>
      <div>
        <h1 className="font-fredoka font-semibold text-3xl text-ink leading-tight">
          tafelvierkant
        </h1>
        <p className="mt-0.5 text-sm text-ink-soft font-semibold">
          Vul het tafelvierkant — sleep of tik elk antwoord op de{' '}
          <span className="text-brand font-bold">juiste plaats</span>
        </p>
      </div>
    </div>
  );
}
