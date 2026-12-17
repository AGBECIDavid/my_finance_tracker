import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Mail, Lock, User, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';
import { flag } from '../lib/format.js';
import { COUNTRIES, CURRENCIES, DEFAULT_COUNTRY } from '../../shared/currencies.js';
import AuthLayout from './AuthLayout.jsx';
import FormError from '../components/FormError.jsx';
import { IconInput, PasswordInput, PasswordStrength } from '../components/Field.jsx';

const SORTED = [...COUNTRIES].sort((a, b) => a.name.localeCompare(b.name, 'fr'));

export default function Register() {
  const { register } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', country: DEFAULT_COUNTRY, password: '', confirm: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(null);

  useEffect(() => {
    api.auth.status().then(setStatus).catch(() => setStatus({ registrationOpen: true }));
  }, []);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password.length < 8) return setError('Le mot de passe doit contenir au moins 8 caractères');
    if (form.password !== form.confirm) return setError('Les deux mots de passe ne correspondent pas');
    setLoading(true);
    try {
      await register(form.name, form.email, form.password, form.country);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (status && !status.registrationOpen) {
    return (
      <AuthLayout title="Inscriptions fermées" subtitle="Instance personnelle">
        <p className="text-muted">Le compte propriétaire existe déjà.</p>
        <Link to="/login" className="btn-primary w-full mt-6">Se connecter</Link>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Créer un compte"
      subtitle="Configure ton suivi de finances"
      footer={<p className="text-center text-xs text-muted mt-4">Les catégories par défaut sont créées à l’inscription</p>}
    >
      <div className="flex items-start gap-3 rounded-lg border border-primary-500/30 bg-primary-500/10 p-3 mb-5 text-sm">
        <Sparkles size={18} className="text-primary-600 dark:text-primary-400 mt-0.5 flex-shrink-0" />
        <div>
          <p className="font-medium">Premier compte utilisateur</p>
          <p className="text-muted text-xs">Administrateur unique · les inscriptions se ferment ensuite</p>
        </div>
      </div>
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormError>{error}</FormError>
        <div>
          <label htmlFor="name" className="label">Nom complet</label>
          <IconInput icon={User} id="name" autoComplete="name" value={form.name} onChange={set('name')} required />
        </div>
        <div>
          <label htmlFor="email" className="label">Adresse email</label>
          <IconInput icon={Mail} id="email" type="email" autoComplete="email" value={form.email} onChange={set('email')}
            placeholder="ton@email.com" required />
        </div>
        <div>
          <label htmlFor="country" className="label">Pays & devise par défaut</label>
          <select id="country" className="input" value={form.country} onChange={set('country')}>
            {SORTED.map((c) => (
              <option key={c.code} value={c.code}>
                {flag(c.code)} {c.name} ({c.currency} – {CURRENCIES[c.currency]})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="password" className="label">Mot de passe</label>
          <PasswordInput icon={Lock} id="password" autoComplete="new-password" value={form.password} onChange={set('password')}
            placeholder="8 caractères minimum" required />
          <PasswordStrength password={form.password} />
        </div>
        <div>
          <label htmlFor="confirm" className="label">Confirmer le mot de passe</label>
          <PasswordInput icon={Lock} id="confirm" autoComplete="new-password" value={form.confirm} onChange={set('confirm')} required />
        </div>
        <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
          {loading ? 'Création…' : 'Créer mon compte'}
        </button>
      </form>
      <p className="text-center text-sm text-muted mt-6">
        Déjà inscrit ?{' '}
        <Link to="/login" className="text-primary-600 dark:text-primary-400 font-medium hover:underline">Se connecter</Link>
      </p>
    </AuthLayout>
  );
}
