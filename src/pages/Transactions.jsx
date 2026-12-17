import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Plus, Download, Search, X } from 'lucide-react';
import { api } from '../lib/api.js';
import { useMoney } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import Modal from '../components/Modal.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import TransactionForm from '../components/TransactionForm.jsx';
import TransactionRow from '../components/TransactionRow.jsx';
import EmptyState from '../components/EmptyState.jsx';

const PAGE_SIZE = 50;
const EMPTY_FILTERS = { search: '', type: '', categoryId: '', from: '', to: '' };

/** Retarde la mise à jour d'une valeur (évite une requête à chaque frappe). */
function useDebounced(value, delay = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return v;
}

export default function Transactions() {
  const money = useMoney();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [result, setResult] = useState({ items: [], total: 0, totals: { income: 0, expense: 0, net: 0 } });
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [editing, setEditing] = useState(null); // null = fermé, {} = création, tx = modification
  const [deleting, setDeleting] = useState(null);

  const search = useDebounced(filters.search);
  const query = { ...filters, search };
  const queryKey = JSON.stringify(query);

  // "+" de la barre mobile ou raccourci PWA → ouvre directement le formulaire
  useEffect(() => {
    if (params.get('new')) {
      setEditing({});
      setParams({}, { replace: true });
    }
  }, [params, setParams]);

  useEffect(() => {
    api.categories.list().then(setCategories).catch((e) => toast(e.message, 'error'));
  }, [toast]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setResult(await api.transactions.list({ ...JSON.parse(queryKey), limit: PAGE_SIZE }));
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [queryKey, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const next = await api.transactions.list({ ...query, limit: PAGE_SIZE, offset: result.items.length });
      setResult((r) => ({ ...next, items: [...r.items, ...next.items] }));
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      setLoadingMore(false);
    }
  };

  const save = async (data) => {
    if (editing?.id) {
      await api.transactions.update(editing.id, data);
      toast('Transaction modifiée');
    } else {
      await api.transactions.create(data);
      toast('Transaction ajoutée');
    }
    setEditing(null);
    load();
  };

  const remove = async () => {
    try {
      await api.transactions.remove(deleting.id);
      toast('Transaction supprimée');
      setDeleting(null);
      load();
    } catch (e) {
      toast(e.message, 'error');
    }
  };

  const set = (k) => (e) => setFilters((f) => ({ ...f, [k]: e.target.value, ...(k === 'type' ? { categoryId: '' } : {}) }));
  const hasFilters = Object.values(filters).some(Boolean);
  const visibleCategories = categories.filter((c) => !filters.type || c.type === filters.type);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="page-title">Transactions</h1>
          <p className="text-slate-500 mt-1 text-sm">{result.total} transaction(s)</p>
        </div>
        <div className="flex gap-2">
          <a href={api.transactions.exportUrl(query)} className="btn-secondary" download>
            <Download size={16} /> <span className="hidden sm:inline">Exporter CSV</span>
          </a>
          <button onClick={() => setEditing({})} className="btn-primary">
            <Plus size={16} /> Nouvelle
          </button>
        </div>
      </div>

      <div className="card p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          <div className="relative md:col-span-2">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input aria-label="Rechercher" placeholder="Rechercher…" value={filters.search} onChange={set('search')} className="input pl-9" />
          </div>
          <select aria-label="Type" value={filters.type} onChange={set('type')} className="input">
            <option value="">Tous les types</option>
            <option value="INCOME">Revenus</option>
            <option value="EXPENSE">Dépenses</option>
          </select>
          <select aria-label="Catégorie" value={filters.categoryId} onChange={set('categoryId')} className="input md:col-span-2">
            <option value="">Toutes les catégories</option>
            {visibleCategories.map((c) => (
              <option key={c.id} value={c.id}>{c.icon} {c.name}</option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 items-center">
          <label className="text-sm text-slate-600">
            Du
            <input type="date" value={filters.from} onChange={set('from')} className="input mt-1" />
          </label>
          <label className="text-sm text-slate-600">
            Au
            <input type="date" value={filters.to} onChange={set('to')} className="input mt-1" />
          </label>
          {hasFilters && (
            <button onClick={() => setFilters(EMPTY_FILTERS)} className="text-sm text-primary-600 flex items-center gap-1 md:mt-5">
              <X size={14} /> Réinitialiser
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 sm:gap-4 text-center">
        <div className="card p-3">
          <p className="text-xs text-slate-500">Revenus</p>
          <p className="font-semibold text-green-600 text-sm sm:text-base truncate">{money(result.totals.income)}</p>
        </div>
        <div className="card p-3">
          <p className="text-xs text-slate-500">Dépenses</p>
          <p className="font-semibold text-red-600 text-sm sm:text-base truncate">{money(result.totals.expense)}</p>
        </div>
        <div className="card p-3">
          <p className="text-xs text-slate-500">Solde</p>
          <p className={`font-semibold text-sm sm:text-base truncate ${result.totals.net >= 0 ? 'text-green-600' : 'text-red-600'}`}>
            {money(result.totals.net)}
          </p>
        </div>
      </div>

      <div className="card">
        {loading ? (
          <div className="p-8 text-center text-slate-500">Chargement…</div>
        ) : result.items.length === 0 ? (
          <EmptyState action={!hasFilters && <button onClick={() => setEditing({})} className="btn-primary">Ajouter la première</button>}>
            {hasFilters ? 'Aucune transaction ne correspond aux filtres' : 'Aucune transaction'}
          </EmptyState>
        ) : (
          <>
            <div className="divide-y divide-slate-100">
              {result.items.map((tx) => (
                <TransactionRow key={tx.id} tx={tx} onEdit={setEditing} onDelete={setDeleting} />
              ))}
            </div>
            {result.items.length < result.total && (
              <div className="p-4 text-center border-t border-slate-100">
                <button onClick={loadMore} disabled={loadingMore} className="btn-secondary">
                  {loadingMore ? 'Chargement…' : `Afficher plus (${result.total - result.items.length} restantes)`}
                </button>
              </div>
            )}
          </>
        )}
      </div>

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing?.id ? 'Modifier la transaction' : 'Nouvelle transaction'}>
        {editing !== null && (
          <TransactionForm
            key={editing.id ?? 'new'}
            initial={editing.id ? editing : null}
            categories={categories}
            onSubmit={save}
            onCancel={() => setEditing(null)}
          />
        )}
      </Modal>

      <ConfirmDialog
        open={deleting !== null}
        title="Supprimer la transaction"
        message={deleting ? `Supprimer « ${deleting.description || deleting.category.name} » (${money(deleting.amount)}) ?` : ''}
        onConfirm={remove}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}
