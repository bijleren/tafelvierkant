import { useState, useRef, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LogIn, LogOut, ChevronDown, Users, School, BarChart2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useStudent } from '../../contexts/StudentContext';
import { StudentAvatar } from '../../pages/StudentPicker';

export default function TopNav() {
  const { user, signOut } = useAuth();
  const { activeStudent, setActiveStudent, activeSchool, setActiveSchool } = useStudent();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const location = useLocation();

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const accountInitials = user?.user_metadata?.full_name
    ? (user.user_metadata.full_name as string).split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase()
    : user?.email?.[0]?.toUpperCase() ?? '?';

  const isHistory = location.pathname === '/history';

  return (
    <nav className="bg-white border-b border-line sticky top-0 z-40 shadow-sm">
      <div className="w-full px-4 py-2.5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <a href="https://bijleren.eu" target="_blank" rel="noopener" className="flex items-center gap-2">
            <img src="/bijleren.png" alt="bijleren.eu" className="h-8 w-auto" />
            <span className="font-fredoka font-bold text-xl text-ink hidden sm:block">tafelvierkant</span>
          </a>

          {activeStudent && (
            <Link
              to={isHistory ? '/' : '/history'}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-sm font-semibold transition-colors ${
                isHistory
                  ? 'bg-brand-tint border-brand-soft text-brand'
                  : 'border-line hover:border-brand-soft text-ink-soft hover:text-brand'
              }`}
            >
              <BarChart2 className="w-4 h-4" />
              <span className="hidden sm:inline">{isHistory ? 'Oefenen' : 'Geschiedenis'}</span>
            </Link>
          )}
        </div>

        {user ? (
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
                {/* Account */}
                <div className="px-4 py-3 border-b border-line bg-brand-tint">
                  <p className="font-bold text-xs text-ink-soft uppercase tracking-wide mb-0.5">Account</p>
                  <p className="font-bold text-sm text-ink truncate">{user.user_metadata?.full_name ?? '—'}</p>
                  <p className="text-xs text-ink-soft truncate">{user.email}</p>
                </div>

                {/* Active context */}
                {(activeSchool || activeStudent) && (
                  <div className="px-4 py-2.5 border-b border-line space-y-2">
                    {activeSchool && (
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-lg bg-brand-tint border border-brand-soft flex items-center justify-center flex-shrink-0">
                          <School className="w-3.5 h-3.5 text-brand" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-sm text-ink truncate">{activeSchool.name}</p>
                          <p className="text-xs text-ink-soft">Actieve school</p>
                        </div>
                      </div>
                    )}
                    {activeStudent && (
                      <div className="flex items-center gap-2.5">
                        <StudentAvatar student={activeStudent} size="sm" />
                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-sm text-ink truncate">
                            {activeStudent.first_name} {activeStudent.last_name}
                          </p>
                          <p className="text-xs text-ink-soft">Actieve leerling</p>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Switch student */}
                <button
                  onClick={() => { setActiveStudent(null); setOpen(false); }}
                  className="w-full flex items-center gap-2.5 px-4 py-3 text-sm font-semibold text-ink hover:bg-brand-tint transition-colors border-b border-line"
                >
                  <Users className="w-4 h-4 text-ink-soft" />
                  Wissel leerling
                </button>

                {/* Switch school */}
                <button
                  onClick={() => { setActiveSchool(null); setOpen(false); }}
                  className="w-full flex items-center gap-2.5 px-4 py-3 text-sm font-semibold text-ink hover:bg-brand-tint transition-colors border-b border-line"
                >
                  <School className="w-4 h-4 text-ink-soft" />
                  Wissel school
                </button>

                <button
                  onClick={() => { signOut(); setOpen(false); }}
                  className="w-full flex items-center gap-2.5 px-4 py-3 text-sm font-semibold text-ink hover:bg-brand-tint transition-colors"
                >
                  <LogOut className="w-4 h-4 text-ink-soft" />
                  Uitloggen
                </button>
              </div>
            )}
          </div>
        ) : (
          <Link
            to="/login"
            className="flex items-center gap-2 px-4 py-2 bg-brand hover:bg-brand-dark text-white font-fredoka font-semibold text-sm rounded-xl transition-colors"
          >
            <LogIn className="w-4 h-4" />
            Inloggen
          </Link>
        )}
      </div>
    </nav>
  );
}
