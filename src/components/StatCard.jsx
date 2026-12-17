import { useMoney } from '../context/AuthContext.jsx';
import { percentChange } from '../lib/format.js';

// Carte KPI avec variation par rapport à la période précédente.
// `goodWhenUp` : une hausse est-elle positive (revenus) ou négative (dépenses) ?
export default function StatCard({ title, amount, previous, icon: Icon, tone = 'slate', goodWhenUp = true, hint }) {
  const money = useMoney();
  const change = previous === undefined ? null : percentChange(amount, previous);
  const tones = {
    green: 'bg-green-50 text-green-700',
    red: 'bg-red-50 text-red-700',
    primary: 'bg-primary-50 text-primary-700',
    slate: 'bg-slate-100 text-slate-700',
  };
  const good = change !== null && (change >= 0) === goodWhenUp;

  return (
    <div className="card p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="text-xl 2xl:text-2xl font-bold mt-1 tabular-nums break-words">{money(amount)}</p>
        </div>
        {Icon && (
          <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${tones[tone]}`}>
            <Icon size={20} />
          </div>
        )}
      </div>
      <p className="text-xs mt-2 text-slate-500">
        {change !== null && Math.abs(change) >= 0.5 ? (
          <span className={good ? 'text-green-600' : 'text-red-600'}>
            {change > 0 ? '▲' : '▼'} {Math.abs(change).toFixed(0)} %{' '}
          </span>
        ) : null}
        {hint}
      </p>
    </div>
  );
}
