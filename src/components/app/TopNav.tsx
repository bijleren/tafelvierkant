import { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LogIn, LogOut, ChevronDown, Users, School, BarChart2, Grid3X3, Tag, HelpCircle, RefreshCw, Pencil, UserCog, ScanLine } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useStudent } from '../../contexts/StudentContext';
import { useLicense, type LicenseStatusCode } from '../../contexts/LicenseContext';
import { useI18n } from '../../contexts/I18nContext';
import { LANGUAGES, type Lang } from '../../lib/i18n';
import { StudentAvatar } from '../../pages/StudentPicker';


function LicenseBadge({ status }: { status: LicenseStatusCode | null }) {
  const { t } = useI18n();
  if (!status || status === 'active') return null;
  const map: Record<string, { key: string; cls: string }> = {
    trial:   { key: 'license.trial',   cls: 'bg-amber-100 text-amber-700 border-amber-200' },
    grace:   { key: 'license.expired', cls: 'bg-orange-100 text-orange-700 border-orange-200' },
    expired: { key: 'license.expired', cls: 'bg-wrong-bg text-wrong-line border-wrong-line' },
    none:    { key: 'license.none',    cls: 'bg-wrong-bg text-wrong-line border-wrong-line' },
  };
  const cfg = map[status];
  if (!cfg) return null;
  return (
    <span className={`text-[9px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded-md border ${cfg.cls}`}>
      {t(cfg.key)}
    </span>
  );
}

