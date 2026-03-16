'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Zap, LogOut, User, ChevronDown } from 'lucide-react';

export default function Navbar({ user }) {
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      router.push('/login');
      router.refresh();
    } catch {
      setLoggingOut(false);
    }
  }

  const initials = user?.name
    ? user.name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
    : '??';

  return (
    <nav className="sticky top-0 z-40 border-b border-navy-700/60 bg-navy-950/80 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-sky-400 to-sky-600 flex items-center justify-center shadow-glow-sky">
              <Zap size={15} className="text-navy-950" fill="currentColor" />
            </div>
            <span className="text-lg font-bold text-white tracking-tight">TaskFlow</span>
            <span className="hidden sm:inline-block px-2 py-0.5 rounded-md text-xs font-medium bg-sky-500/10 text-sky-400 border border-sky-500/20 ml-1">
              Beta
            </span>
          </div>

          {/* User menu */}
          <div className="relative">
            <button
              onClick={() => setMenuOpen((v) => !v)}
              className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl hover:bg-navy-700/50 transition-all duration-200 group"
              aria-label="User menu"
            >
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-sky-500 to-emerald-500 flex items-center justify-center text-xs font-bold text-white">
                {initials}
              </div>
              <div className="hidden sm:block text-left">
                <p className="text-sm font-medium text-slate-200 leading-none">{user?.name || 'User'}</p>
                <p className="text-xs text-slate-500 mt-0.5 leading-none">{user?.email || ''}</p>
              </div>
              <ChevronDown size={14} className={`text-slate-500 transition-transform duration-200 ${menuOpen ? 'rotate-180' : ''}`} />
            </button>

            {menuOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
                <div className="absolute right-0 mt-2 w-52 card shadow-card-hover border border-navy-600/50 z-20 overflow-hidden animate-scale-in">
                  <div className="px-4 py-3 border-b border-navy-700/50">
                    <p className="text-sm font-semibold text-white truncate">{user?.name}</p>
                    <p className="text-xs text-slate-500 truncate mt-0.5">{user?.email}</p>
                  </div>
                  <div className="p-1">
                    <button
                      onClick={handleLogout}
                      disabled={loggingOut}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-slate-300 hover:bg-rose-500/10 hover:text-rose-400 transition-colors disabled:opacity-50"
                    >
                      {loggingOut ? (
                        <div className="spinner text-rose-400" />
                      ) : (
                        <LogOut size={15} />
                      )}
                      {loggingOut ? 'Signing out…' : 'Sign out'}
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
