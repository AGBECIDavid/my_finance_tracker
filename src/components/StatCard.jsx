import { useMoney } from '../context/AuthContext.jsx';
import { percentChange } from '../lib/format.js';

const TONES = {
  pos: { text: 'text-pos', chip: 'bg-pos/10 text-pos' },
  neg: { text: 'text-neg', chip: 'bg-neg/10 text-neg' },
  primary: { text: 'text-ink', chip: 'bg-primary-500/15 text-primary-600 dark:text-primary-400' },
};

// Carte KPI (maquette) : libellé + icône, montant coloré, variation vs période précédente.
export default function StatCard({ title, amount, previous, icon: Icon, tone = 'primary', goodWhenUp = true, hint, signed = false }) {
  const money = useMoney();
  const change = previous === undefined ? null : percentChange(amount, previous);
  const good = change !== null && (change >= 0) === goodWhenUp;
  const t = TONES[tone];

  return (
    <div className="card p-5 flex flex-col gap-3 min-w-0">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-muted">{title}</p>
        {Icon && (
          <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${t.chip}`}>
            <Icon size={18} />
          </div>
        )}
      </div>
      <p className={`text-2xl font-bold tabular-nums break-words ${t.text}`}>
        {signed && amount > 0 ? '+' : ''}
        {money(amount)}
      </p>
      <p className="text-xs text-muted">
        {change !== null && Math.abs(change) >= 0.5 && (
          <span className={`font-medium ${good ? 'text-pos' : 'text-neg'}`}>
            {change > 0 ? '+' : '−'}
            {Math.abs(change).toFixed(0)} %{' '}
          </span>
        )}
        {hint}
      </p>
    </div>
  );
}
