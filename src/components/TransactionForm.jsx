import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { currencyDecimals, parseAmount, today } from '../lib/format.js';
import TypeToggle from './TypeToggle.jsx';
import FormError from './FormError.jsx';

// Formulaire de création / modification. Le type vient de la catégorie choisie.
export default function TransactionForm({ initial, categories, onSubmit, onCancel }) {
  const { user } = useAuth();
  const [type, setType] = useState(initial?.type ?? 'EXPENSE');
  const [form, setForm] = useState({
    amount: initial ? String(initial.amount).replace('.', ',') : '',
    description: initial?.description ?? '',
    categoryId: initial?.categoryId ? String(initial.categoryId) : '',
    date: initial?.date ?? today(),
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const options = categories.filter((c) => c.type === type);
  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  const decimals = currencyDecimals(user?.currency ?? 'XOF');

  const changeType = (t) => {
    setType(t);
    setForm((f) => ({ ...f, categoryId: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const amount = parseAmount(form.amount);
    if (!(amount > 0)) return setError('Saisis un montant positif');
    if (!form.categoryId) return setError('Choisis une catégorie');
    if (!form.date) return setError('Choisis une date');
    try {
      setSubmitting(true);
      await onSubmit({
        amount,
        categoryId: Number(form.categoryId),
        description: form.description.trim(),
        date: form.date,
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <TypeToggle value={type} onChange={changeType} />

      <div>
        <label htmlFor="tx-amount" className="label">
          Montant ({user?.currency})
        </label>
        <input
          id="tx-amount"
          inputMode={decimals ? 'decimal' : 'numeric'}
          autoComplete="off"
          value={form.amount}
          onChange={set('amount')}
          className="input text-lg font-semibold"
          placeholder={decimals ? '0,00' : '0'}
          autoFocus
        />
      </div>

      <div>
        <label htmlFor="tx-category" className="label">
          Catégorie
        </label>
        <select id="tx-category" value={form.categoryId} onChange={set('categoryId')} className="input">
          <option value="">— Choisir —</option>
          {options.map((c) => (
            <option key={c.id} value={c.id}>
              {c.icon} {c.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="tx-description" className="label">
          Description <span className="text-slate-400 font-normal">(facultatif)</span>
        </label>
        <input
          id="tx-description"
          value={form.description}
          onChange={set('description')}
          maxLength={200}
          className="input"
          placeholder="Ex : courses au marché"
        />
      </div>

      <div>
        <label htmlFor="tx-date" className="label">
          Date
        </label>
        <input id="tx-date" type="date" value={form.date} onChange={set('date')} className="input" />
      </div>

      <FormError>{error}</FormError>

      <div className="flex gap-2 pt-2">
        <button type="button" onClick={onCancel} className="btn-secondary flex-1">
          Annuler
        </button>
        <button type="submit" disabled={submitting} className="btn-primary flex-1">
          {submitting ? '…' : initial ? 'Enregistrer' : 'Ajouter'}
        </button>
      </div>
    </form>
  );
}
