import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { TrendingUp, TrendingDown, Scale, Wallet } from 'lucide-react';
import { api } from '../lib/api.js';
import { periodRange, formatDate } from '../lib/format.js';
import StatCard from '../components/StatCard.jsx';
import IncomeExpenseChart from '../components/IncomeExpenseChart.jsx';
import ExpensePieChart from '../components/ExpensePieChart.jsx';
import TransactionRow from '../components/TransactionRow.jsx';
import EmptyState from '../components/EmptyState.jsx';

const PERIODS = [
  { value: 'month', label: 'Ce mois' },
  { value: 'last-month', label: 'Mois dernier' },
  { value: '3-months', label: '3 mois' },
  { value: 'year', label: 'Cette année' },
];

export default function Dashboard() {
  const [preset, setPreset] = useState('month');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setError('');
    api.dashboard
      .get(periodRange(preset))
      .then((d) => !cancelled && setData(d))
      .catch((e) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
  }, [preset]);

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <h1 className="page-title">Tableau de bord</h1>
          {data && (
            <p className="text-slate-500 mt-1 text-sm">
              Du {formatDate(data.period.from)} au {formatDate(data.period.to)}
            </p>
          )}
        </div>
        <div className="flex bg-white border border-slate-200 rounded-lg p-1 overflow-x-auto" role="tablist">
          {PERIODS.map((p) => (
            <button
              key={p.value}
              role="tab"
              aria-selected={preset === p.value}
              onClick={() => setPreset(p.value)}
              className={`px-3 py-1.5 text-sm rounded-md whitespace-nowrap ${
                preset === p.value ? 'bg-primary-600 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {error && <div className="card p-4 text-red-600">{error}</div>}
      {!data && !error && <div className="text-slate-500">Chargement…</div>}

      {data && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <StatCard title="Revenus" amount={data.summary.income} previous={data.previous.income}
              icon={TrendingUp} tone="green" hint="vs période précédente" />
            <StatCard title="Dépenses" amount={data.summary.expense} previous={data.previous.expense}
              icon={TrendingDown} tone="red" goodWhenUp={false} hint="vs période précédente" />
            <StatCard title="Cashflow" amount={data.summary.net} icon={Scale}
              tone={data.summary.net >= 0 ? 'green' : 'red'} hint={`${data.summary.count} transaction(s)`} />
            <StatCard title="Solde cumulé" amount={data.balance} icon={Wallet} tone="primary"
              hint="Revenus − dépenses depuis le début" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <IncomeExpenseChart data={data.monthly} />
            <ExpensePieChart data={data.expensesByCategory} />
          </div>

          <div className="card">
            <div className="flex items-center justify-between px-5 pt-5 pb-2">
              <h2 className="font-semibold">Dernières transactions</h2>
              <Link to="/transactions" className="text-sm text-primary-600 hover:underline">Tout voir</Link>
            </div>
            {data.recent.length === 0 ? (
              <EmptyState action={<Link to="/transactions?new=1" className="btn-primary">Ajouter une transaction</Link>}>
                Aucune transaction pour l’instant
              </EmptyState>
            ) : (
              <div className="divide-y divide-slate-100 pb-2">
                {data.recent.map((tx) => (
                  <TransactionRow key={tx.id} tx={tx} />
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
