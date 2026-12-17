import { Download } from 'lucide-react';
import { useInstall } from '../context/InstallContext.jsx';

/** Bouton « Installer l’application » : masqué si l’appli est déjà installée. */
export default function InstallButton({ className = 'btn-primary', label = 'Installer l’application', iconSize = 16 }) {
  const { installed, install } = useInstall();
  if (installed) return null;
  return (
    <button onClick={install} className={className}>
      <Download size={iconSize} /> {label}
    </button>
  );
}
