import { NavLink, Outlet, useNavigate } from 'react-router';
import { LayoutDashboard, ArrowLeftRight, Tags, Settings, LogOut, Plus, WifiOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { COUNTRIES } from '../../shared/currencies.js';
import { flag } from '../lib/format.js';
import ThemeToggle from './ThemeToggle.jsx';
import InstallButton from './InstallButton.jsx';

const NAV = [
  { to: '/', label: 'Tableau de bord', short: 'Accueil', icon: LayoutDashboard, end: true },
  { to: '/transactions', label: 'Transactions', short: 'Transactions', icon: ArrowLeftRight },
  { to: '/categories', label: 'Catégories', short: 'Catégories', icon: Tags },
  { to: '/settings', label: 'Paramètres', short: 'Réglages', icon: Settings },
];

function useOnline() {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);
  return online;
}

export function Logo({ className = '' }) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <img src="/icons/icon.svg" alt="" className="w-8 h-8" />
      <span className="font-bold tracking-tight">My Finance Tracker</span>
    </div>
  );
}

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const online = useOnline();
  const country = COUNTRIES.find((c) => c.code === user?.country);

  return (
    <div className="min-h-screen">
      {/* Barre latérale (ordinateur / tablette paysage) */}
      <aside className="hidden lg:flex fixed inset-y-0 left-0 w-64 flex-col bg-sidebar text-sidebar-ink border-r border-sidebar-line z-30">
        <div className="h-16 px-5 flex items-center justify-between border-b border-sidebar-line">
          <Logo />
        </div>
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Navigation principale">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive ? 'bg-primary-600 text-white shadow-sm' : 'text-sidebar-muted hover:bg-white/5 hover:text-sidebar-ink'
                }`
              }
            >
              <Icon size={18} /> {label}
            </NavLink>
          ))}
        </nav>
        <div className="p-4 border-t border-sidebar-line space-y-3">
          <InstallButton className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-medium bg-primary-600 text-white hover:bg-primary-700 transition-colors" />
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-primary-600 text-white rounded-full flex items-center justify-center font-semibold flex-shrink-0">
              {user?.name?.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{user?.name}</p>
              <p className="text-xs text-sidebar-muted truncate">{user?.email}</p>
            </div>
          </div>
          <div className="flex items-center justify-between text-xs text-sidebar-muted">
            <span>
              {flag(user?.country)} {country?.name ?? user?.country} ({user?.currency})
            </span>
            <ThemeToggle className="p-1.5 rounded-md hover:bg-white/10 hover:text-sidebar-ink transition-colors" />
          </div>
          <button
            onClick={logout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-sidebar-muted bg-white/5 hover:bg-white/10 hover:text-sidebar-ink transition-colors"
          >
            <LogOut size={16} /> Se déconnecter
          </button>
        </div>
      </aside>

      {/* En-tête (mobile / tablette) */}
      <header className="lg:hidden sticky top-0 z-20 bg-sidebar text-sidebar-ink px-4 pb-3 pt-safe flex items-center justify-between">
        <Logo />
        <div className="flex items-center gap-1">
          <InstallButton
            label="Installer"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-primary-600 text-white active:scale-95 transition"
            iconSize={14}
          />
          <ThemeToggle className="p-2 rounded-lg text-sidebar-muted hover:bg-white/10" />
        </div>
      </header>

      <div className="lg:pl-64">
        {!online && (
          <div className="bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200 text-sm px-4 py-2 flex items-center gap-2 justify-center">
            <WifiOff size={16} /> Hors ligne : les données ne peuvent pas être chargées ni enregistrées.
          </div>
        )}
        <main className="px-4 py-5 sm:px-6 lg:px-8 lg:py-8 pb-28 lg:pb-8">
          <Outlet />
        </main>
      </div>

      {/* Barre d'onglets (mobile / tablette) + ajout rapide */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-surface border-t border-line pb-safe" aria-label="Navigation principale">
        <div className="grid grid-cols-5 items-end max-w-xl mx-auto">
          {NAV.slice(0, 2).map((item) => (
            <TabLink key={item.to} {...item} />
          ))}
          <div className="flex justify-center">
            <button
              onClick={() => navigate('/transactions?new=1')}
              className="-mt-6 w-14 h-14 rounded-full bg-primary-600 text-white shadow-lg shadow-primary-600/30 flex items-center justify-center active:scale-95 transition"
              aria-label="Nouvelle transaction"
            >
              <Plus size={28} />
            </button>
          </div>
          {NAV.slice(2).map((item) => (
            <TabLink key={item.to} {...item} />
          ))}
        </div>
      </nav>
    </div>
  );
}

function TabLink({ to, short, icon: Icon, end }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        `flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${isActive ? 'text-primary-600 dark:text-primary-400' : 'text-muted'}`
      }
    >
      <Icon size={22} />
      {short}
    </NavLink>
  );
}

/** En-tête de page : titre, sous-titre, actions à droite. */
export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="flex items-start sm:items-center justify-between flex-wrap gap-3 mb-6">
      <div className="min-w-0">
        <h1 className="page-title">{title}</h1>
        {subtitle && <p className="text-muted mt-1 text-sm">{subtitle}</p>}
      </div>
      {children && <div className="flex items-center gap-2 flex-wrap">{children}</div>}
    </div>
  );
}
