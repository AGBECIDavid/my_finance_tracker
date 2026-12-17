import { Pencil, Trash2 } from 'lucide-react';
import { useMoney } from '../context/AuthContext.jsx';
import { formatDate } from '../lib/format.js';
import CategoryIcon, { CategoryBadge } from './CategoryIcon.jsx';

export function Amount({ tx, className = '' }) {
  const money = useMoney();
  const income = tx.type === 'INCOME';
  return (
    <span className={`font-semibold tabular-nums whitespace-nowrap ${income ? 'text-pos' : 'text-neg'} ${className}`}>
      {income ? '+' : '−'}
      {money(tx.amount)}
    </span>
  );
}

function Actions({ tx, onEdit, onDelete }) {
  if (!onEdit && !onDelete) return null;
  return (
    <div className="flex justify-end">
      {onEdit && (
        <button onClick={() => onEdit(tx)} className="icon-btn" aria-label="Modifier">
          <Pencil size={16} />
        </button>
      )}
      {onDelete && (
        <button onClick={() => onDelete(tx)} className="icon-btn hover:!text-neg" aria-label="Supprimer">
          <Trash2 size={16} />
        </button>
      )}
    </div>
  );
}

/** Ligne compacte (mobile). */
export default function TransactionRow({ tx, onEdit, onDelete }) {
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <CategoryIcon category={tx.category} />
      <div className="min-w-0 flex-1">
        <p className="font-medium text-sm truncate">{tx.description || tx.category.name}</p>
        <p className="text-xs text-muted truncate">
          {tx.category.name} · {formatDate(tx.date)}
        </p>
      </div>
      <Amount tx={tx} className="text-sm" />
      <Actions tx={tx} onEdit={onEdit} onDelete={onDelete} />
    </div>
  );
}

/**
 * Tableau (ordinateur / tablette) + liste (mobile) : la même donnée, deux présentations.
 * `showType` affiche la colonne Revenu/Dépense.
 */
export function TransactionTable({ items, onEdit, onDelete, showType = true }) {
  const withActions = onEdit || onDelete;
  return (
    <>
      <div className="md:hidden divide-y divide-line">
        {items.map((tx) => (
          <TransactionRow key={tx.id} tx={tx} onEdit={onEdit} onDelete={onDelete} />
        ))}
      </div>
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wide text-muted border-b border-line">
              <th className="font-medium px-5 py-3">Date</th>
              <th className="font-medium px-5 py-3">Catégorie</th>
              <th className="font-medium px-5 py-3">Description</th>
              {showType && <th className="font-medium px-5 py-3">Type</th>}
              <th className="font-medium px-5 py-3 text-right">Montant</th>
              {withActions && <th className="font-medium px-5 py-3 text-right w-24">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {items.map((tx) => (
              <tr key={tx.id} className="hover:bg-subtle/60 transition-colors">
                <td className="px-5 py-3 whitespace-nowrap text-muted">{formatDate(tx.date)}</td>
                <td className="px-5 py-3">
                  <CategoryBadge category={tx.category} />
                </td>
                <td className="px-5 py-3 max-w-[28rem] truncate">{tx.description || <span className="text-muted">—</span>}</td>
                {showType && <td className="px-5 py-3 text-muted">{tx.type === 'INCOME' ? 'Revenu' : 'Dépense'}</td>}
                <td className="px-5 py-3 text-right">
                  <Amount tx={tx} />
                </td>
                {withActions && (
                  <td className="px-3 py-1.5">
                    <Actions tx={tx} onEdit={onEdit} onDelete={onDelete} />
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
