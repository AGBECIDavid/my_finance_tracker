import { useCallback, useEffect, useState } from 'react';
import { LogOut, Sun, Moon, Monitor, DatabaseBackup, ShieldCheck, Info, UserRound, Palette, Smartphone, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { api } from '../lib/api.js';
import { formatMoney, formatDateTime, flag } from '../lib/format.js';
import { COUNTRIES, CURRENCIES, currencyForCountry } from '../../shared/currencies.js';
import { PageHeader } from '../components/Layout.jsx';
import FormError from '../components/FormError.jsx';
import { PasswordInput, PasswordStrength } from '../components/Field.jsx';
import InstallButton from '../components/InstallButton.jsx';
import { useInstall } from '../context/InstallContext.jsx';

const SORTED = [...COUNTRIES].sort((a, b) => a.name.localeCompare(b.name, 'fr'));

function Section({ icon: Icon, title, description, children }) {
  return (
    <section className="card p-5 sm:p-6 space-y-4">
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-lg bg-primary-500/15 text-primary-600 dark:text-primary-400 flex items-center justify-center flex-shrink-0">
          <Icon size={18} />
        </div>
        <div>
          <h2 className="font-semibold">{title}</h2>
          {description && <p className="text-sm text-muted">{description}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

export default function Settings() {
  const { user, setUser, logout } = useAuth();
  const toast = useToast();

  return (
    <div>
      <PageHeader title="Paramètres" subtitle="Gère tes informations personnelles, pays, devise, apparence et sécurité" />
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 items-start">
        <div className="space-y-4">
          <ProfileForm user={user} onSaved={(u) => { setUser(u); toast('Paramètres enregistrés'); }} />
          <Appearance />
          <InstallSection />
        </div>
        <div className="space-y-4">
          <PasswordForm onSaved={() => toast('Mot de passe modifié. Les autres appareils sont déconnectés.')} />
          <Backups />
          <SystemInfo />
        </div>
      </div>
      <button onClick={logout} className="btn-secondary w-full mt-4 lg:hidden">
        <LogOut size={16} /> Se déconnecter
      </button>
    </div>
  );
}

function ProfileForm({ user, onSaved }) {
  const [form, setForm] = useState({ name: user.name, country: user.country, currency: user.currency });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // Choisir un pays sélectionne automatiquement sa devise (modifiable ensuite).
  const changeCountry = (e) => {
    const country = e.target.value;
    setForm((f) => ({ ...f, country, currency: currencyForCountry(country) }));
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const { user: updated } = await api.settings.update(form);
      onSaved(updated);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Section icon={UserRound} title="Profil et devise" description="Ton nom, ton pays et la devise d’affichage">
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="set-name" className="label">Nom complet</label>
            <input id="set-name" className="input" value={form.name} maxLength={80}
              onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div>
            <label htmlFor="set-email" className="label">Adresse email <span className="text-muted font-normal">(lecture seule)</span></label>
            <input id="set-email" className="input" value={user.email} disabled />
          </div>
          <div>
            <label htmlFor="set-country" className="label">Pays</label>
            <select id="set-country" className="input" value={form.country} onChange={changeCountry}>
              {SORTED.map((c) => (
                <option key={c.code} value={c.code}>{flag(c.code)} {c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="set-currency" className="label">Devise par défaut</label>
            <select id="set-currency" className="input" value={form.currency}
              onChange={(e) => setForm({ ...form, currency: e.target.value })}>
              {Object.entries(CURRENCIES).map(([code, name]) => (
                <option key={code} value={code}>{code} – {name}</option>
              ))}
            </select>
          </div>
        </div>
        <p className="text-sm bg-subtle rounded-lg px-3 py-2">
          Aperçu du format : <strong>{formatMoney(1234567.5, form)}</strong>
        </p>
        {form.currency !== user.currency && (
          <p className="text-sm bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 rounded-lg p-3">
            Changer de devise modifie seulement l’affichage : les montants déjà saisis ne sont pas convertis.
          </p>
        )}
        <FormError>{error}</FormError>
        <button type="submit" disabled={saving} className="btn-primary">
          {saving ? 'Enregistrement…' : 'Enregistrer les modifications'}
        </button>
      </form>
    </Section>
  );
}

function Appearance() {
  const { theme, setTheme } = useTheme();
  const options = [
    { value: 'light', label: 'Clair', icon: Sun },
    { value: 'dark', label: 'Sombre', icon: Moon },
    { value: 'system', label: 'Système', icon: Monitor },
  ];
  return (
    <Section icon={Palette} title="Apparence" description="Thème de l’application sur cet appareil">
      <div role="radiogroup" aria-label="Thème" className="grid grid-cols-3 gap-2">
        {options.map(({ value, label, icon: Icon }) => (
          <button
            key={value}
            role="radio"
            aria-checked={theme === value}
            onClick={() => setTheme(value)}
            className={`flex flex-col items-center gap-1.5 py-3 rounded-lg border-2 text-sm font-medium transition-colors ${
              theme === value ? 'border-primary-500 bg-primary-500/10 text-primary-600 dark:text-primary-400' : 'border-line hover:bg-subtle'
            }`}
          >
            <Icon size={20} /> {label}
          </button>
        ))}
      </div>
    </Section>
  );
}

function PasswordForm({ onSaved }) {
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.newPassword.length < 8) return setError('8 caractères minimum');
    if (form.newPassword !== form.confirm) return setError('Les deux mots de passe ne correspondent pas');
    setSaving(true);
    try {
      await api.settings.changePassword({ currentPassword: form.currentPassword, newPassword: form.newPassword });
      setForm({ currentPassword: '', newPassword: '', confirm: '' });
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Section icon={ShieldCheck} title="Sécurité et mot de passe">
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label htmlFor="pw-current" className="label">Mot de passe actuel</label>
          <PasswordInput id="pw-current" autoComplete="current-password" value={form.currentPassword} onChange={set('currentPassword')} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="pw-new" className="label">Nouveau mot de passe</label>
            <PasswordInput id="pw-new" autoComplete="new-password" value={form.newPassword} onChange={set('newPassword')} />
            <PasswordStrength password={form.newPassword} />
          </div>
          <div>
            <label htmlFor="pw-confirm" className="label">Confirmer</label>
            <PasswordInput id="pw-confirm" autoComplete="new-password" value={form.confirm} onChange={set('confirm')} />
          </div>
        </div>
        <p className="text-xs text-muted">Changer de mot de passe déconnecte tes autres appareils.</p>
        <FormError>{error}</FormError>
        <button type="submit" disabled={saving} className="btn-secondary">
          {saving ? '…' : 'Mettre à jour le mot de passe'}
        </button>
      </form>
    </Section>
  );
}

function Backups() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [running, setRunning] = useState(false);

  const load = useCallback(() => {
    api.backups.list().then(setData).catch((e) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  const runNow = async () => {
    setRunning(true);
    try {
      await api.backups.run();
      toast('Sauvegarde effectuée');
      load();
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      setRunning(false);
    }
  };

  const last = data?.backups[0];
  return (
    <Section icon={DatabaseBackup} title="Sauvegardes automatiques"
      description="Copie complète de tes données dans une base séparée, sans rien faire de ton côté">
      {error && <FormError>{error}</FormError>}
      {data && (
        <>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div className="bg-subtle rounded-lg p-3">
              <dt className="text-muted text-xs">Dernière sauvegarde</dt>
              <dd className="font-medium mt-0.5">{last ? formatDateTime(last.createdAt) : 'Aucune pour l’instant'}</dd>
            </div>
            <div className="bg-subtle rounded-lg p-3">
              <dt className="text-muted text-xs">Fréquence</dt>
              <dd className="font-medium mt-0.5">{data.schedule}</dd>
            </div>
          </dl>
          {data.backups.length > 0 && (
            <ul className="divide-y divide-line text-sm border border-line rounded-lg">
              {data.backups.slice(0, 5).map((b) => (
                <li key={b.id} className="flex items-center justify-between gap-3 px-3 py-2">
                  <span>{formatDateTime(b.createdAt)}</span>
                  <span className="text-muted text-xs text-right">
                    {b.reason === 'manual' ? 'Manuelle' : 'Auto'} · {b.counts.transactions} transaction(s)
                  </span>
                </li>
              ))}
            </ul>
          )}
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <p className="text-xs text-muted">Les {data.retention} dernières sauvegardes sont conservées.</p>
            <button onClick={runNow} disabled={running} className="btn-secondary">
              {running ? 'Sauvegarde…' : 'Sauvegarder maintenant'}
            </button>
          </div>
        </>
      )}
    </Section>
  );
}

function SystemInfo() {
  const items = ['Hébergement : Cloudflare Workers', 'Base de données : Cloudflare D1', 'Mode : mono-utilisateur (inscriptions fermées)', 'Application installable (PWA)'];
  return (
    <Section icon={Info} title="Informations système">
      <div className="flex flex-wrap gap-2">
        {items.map((i) => (
          <span key={i} className="badge bg-subtle text-muted">{i}</span>
        ))}
      </div>
    </Section>
  );
}

function InstallSection() {
  const { installed } = useInstall();
  return (
    <Section icon={Smartphone} title="Application mobile" description="Installe My Finance Tracker sur ton téléphone ou ton ordinateur">
      {installed ? (
        <p className="flex items-center gap-2 text-sm text-pos">
          <CheckCircle2 size={18} /> L’application est installée sur cet appareil.
        </p>
      ) : (
        <>
          <p className="text-sm text-muted">
            Icône sur l’écran d’accueil, ouverture en plein écran, sans barre d’adresse. Aucun store nécessaire.
          </p>
          <InstallButton className="btn-primary w-full sm:w-auto" />
        </>
      )}
    </Section>
  );
}
