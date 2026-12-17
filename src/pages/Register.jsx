import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';
import AuthLayout from './AuthLayout.jsx';
import FormError from '../components/FormError.jsx';

export default function Register() {
  const { register } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(null);

  useEffect(() => {
    api.auth.status().then((s) => setOpen(s.registrationOpen)).catch(() => setOpen(true));
  }, []);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password.length < 8) return setError('Le mot de passe doit contenir au moins 8 caractères');
    setLoading(true);
    try {
      await register(form.name, form.email, form.password);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (open === false) {
    return (
      <AuthLayout subtitle="Instance personnelle" title="Inscriptions fermées">
        <p className="text-slate-600">Le compte propriétaire existe déjà.</p>
        <Link to="/login" className="btn-primary w-full mt-6">Se connecter</Link>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout subtitle="Crée ton compte (devise par défaut : franc CFA)" title="Création du compte">
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormError>{error}</FormError>
        <div>
          <label htmlFor="name" className="label">Nom</label>
          <input id="name" autoComplete="name" className="input" value={form.name} onChange={set('name')} required />
        </div>
        <div>
          <label htmlFor="email" className="label">Email</label>
          <input id="email" type="email" autoComplete="email" className="input" value={form.email} onChange={set('email')} required />
        </div>
        <div>
          <label htmlFor="password" className="label">Mot de passe</label>
          <input id="password" type="password" autoComplete="new-password" className="input" value={form.password}
            onChange={set('password')} placeholder="8 caractères minimum" required />
        </div>
        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading ? 'Création…' : 'Créer mon compte'}
        </button>
      </form>
      <p className="text-center text-sm text-slate-600 mt-6">
        Déjà un compte ?{' '}
        <Link to="/login" className="text-primary-600 font-medium hover:underline">Se connecter</Link>
      </p>
    </AuthLayout>
  );
}
