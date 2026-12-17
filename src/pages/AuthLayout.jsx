import ThemeToggle from '../components/ThemeToggle.jsx';
import InstallButton from '../components/InstallButton.jsx';

// Écrans de connexion / inscription : plein écran, carte centrée, adaptée mobile.
export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="min-h-screen flex flex-col bg-bg">
      <div className="flex justify-end items-center gap-2 p-3 pt-safe">
        <InstallButton label="Installer l’appli" className="btn-secondary !py-1.5 !px-3 text-xs" iconSize={14} />
        <ThemeToggle />
      </div>
      <main className="flex-1 flex items-center justify-center px-4 pb-8">
        <div className="w-full max-w-md">
          <div className="text-center mb-6">
            <img src="/icons/icon.svg" alt="" className="w-14 h-14 mx-auto mb-4" />
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">My Finance Tracker</h1>
            <p className="text-muted mt-1">Suis tes finances en toute simplicité</p>
          </div>
          <div className="card p-6 sm:p-8">
            <h2 className="text-xl font-bold">{title}</h2>
            {subtitle && <p className="text-sm text-muted mt-1 mb-6">{subtitle}</p>}
            {children}
          </div>
          {footer}
        </div>
      </main>
      <p className="text-center text-xs text-muted pb-6 pb-safe">
        Application installable sur mobile (PWA) · Hébergée sur Cloudflare
      </p>
    </div>
  );
}
