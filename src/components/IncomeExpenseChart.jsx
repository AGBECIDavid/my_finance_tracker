import { ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { useMoney } from '../context/AuthContext.jsx';
import { formatCompact, formatMonth } from '../lib/format.js';

export const tooltipStyle = {
  contentStyle: {
    background: 'rgb(var(--surface))',
    border: '1px solid rgb(var(--line))',
    borderRadius: 8,
    color: 'rgb(var(--ink))',
    fontSize: 13,
  },
  labelStyle: { color: 'rgb(var(--ink))', fontWeight: 600 },
  itemStyle: { color: 'rgb(var(--ink))' },
  cursor: { fill: 'rgb(var(--subtle))' },
};

export default function IncomeExpenseChart({ data }) {
  const money = useMoney();
  const hasData = data?.some((d) => d.income || d.expense);
  const rows = data?.map((d) => ({ ...d, net: d.income - d.expense }));
  return (
    <div className="card p-5 min-w-0">
      <h2 className="font-semibold mb-4">Revenus vs dépenses (12 mois)</h2>
      {!hasData ? (
        <div className="h-72 flex items-center justify-center text-muted">Aucune donnée à afficher</div>
      ) : (
        <ResponsiveContainer width="100%" height={300}>
          <ComposedChart data={rows} margin={{ left: -10, right: 8 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="month" tickFormatter={formatMonth} tick={{ fontSize: 11 }} interval="preserveStartEnd" />
            <YAxis tickFormatter={formatCompact} tick={{ fontSize: 11 }} width={48} />
            <Tooltip formatter={(v) => money(v)} labelFormatter={formatMonth} {...tooltipStyle} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar isAnimationActive={false} dataKey="income" name="Revenus" fill="#6366f1" radius={[4, 4, 0, 0]} maxBarSize={28} />
            <Bar isAnimationActive={false} dataKey="expense" name="Dépenses" fill="#f43f5e" radius={[4, 4, 0, 0]} maxBarSize={28} />
            <Line isAnimationActive={false} dataKey="net" name="Cashflow" type="monotone" stroke="#14b8a6" strokeWidth={2.5} dot={false} />
          </ComposedChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
