import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { useMoney } from '../context/AuthContext.jsx';
import { formatCompact, formatMonth } from '../lib/format.js';

export default function IncomeExpenseChart({ data }) {
  const money = useMoney();
  const hasData = data?.some((d) => d.income || d.expense);
  return (
    <div className="card p-5">
      <h2 className="font-semibold mb-4">Revenus vs dépenses (12 mois)</h2>
      {!hasData ? (
        <div className="h-64 flex items-center justify-center text-slate-400">Aucune donnée à afficher</div>
      ) : (
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={data} margin={{ left: -10 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
            <XAxis dataKey="month" tickFormatter={formatMonth} tick={{ fontSize: 11 }} interval="preserveStartEnd" />
            <YAxis tickFormatter={formatCompact} tick={{ fontSize: 11 }} width={48} />
            <Tooltip formatter={(v) => money(v)} labelFormatter={formatMonth} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar isAnimationActive={false} dataKey="income" name="Revenus" fill="#10b981" radius={[4, 4, 0, 0]} />
            <Bar isAnimationActive={false} dataKey="expense" name="Dépenses" fill="#ef4444" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
