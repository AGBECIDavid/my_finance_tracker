import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import { useMoney } from '../context/AuthContext.jsx';

export default function ExpensePieChart({ data }) {
  const money = useMoney();
  const total = data?.reduce((s, d) => s + d.total, 0) ?? 0;
  return (
    <div className="card p-5">
      <h2 className="font-semibold mb-4">Répartition des dépenses</h2>
      {!data?.length ? (
        <div className="h-64 flex items-center justify-center text-slate-400">Aucune dépense sur la période</div>
      ) : (
        <div className="flex flex-col sm:flex-row items-center gap-4">
          <div className="w-full sm:w-1/2 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={data} dataKey="total" nameKey="name" innerRadius="55%" outerRadius="90%" paddingAngle={2} isAnimationActive={false}>
                  {data.map((d) => (
                    <Cell key={d.categoryId} fill={d.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => money(v)} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="w-full sm:w-1/2 space-y-2 text-sm">
            {data.slice(0, 6).map((d) => (
              <li key={d.categoryId} className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: d.color }} />
                <span className="flex-1 truncate">
                  {d.icon} {d.name}
                </span>
                <span className="text-slate-500">{Math.round((d.total / total) * 100)} %</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
