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
        value === type ? active : 'bg-subtle text-muted border-transparent hover:text-ink'
      }`}
    >
      <Icon size={16} /> {label}
    </button>
  );
  return (
    <div role="radiogroup" aria-label="Type" className="grid grid-cols-2 gap-2">
      {option('EXPENSE', 'Dépense', TrendingDown, 'bg-neg/10 text-neg border-neg/40')}
      {option('INCOME', 'Revenu', TrendingUp, 'bg-pos/10 text-pos border-pos/40')}
    </div>
  );
}
