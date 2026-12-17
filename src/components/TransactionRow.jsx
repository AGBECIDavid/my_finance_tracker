import { Pencil, Trash2 } from 'lucide-react';
import { useMoney } from '../context/AuthContext.jsx';
import { formatDate } from '../lib/format.js';
import CategoryIcon from './CategoryIcon.jsx';

export default function TransactionRow({ tx, onEdit, onDelete }) {
  const money = useMoney();
  const income = tx.type === 'INCOME';
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <CategoryIcon category={tx.category} />
      <div className="min-w-0 flex-1">
        <p className="font-medium text-sm truncate">{tx.description || tx.category.name}</p>
        <p className="text-xs text-slate-500 truncate">
          {tx.category.name} · {formatDate(tx.date)}
        </p>
      </div>
      <span className={`font-semibold text-sm whitespace-nowrap ${income ? 'text-green-600' : 'text-red-600'}`}>
        {income ? '+' : '−'}
        {money(tx.amount)}
      </span>
      {(onEdit || onDelete) && (
        <div className="flex">
          {onEdit && (
            <button onClick={() => onEdit(tx)} className="icon-btn" aria-label="Modifier">
              <Pencil size={16} />
            </button>
          )}
          {onDelete && (
            <button onClick={() => onDelete(tx)} className="icon-btn hover:text-red-600" aria-label="Supprimer">
              <Trash2 size={16} />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