function LangSwitcher() {
  const { lang, setLang } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const current = LANGUAGES.find(l => l.code === lang)!;

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(v => !v)}
        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-line hover:border-brand-soft transition-colors bg-white text-sm font-semibold text-ink"
        aria-label="Select language"
      >
        <span className="text-base leading-none">{current.flag}</span>
        <span className="hidden sm:inline text-xs font-bold text-ink-soft">{current.code.toUpperCase()}</span>
        <ChevronDown className={`w-3 h-3 text-ink-soft transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="absolute right-0 top-[calc(100%+6px)] w-40 bg-white border border-line rounded-xl shadow-lg overflow-hidden z-50">
          {LANGUAGES.map(l => (
            <button
              key={l.code}
              onClick={() => { setLang(l.code as Lang); setOpen(false); }}
              className={`w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-semibold transition-colors ${
                l.code === lang
                  ? 'bg-brand-tint text-brand'
                  : 'text-ink hover:bg-brand-tint'
              }`}
            >
              <span className="text-base leading-none">{l.flag}</span>
              {l.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function TopNav() {
  const { user, signOut } = useAuth();
  const { activeStudent, setActiveStudent, activeSchool, setActiveSchool, isKioskMode, logoutKiosk } = useStudent();
  const { licenseStatus } = useLicense();
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [kioskOpen, setKioskOpen] = useState(false);
  const kioskRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const loginRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const licStatus = licenseStatus?.status ?? null;

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
      if (loginRef.current && !loginRef.current.contains(e.target as Node)) setLoginOpen(false);
      if (kioskRef.current && !kioskRef.current.contains(e.target as Node)) setKioskOpen(false);
    }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    function onFsChange() { setIsFullscreen(!!document.fullscreenElement); }
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const accountInitials = user?.user_metadata?.full_name
    ? (user.user_metadata.full_name as string).split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase()
    : user?.email?.[0]?.toUpperCase() ?? '?';

  const isApp = location.pathname === '/oefenen' || location.pathname.startsWith('/oefenen/');
  const isHistory = location.pathname === '/history';
  const isPricing = location.pathname === '/pricing';
  const isWaarom = location.pathname === '/waarom';

  function navLinkClass(active: boolean) {
    return `flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-sm font-semibold transition-colors ${
      active
        ? 'bg-brand-tint border-brand-soft text-brand'
        : 'border-line hover:border-brand-soft text-ink-soft hover:text-brand'
    }`;
  }

  return (
    <>
    {isFullscreen && <div className="h-[53px]" />}
    <nav className={`bg-white border-b border-line z-[100] shadow-sm ${isFullscreen ? 'fixed top-0 left-0 right-0' : 'sticky top-0'}`}>
      <div className="w-full px-4 py-2.5 flex items-center justify-between gap-4">

        {/* Left: logo + nav links */}
        <div className="flex items-center gap-3">
          <Link to="/" className="flex items-center gap-2 flex-shrink-0">
            <img src="/bijleren.png" alt="bijleren.eu" className="h-8 w-auto" />
            <span className="font-fredoka font-bold text-xl text-ink hidden sm:block">{t('app.name')}</span>
          </Link>

          <button
            onClick={() => navigate('/oefenen', { state: { navTs: Date.now() } })}
            className={navLinkClass(isApp)}
          >
            <Grid3X3 className="w-4 h-4" />
            <span className="hidden sm:inline">{t('nav.practice')}</span>
          </button>

          <Link to="/waarom" className={navLinkClass(isWaarom)}>
            <HelpCircle className="w-4 h-4" />
            <span className="hidden sm:inline">{t('nav.why')}</span>
          </Link>

          <Link to="/pricing" className={navLinkClass(isPricing)}>
            <Tag className="w-4 h-4" />
            <span className="hidden sm:inline">{t('nav.pricing')}</span>
          </Link>

          {activeStudent && !isKioskMode && (
            <Link to="/history" className={navLinkClass(isHistory)}>
              <BarChart2 className="w-4 h-4" />
              <span className="hidden sm:inline">{t('nav.history')}</span>
            </Link>
          )}
        </div>

        {/* Right: lang switcher + account */}
        <div className="flex items-center gap-2">
          <LangSwitcher />

          {isKioskMode && activeStudent ? (
            <div className="relative" ref={kioskRef}>
              <button
                onClick={() => setKioskOpen(v => !v)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-line hover:border-brand-soft transition-colors bg-white"
              >
                <StudentAvatar student={activeStudent} size="sm" />
                <span className="hidden sm:block font-bold text-sm text-ink max-w-[110px] truncate">
                  {activeStudent.first_name} {activeStudent.last_name}
                </span>
                <ChevronDown className={`w-4 h-4 text-ink-soft transition-transform duration-200 ${kioskOpen ? 'rotate-180' : ''}`} />
              </button>

              {kioskOpen && (
                <div className="absolute right-0 top-[calc(100%+8px)] w-52 bg-white border border-line rounded-xl shadow-lg overflow-hidden z-50">
                  <div className="px-4 py-3 border-b border-line bg-brand-tint flex items-center gap-2.5">
                    <StudentAvatar student={activeStudent} size="sm" />
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-ink truncate">{activeStudent.first_name} {activeStudent.last_name}</p>
                      <p className="text-xs text-ink-soft">{t('nav.loggedInAsStudent')}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => { logoutKiosk(); setKioskOpen(false); navigate('/leerling', { state: { fromLogout: true } }); }}
                    className="w-full flex items-center gap-2.5 px-4 py-3 text-sm font-semibold text-ink hover:bg-brand-tint transition-colors"
                  >
                    <LogOut className="w-4 h-4 text-ink-soft" />
                    {t('nav.logout')}
                  </button>
                </div>
              )}
            </div>
          ) : user ? (
            <div className="relative" ref={ref}>
              <button
                onClick={() => setOpen(v => !v)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-line hover:border-brand-soft transition-colors bg-white"
              >
                {activeStudent ? (
                  <StudentAvatar student={activeStudent} size="sm" />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-brand flex items-center justify-center text-white font-fredoka font-bold text-xs">
                    {accountInitials}
                  </div>
                )}
                <div className="hidden sm:flex flex-col items-start leading-none">
                  {activeStudent && (
                    <span className="font-bold text-sm text-ink max-w-[110px] truncate">
                      {activeStudent.first_name} {activeStudent.last_name}
                    </span>
                  )}
                  {activeSchool && (
                    <span className={`font-semibold text-ink-soft max-w-[110px] truncate ${activeStudent ? 'text-xs mt-0.5' : 'text-sm'}`}>
                      {activeSchool.name}
                    </span>
                  )}
                  {!activeStudent && !activeSchool && (
                    <span className="font-semibold text-sm text-ink max-w-[110px] truncate">
                      {user.user_metadata?.full_name ?? user.email}
                    </span>
                  )}
                </div>
                <ChevronDown className={`w-4 h-4 text-ink-soft transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
              </button>

              {open && (
                <div className="absolute right-0 top-[calc(100%+8px)] w-64 bg-white border border-line rounded-xl shadow-lg overflow-hidden z-50">
                  <div className="px-4 py-3 border-b border-line bg-brand-tint">
                    <p className="font-bold text-xs text-ink-soft uppercase tracking-wide mb-0.5">{t('nav.account')}</p>
                    <p className="font-bold text-sm text-ink truncate">{user.user_metadata?.full_name ?? '—'}</p>
                    <p className="text-xs text-ink-soft truncate">{user.email}</p>
                  </div>

                  <button
                    onClick={() => { setOpen(false); navigate('/edit-profile'); }}
                    className="w-full flex items-center gap-2.5 px-4 py-3 text-sm font-semibold text-ink hover:bg-brand-tint transition-colors border-b border-line"
                  >
                    <UserCog className="w-4 h-4 text-ink-soft" />
                    {t('nav.editProfile')}
                  </button>

                  {(activeSchool || activeStudent) && (
                    <div className="px-4 py-2.5 border-b border-line space-y-2">
                      {activeSchool && (
                        <button
                          onClick={() => { setOpen(false); navigate(`/edit-school/${activeSchool.id}`); }}
                          className="w-full flex items-center gap-2.5 rounded-xl hover:bg-brand-tint p-1.5 -m-1.5 transition-colors group text-left"
                        >
                          <div className="w-7 h-7 rounded-lg bg-brand-tint border border-brand-soft flex items-center justify-center flex-shrink-0">
                            <School className="w-3.5 h-3.5 text-brand" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-bold text-sm text-ink truncate">{activeSchool.name}</p>
                            <p className="text-xs text-ink-soft group-hover:text-brand transition-colors">
                              {t('nav.activeSchool')} <span className="opacity-0 group-hover:opacity-100 transition-opacity">· {t('nav.edit')}</span>
                            </p>
                          </div>
                          <Pencil className="w-3 h-3 text-ink-soft opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
                        </button>
                      )}
                      {activeStudent && (
                        <button
                          onClick={() => { setOpen(false); navigate(`/edit-student/${activeStudent.id}`); }}
                          className="w-full flex items-center gap-2.5 rounded-xl hover:bg-brand-tint p-1.5 -m-1.5 transition-colors group text-left"
                        >
                          <StudentAvatar student={activeStudent} size="sm" />
                          <div className="flex-1 min-w-0">
                            <p className="font-bold text-sm text-ink truncate">
                              {activeStudent.first_name} {activeStudent.last_name}
                            </p>
                            <p className="text-xs text-ink-soft group-hover:text-brand transition-colors">
                              {t('nav.activeStudent')} <span className="opacity-0 group-hover:opacity-100 transition-opacity">· {t('nav.edit')}</span>
                            </p>
                          </div>
                          <Pencil className="w-3 h-3 text-ink-soft opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
                        </button>
                      )}
                    </div>
                  )}

                  <button
                    onClick={() => { setActiveStudent(null); setOpen(false); }}
                    className="w-full flex items-center gap-2.5 px-4 py-3 text-sm font-semibold text-ink hover:bg-brand-tint transition-colors border-b border-line"
                  >
                    <Users className="w-4 h-4 text-ink-soft" />
                    {t('nav.switchStudent')}
                  </button>

                  <button
                    onClick={() => { setActiveSchool(null); setOpen(false); }}
                    className="w-full flex items-center gap-2.5 px-4 py-3 text-sm font-semibold text-ink hover:bg-brand-tint transition-colors border-b border-line"
                  >
                    <School className="w-4 h-4 text-ink-soft" />
                    {t('nav.switchSchool')}
                  </button>

                  <Link
                    to="/renew"
                    onClick={() => setOpen(false)}
                    className="w-full flex items-center gap-2.5 px-4 py-3 text-sm font-semibold text-ink hover:bg-brand-tint transition-colors border-b border-line"
                  >
                    <RefreshCw className="w-4 h-4 text-ink-soft" />
                    <span className="flex-1">{t('nav.license')}</span>
                    <LicenseBadge status={licStatus} />
                  </Link>

                  <button
                    onClick={() => { signOut(); setOpen(false); }}
                    className="w-full flex items-center gap-2.5 px-4 py-3 text-sm font-semibold text-ink hover:bg-brand-tint transition-colors"
                  >
                    <LogOut className="w-4 h-4 text-ink-soft" />
                    {t('nav.logout')}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="relative" ref={loginRef}>
              <button
                onClick={() => setLoginOpen(v => !v)}
                className="flex items-center gap-2 px-4 py-2 bg-brand hover:bg-brand-dark text-white font-fredoka font-semibold text-sm rounded-xl transition-colors"
              >
                <LogIn className="w-4 h-4" />
                {t('login.login')}
                <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${loginOpen ? 'rotate-180' : ''}`} />
              </button>

              {loginOpen && (
                <div className="absolute right-0 top-[calc(100%+8px)] w-52 bg-white border border-line rounded-xl shadow-lg overflow-hidden z-50">
                  <Link
                    to="/login"
                    onClick={() => setLoginOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-3 text-sm font-semibold text-ink hover:bg-brand-tint transition-colors border-b border-line"
                  >
                    <LogIn className="w-4 h-4 text-ink-soft" />
                    {t('nav.teacherLogin')}
                  </Link>
                  <Link
                    to="/leerling"
                    onClick={() => setLoginOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-3 text-sm font-semibold text-ink hover:bg-brand-tint transition-colors"
                  >
                    <ScanLine className="w-4 h-4 text-orange-500" />
                    {t('nav.studentLogin')}
                  </Link>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </nav>

    </>
  );
}
