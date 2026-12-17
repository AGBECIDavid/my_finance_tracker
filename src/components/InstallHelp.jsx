import { Share, SquarePlus, EllipsisVertical, MonitorDown, Compass } from 'lucide-react';
import Modal from './Modal.jsx';
import { detectPlatform } from '../context/InstallContext.jsx';

function Step({ n, children }) {
  return (
    <li className="flex gap-3 items-start">
      <span className="w-7 h-7 rounded-full bg-primary-600 text-white text-sm font-semibold flex items-center justify-center flex-shrink-0">
        {n}
      </span>
      <span className="pt-0.5">{children}</span>
    </li>
  );
}

const Key = ({ children }) => (
  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-subtle border border-line font-medium text-ink whitespace-nowrap">
    {children}
  </span>
);

export default function InstallHelp({ open, onClose }) {
  const platform = open ? detectPlatform() : null;

  return (
    <Modal open={open} onClose={onClose} title="Installer l’application">
      <div className="space-y-5 text-sm">
        <p className="text-muted">
          Une fois installée, « Finances » apparaît sur ton écran d’accueil et s’ouvre en plein écran, comme une
          application normale.
        </p>

        {platform === 'ios-safari' && (
          <ol className="space-y-3">
            <Step n={1}>
              Touche le bouton <Key><Share size={14} /> Partager</Key> en bas de Safari (ou en haut sur iPad).
            </Step>
            <Step n={2}>
              Fais défiler puis choisis <Key><SquarePlus size={14} /> Sur l’écran d’accueil</Key>.
            </Step>
            <Step n={3}>
              Touche <Key>Ajouter</Key> en haut à droite.
            </Step>
          </ol>
        )}

        {platform === 'ios-other' && (
          <ol className="space-y-3">
            <Step n={1}>
              Sur iPhone, l’installation se fait depuis <Key><Compass size={14} /> Safari</Key> : copie le lien
              et ouvre-le dans Safari.
            </Step>
            <Step n={2}>
              Touche <Key><Share size={14} /> Partager</Key>, puis <Key><SquarePlus size={14} /> Sur l’écran d’accueil</Key>.
            </Step>
            <Step n={3}>
              Touche <Key>Ajouter</Key>.
            </Step>
          </ol>
        )}

        {platform === 'android' && (
          <ol className="space-y-3">
            <Step n={1}>
              Ouvre le menu <Key><EllipsisVertical size={14} /></Key> en haut à droite de Chrome.
            </Step>
            <Step n={2}>
              Choisis <Key>Installer l’application</Key> (ou <Key>Ajouter à l’écran d’accueil</Key>).
            </Step>
            <Step n={3}>Confirme avec <Key>Installer</Key>.</Step>
          </ol>
        )}

        {platform === 'desktop' && (
          <ol className="space-y-3">
            <Step n={1}>
              Dans Chrome ou Edge, clique sur l’icône <Key><MonitorDown size={14} /> Installer</Key> à droite de la
              barre d’adresse.
            </Step>
            <Step n={2}>
              Sinon : menu <Key><EllipsisVertical size={14} /></Key> → <Key>Caster, enregistrer et partager</Key> →{' '}
              <Key>Installer la page en tant qu’application</Key>.
            </Step>
          </ol>
        )}

        <button onClick={onClose} className="btn-primary w-full">
          J’ai compris
        </button>
      </div>
    </Modal>
  );
}
