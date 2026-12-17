import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { TrendingUp, TrendingDown, ArrowLeftRight, Wallet, Calendar, Plus } from 'lucide-react';
import { api } from '../lib/api.js';
import { periodRange, formatDate, flag } from '../lib/format.js';
import { useAuth } from '../context/AuthContext.jsx';
import { CURRENCIES, COUNTRIES } from '../../shared/currencies.js';
import { PageHeader } from '../components/Layout.jsx';
import StatCard from '../components/StatCard.jsx';
import IncomeExpenseChart from '../components/IncomeExpenseChart.jsx';
import ExpensePieChart from '../components/ExpensePieChart.jsx';
import { TransactionTable } from '../components/TransactionRow.jsx';
import EmptyState from '../components/EmptyState.jsx';

const PERIODS = [
  { value: 'month', label: 'Ce mois' },
  { value: 'last-month', label: 'Mois dernier' },
  { value: '3-months', label: '3 mois' },
  { value: 'year', label: 'Cette année' },
];

export function PeriodTabs({ value, onChange }) {
  return (
    <div className="flex bg-surface border border-line rounded-lg p-1 overflow-x-auto max-w-full" role="tablist">
      {PERIODS.map((p) => (
        <button
          key={p.value}
          role="tab"
          aria-selected={value === p.value}
          onClick={() => onChange(p.value)}
          className={`px-3 py-1.5 text-sm rounded-md whitespace-nowrap transition-colors ${
            value === p.value ? 'bg-primary-600 text-white shadow-sm' : 'text-muted hover:text-ink hover:bg-subtle'
          }`}
        >
          {p.label}
        </button>
      ))}
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [preset, setPreset] = useState('month');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const country = COUNTRIES.find((c) => c.code === user.country);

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
      <PageHeader title="Tableau de bord">
        <PeriodTabs value={preset} onChange={setPreset} />
      </PageHeader>

      <div className="-mt-3 flex items-center justify-between flex-wrap gap-2 text-sm text-muted">
        {data && (
          <span className="flex items-center gap-1.5">
            <Calendar size={14} /> Du {formatDate(data.period.from)} au {formatDate(data.period.to)}
          </span>
        )}
        <Link to="/settings" className="flex items-center gap-1.5 hover:text-ink" title="Changer la devise">
          {flag(user.country)} {user.currency} ({CURRENCIES[user.currency]} · {country?.name ?? user.country})
        </Link>
      </div>

      {error && <div className="card p-4 text-neg">{error}</div>}
      {!data && !error && <div className="text-muted">Chargement…</div>}

      {data && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 2xl:grid-cols-4 gap-4">
            <StatCard title="Revenus" amount={data.summary.income} previous={data.previous.income}
              icon={TrendingUp} tone="pos" hint="vs période précédente" />
            <StatCard title="Dépenses" amount={data.summary.expense} previous={data.previous.expense}
              icon={TrendingDown} tone="neg" goodWhenUp={false} hint="vs période précédente" />
            <StatCard title="Cashflow" amount={data.summary.net} icon={ArrowLeftRight} signed
              tone={data.summary.net >= 0 ? 'pos' : 'neg'}
              hint={`${data.summary.net >= 0 ? 'Excédentaire' : 'Déficitaire'} · ${data.summary.count} transaction(s)`} />
            <StatCard title="Solde cumulé" amount={data.balance} icon={Wallet} tone="primary"
              hint="Revenus − dépenses depuis le début" />
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-5 gap-4">
            <div className="xl:col-span-3 min-w-0">
              <IncomeExpenseChart data={data.monthly} />
            </div>
            <div className="xl:col-span-2 min-w-0">
              <ExpensePieChart data={data.expensesByCategory} />
            </div>
          </div>

          <div className="card overflow-hidden">
            <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-line">
              <h2 className="font-semibold">Dernières transactions</h2>
              <div className="flex items-center gap-3">
                <Link to="/transactions" className="text-sm text-primary-600 dark:text-primary-400 hover:underline hidden sm:inline">
                  Tout voir
                </Link>
                <Link to="/transactions?new=1" className="btn-primary !py-1.5">
                  <Plus size={16} /> <span className="hidden sm:inline">Ajouter une transaction</span>
                </Link>
              </div>
            </div>
            {data.recent.length === 0 ? (
              <EmptyState>Aucune transaction pour l’instant</EmptyState>
            ) : (
              <TransactionTable items={data.recent} showType={false} />
            )}
          </div>
        </>
      )}
    </div>
  );
}
