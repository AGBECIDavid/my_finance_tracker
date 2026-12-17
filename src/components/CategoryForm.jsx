import { useState } from 'react';
import TypeToggle from './TypeToggle.jsx';
import FormError from './FormError.jsx';

const COLORS = ['#ef4444', '#f97316', '#f59e0b', '#10b981', '#14b8a6', '#0ea5e9', '#3b82f6', '#6366f1', '#8b5cf6', '#a855f7', '#ec4899', '#64748b'];
const ICONS = ['💰', '💼', '📈', '💹', '🎁', '🍔', '🛒', '🚗', '⛽', '🏠', '💡', '📱', '🌐', '💊', '🎓', '👕', '✈️', '🎮', '🎬', '⚽', '👨‍👩‍👧', '⛪', '🐾', '🧾'];

export default function CategoryForm({ initial, onSubmit, onCancel }) {
  const [form, setForm] = useState({
    name: initial?.name ?? '',
    type: initial?.type ?? 'EXPENSE',
    color: initial?.color ?? '#6366f1',
    icon: initial?.icon ?? '💰',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const typeLocked = initial?.transactionCount > 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.name.trim()) return setError('Le nom est obligatoire');
    try {
      setSubmitting(true);
      await onSubmit({ ...form, name: form.name.trim() });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div>
        <label htmlFor="cat-name" className="label">
          Nom
        </label>
        <input
          id="cat-name"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          maxLength={40}
          className="input"
          placeholder="Ex : Nourriture"
          autoFocus
        />
      </div>

      <div>
        <span className="label">Type</span>
        {typeLocked ? (
          <p className="text-sm text-muted">
            {form.type === 'INCOME' ? 'Revenu' : 'Dépense'} — non modifiable, la catégorie a déjà des transactions.
          </p>
        ) : (
          <TypeToggle value={form.type} onChange={(type) => setForm({ ...form, type })} />
        )}
      </div>

      <fieldset>
        <legend className="label">Icône</legend>
        <div className="grid grid-cols-8 gap-1.5">
          {ICONS.map((icon) => (
            <button
              key={icon}
              type="button"
              aria-label={`Icône ${icon}`}
              aria-pressed={form.icon === icon}
              onClick={() => setForm({ ...form, icon })}
              className={`aspect-square rounded-lg text-xl flex items-center justify-center border-2 ${
                form.icon === icon ? 'bg-primary-500/15 border-primary-500' : 'bg-subtle border-transparent'
              }`}
            >
              {icon}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="label">Couleur</legend>
        <div className="grid grid-cols-6 sm:grid-cols-12 gap-2">
          {COLORS.map((color) => (
            <button
              key={color}
              type="button"
              aria-label={`Couleur ${color}`}
              aria-pressed={form.color === color}
              onClick={() => setForm({ ...form, color })}
              className={`aspect-square rounded-full ${form.color === color ? 'ring-2 ring-offset-2 ring-offset-surface ring-ink' : ''}`}
              style={{ backgroundColor: color }}
            />
          ))}
        </div>
      </fieldset>

      <FormError>{error}</FormError>

      <div className="flex gap-2 pt-2">
        <button type="button" onClick={onCancel} className="btn-secondary flex-1">
          Annuler
        </button>
        <button type="submit" disabled={submitting} className="btn-primary flex-1">
          {submitting ? '…' : initial ? 'Enregistrer' : 'Créer'}
        </button>
      </div>
    </form>
  );
}
