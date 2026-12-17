import { NavLink, Outlet, useNavigate } from 'react-router';
import { LayoutDashboard, ArrowLeftRight, Tags, Settings, LogOut, Plus, WifiOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';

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

function Logo() {
  return (
    <div className="flex items-center gap-3">
      <img src="/icons/icon.svg" alt="" className="w-9 h-9" />
      <div className="leading-tight">
        <p className="font-bold">My Finance Tracker</p>
      </div>
    </div>
  );
}

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const online = useOnline();

  return (
    <div className="min-h-screen">
      {/* Barre latérale (ordinateur) */}
      <aside className="hidden lg:flex fixed inset-y-0 left-0 w-64 flex-col bg-white border-r border-slate-200">
        <div className="px-6 py-5 border-b border-slate-200">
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
                  isActive ? 'bg-primary-50 text-primary-700' : 'text-slate-600 hover:bg-slate-100'
                }`
              }
            >
              <Icon size={18} /> {label}
            </NavLink>
          ))}
        </nav>
        <div className="p-4 border-t border-slate-200">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 bg-primary-100 text-primary-700 rounded-full flex items-center justify-center font-semibold">
              {user?.name?.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{user?.name}</p>
              <p className="text-xs text-slate-500 truncate">{user?.email}</p>
            </div>
          </div>
          <button onClick={logout} className="btn-secondary w-full text-sm">
            <LogOut size={16} /> Se déconnecter
          </button>
        </div>
      </aside>

      {/* En-tête (mobile) */}
      <header className="lg:hidden sticky top-0 z-20 bg-white/90 backdrop-blur border-b border-slate-200 px-4 py-3 pt-safe">
        <Logo />
      </header>

      <div className="lg:pl-64">
        {!online && (
          <div className="bg-amber-100 text-amber-900 text-sm px-4 py-2 flex items-center gap-2 justify-center">
            <WifiOff size={16} /> Hors ligne : les données ne peuvent pas être chargées ni enregistrées.
          </div>
        )}
        <main className="p-4 md:p-8 max-w-6xl mx-auto pb-28 lg:pb-8">
          <Outlet />
        </main>
      </div>

      {/* Barre d'onglets (mobile) + bouton d'ajout rapide */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 pb-safe"
        aria-label="Navigation principale"
      >
        <div className="grid grid-cols-5 items-end">
          {NAV.slice(0, 2).map((item) => (
            <TabLink key={item.to} {...item} />
          ))}
          <div className="flex justify-center">
            <button
              onClick={() => navigate('/transactions?new=1')}
              className="-mt-6 w-14 h-14 rounded-full bg-primary-600 text-white shadow-lg flex items-center justify-center active:scale-95 transition"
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
        `flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${
          isActive ? 'text-primary-600' : 'text-slate-500'
        }`
      }
    >
      <Icon size={22} />
      {short}
    </NavLink>
  );
}
