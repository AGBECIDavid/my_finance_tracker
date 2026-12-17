import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import InstallHelp from '../components/InstallHelp.jsx';

const InstallContext = createContext(null);

function isStandalone() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    window.navigator.standalone === true
  );
}

/** Détecte la plateforme pour afficher les bonnes instructions. */
export function detectPlatform() {
  const ua = navigator.userAgent;
  const iOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (iOS) {
    const safari = !/CriOS|FxiOS|EdgiOS|OPiOS|GSA\//.test(ua);
    return safari ? 'ios-safari' : 'ios-other';
  }
  if (/Android/i.test(ua)) return 'android';
  return 'desktop';
}

export function InstallProvider({ children }) {
  const [prompt, setPrompt] = useState(() => window.__installPrompt ?? null);
  const [installed, setInstalled] = useState(isStandalone);
  const [helpOpen, setHelpOpen] = useState(false);

  useEffect(() => {
    const onReady = () => setPrompt(window.__installPrompt ?? null);
    const onInstalled = () => {
      window.__installPrompt = null;
      setPrompt(null);
      setInstalled(true);
      setHelpOpen(false);
    };
    const mq = window.matchMedia('(display-mode: standalone)');
    const onMode = () => setInstalled(isStandalone());
    window.addEventListener('installprompt:ready', onReady);
    window.addEventListener('appinstalled', onInstalled);
    mq.addEventListener?.('change', onMode);
    return () => {
      window.removeEventListener('installprompt:ready', onReady);
      window.removeEventListener('appinstalled', onInstalled);
      mq.removeEventListener?.('change', onMode);
    };
  }, []);

  /** Lance l'installation directe si le navigateur le permet, sinon affiche la marche à suivre. */
  const install = useCallback(async () => {
    if (prompt) {
      prompt.prompt();
      const { outcome } = await prompt.userChoice;
      window.__installPrompt = null;
      setPrompt(null);
      if (outcome === 'accepted') setInstalled(true);
      return;
    }
    setHelpOpen(true);
  }, [prompt]);

  return (
    <InstallContext.Provider value={{ installed, canPrompt: !!prompt, install }}>
      {children}
      <InstallHelp open={helpOpen} onClose={() => setHelpOpen(false)} />
    </InstallContext.Provider>
  );
}

export function useInstall() {
  return useContext(InstallContext);
}
