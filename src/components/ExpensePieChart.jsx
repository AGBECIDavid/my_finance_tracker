import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import { useMoney } from '../context/AuthContext.jsx';
import { tooltipStyle } from './IncomeExpenseChart.jsx';

export default function ExpensePieChart({ data }) {
  const money = useMoney();
  const total = data?.reduce((s, d) => s + d.total, 0) ?? 0;
  return (
    <div className="card p-5 min-w-0">
      <h2 className="font-semibold mb-4">Répartition des dépenses</h2>
      {!data?.length ? (
        <div className="h-72 flex items-center justify-center text-muted">Aucune dépense sur la période</div>
      ) : (
        <>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie isAnimationActive={false} data={data} dataKey="total" nameKey="name" innerRadius="55%" outerRadius="92%" paddingAngle={2}>
                  {data.map((d) => (
                    <Cell key={d.categoryId} fill={d.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => money(v)} {...tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            {data.slice(0, 8).map((d) => (
              <li key={d.categoryId} className="flex items-center gap-2 min-w-0">
                <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: d.color }} />
                <span className="flex-1 truncate">{d.name}</span>
                <span className="text-muted tabular-nums">{Math.round((d.total / total) * 100)} %</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
