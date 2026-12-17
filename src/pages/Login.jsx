import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Mail, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';
import AuthLayout from './AuthLayout.jsx';
import FormError from '../components/FormError.jsx';
import { IconInput, PasswordInput } from '../components/Field.jsx';

export default function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [registrationOpen, setRegistrationOpen] = useState(false);

  useEffect(() => {
    api.auth.status().then((s) => setRegistrationOpen(s.registrationOpen)).catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password, remember);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Connexion" subtitle="Accède à ton espace personnel">
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormError>{error}</FormError>
        <div>
          <label htmlFor="email" className="label">Adresse email</label>
          <IconInput icon={Mail} id="email" type="email" autoComplete="email" value={email}
            onChange={(e) => setEmail(e.target.value)} placeholder="ton@email.com" required />
        </div>
        <div>
          <label htmlFor="password" className="label">Mot de passe</label>
          <PasswordInput icon={Lock} id="password" autoComplete="current-password" value={password}
            onChange={(e) => setPassword(e.target.value)} required />
        </div>
        <div className="flex items-center justify-between gap-2 text-sm">
          <label className="flex items-center gap-2 text-muted cursor-pointer">
            <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)}
              className="w-4 h-4 rounded border-line accent-primary-600" />
            Se souvenir de moi
          </label>
          <button type="button" onClick={() => setForgot((f) => !f)} className="text-primary-600 dark:text-primary-400 font-medium hover:underline">
            Mot de passe oublié ?
          </button>
        </div>
        {forgot && (
          <p className="text-xs text-muted bg-subtle rounded-lg p-3">
            La réinitialisation par email n’est pas encore disponible. Si tu es connecté sur un autre appareil,
            change ton mot de passe dans Paramètres → Sécurité.
          </p>
        )}
        <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
          {loading ? 'Connexion…' : 'Se connecter'}
        </button>
      </form>
      {registrationOpen && (
        <p className="text-center text-sm text-muted mt-6">
          Pas encore de compte ?{' '}
          <Link to="/register" className="text-primary-600 dark:text-primary-400 font-medium hover:underline">S’inscrire</Link>
        </p>
      )}
    </AuthLayout>
  );
}
