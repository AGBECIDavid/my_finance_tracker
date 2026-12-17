import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

/** Champ texte avec icône à gauche (comme sur les maquettes). */
export function IconInput({ icon: Icon, id, className = '', ...props }) {
  return (
    <div className="relative">
      {Icon && <Icon size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />}
      <input id={id} className={`input ${Icon ? 'input-icon' : ''} ${className}`} {...props} />
    </div>
  );
}

/** Mot de passe avec bouton afficher / masquer. */
export function PasswordInput({ icon: Icon, id, ...props }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      {Icon && <Icon size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />}
      <input id={id} type={visible ? 'text' : 'password'} className={`input pr-10 ${Icon ? 'input-icon' : ''}`} {...props} />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 text-muted hover:text-ink rounded"
        aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
      >
        {visible ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </div>
  );
}

/** Indicateur de robustesse du mot de passe (0 à 4). */
export function passwordScore(pw) {
  let s = 0;
  if (pw.length >= 8) s++;
  if (pw.length >= 12) s++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s++;
  if (/\d/.test(pw) && /[^a-zA-Z0-9]/.test(pw)) s++;
  return pw.length < 8 ? Math.min(s, 1) : s;
}

export function PasswordStrength({ password }) {
  if (!password) return null;
  const score = passwordScore(password);
  const labels = ['Trop court', 'Faible', 'Moyen', 'Bon', 'Excellent'];
  const colors = ['bg-red-500', 'bg-orange-500', 'bg-amber-500', 'bg-green-500', 'bg-green-600'];
  return (
    <div className="mt-2 flex items-center gap-2">
      <div className="flex-1 h-1.5 rounded-full bg-subtle overflow-hidden">
        <div className={`h-full ${colors[score]} transition-all`} style={{ width: `${Math.max(score, 0.5) * 25}%` }} />
      </div>
      <span className="text-xs text-muted w-16 text-right">{labels[score]}</span>
    </div>
  );
}
