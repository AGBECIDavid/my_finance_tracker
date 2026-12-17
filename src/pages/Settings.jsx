import { useState } from 'react';
import { LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { api } from '../lib/api.js';
import { formatMoney } from '../lib/format.js';
import { COUNTRIES, CURRENCIES, currencyForCountry } from '../../shared/currencies.js';
import FormError from '../components/FormError.jsx';

export default function Settings() {
  const { user, setUser, logout } = useAuth();
  const toast = useToast();

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="page-title">Paramètres</h1>
        <p className="text-slate-500 mt-1 text-sm">{user.email}</p>
      </div>
      <ProfileForm user={user} onSaved={(u) => { setUser(u); toast('Paramètres enregistrés'); }} />
      <PasswordForm onSaved={() => toast('Mot de passe modifié. Les autres appareils sont déconnectés.')} />
      <button onClick={logout} className="btn-secondary w-full lg:hidden">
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

  const currencyChanged = form.currency !== user.currency;

  return (
    <form onSubmit={submit} className="card p-5 space-y-4">
      <h2 className="font-semibold">Profil et devise</h2>
      <div>
        <label htmlFor="set-name" className="label">Nom</label>
        <input id="set-name" className="input" value={form.name} maxLength={80}
          onChange={(e) => setForm({ ...form, name: e.target.value })} />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="set-country" className="label">Pays</label>
          <select id="set-country" className="input" value={form.country} onChange={changeCountry}>
            {[...COUNTRIES].sort((a, b) => a.name.localeCompare(b.name, 'fr')).map((c) => (
              <option key={c.code} value={c.code}>{c.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="set-currency" className="label">Devise</label>
          <select id="set-currency" className="input" value={form.currency}
            onChange={(e) => setForm({ ...form, currency: e.target.value })}>
            {Object.entries(CURRENCIES).map(([code, name]) => (
              <option key={code} value={code}>{code} — {name}</option>
            ))}
          </select>
        </div>
      </div>
      <p className="text-sm text-slate-500">
        Aperçu : <strong>{formatMoney(1234567.5, form)}</strong>
      </p>
      {currencyChanged && (
        <p className="text-sm bg-amber-50 border border-amber-200 text-amber-900 rounded-lg p-3">
          Changer de devise modifie seulement l’affichage : les montants déjà saisis ne sont pas convertis.
        </p>
      )}
      <FormError>{error}</FormError>
      <button type="submit" disabled={saving} className="btn-primary">
        {saving ? 'Enregistrement…' : 'Enregistrer'}
      </button>
    </form>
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
    <form onSubmit={submit} className="card p-5 space-y-4">
      <h2 className="font-semibold">Mot de passe</h2>
      <div>
        <label htmlFor="pw-current" className="label">Mot de passe actuel</label>
        <input id="pw-current" type="password" autoComplete="current-password" className="input"
          value={form.currentPassword} onChange={set('currentPassword')} />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="pw-new" className="label">Nouveau</label>
          <input id="pw-new" type="password" autoComplete="new-password" className="input"
            value={form.newPassword} onChange={set('newPassword')} />
        </div>
        <div>
          <label htmlFor="pw-confirm" className="label">Confirmation</label>
          <input id="pw-confirm" type="password" autoComplete="new-password" className="input"
            value={form.confirm} onChange={set('confirm')} />
        </div>
      </div>
      <FormError>{error}</FormError>
      <button type="submit" disabled={saving} className="btn-secondary">
        {saving ? '…' : 'Changer le mot de passe'}
      </button>
    </form>
  );
}
