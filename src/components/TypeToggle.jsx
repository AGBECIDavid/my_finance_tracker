import { TrendingDown, TrendingUp } from 'lucide-react';

// Sélecteur Dépense / Revenu (utilisé par les formulaires)
export default function TypeToggle({ value, onChange }) {
  const option = (type, label, Icon, active) => (
    <button
      type="button"
      role="radio"
      aria-checked={value === type}
      onClick={() => onChange(type)}
      className={`flex items-center justify-center gap-2 py-2 rounded-lg font-medium text-sm border-2 transition-colors ${
        value === type ? active : 'bg-slate-50 text-slate-600 border-transparent hover:bg-slate-100'
      }`}
    >
      <Icon size={16} /> {label}
    </button>
  );
  return (
    <div role="radiogroup" aria-label="Type" className="grid grid-cols-2 gap-2">
      {option('EXPENSE', 'Dépense', TrendingDown, 'bg-red-50 text-red-700 border-red-300')}
      {option('INCOME', 'Revenu', TrendingUp, 'bg-green-50 text-green-700 border-green-300')}
    </div>
  );
}
