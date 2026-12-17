import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Plus, Download, Search, X, Filter, TrendingUp, TrendingDown, Scale, ChevronLeft, ChevronRight } from 'lucide-react';
import { api } from '../lib/api.js';
import { useAuth, useMoney } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { PageHeader } from '../components/Layout.jsx';
import Modal from '../components/Modal.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import TransactionForm from '../components/TransactionForm.jsx';
import { TransactionTable } from '../components/TransactionRow.jsx';
import EmptyState from '../components/EmptyState.jsx';

const PAGE_SIZE = 20;
const EMPTY_FILTERS = { search: '', type: '', categoryId: '', from: '', to: '' };

function useDebounced(value, delay = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return v;
}

/** Numéros de page avec « … » : 1 … 4 5 6 … 12 */
function pageList(current, total) {
  const pages = new Set([1, total, current - 1, current, current + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const out = [];
  sorted.forEach((p, i) => {
    if (i && p - sorted[i - 1] > 1) out.push('…');
    out.push(p);
  });
  return out;
}

function Pagination({ page, total, onChange }) {
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const first = (page - 1) * PAGE_SIZE + 1;
  const last = Math.min(page * PAGE_SIZE, total);
  return (
    <div className="flex items-center justify-between flex-wrap gap-3 px-5 py-3 border-t border-line text-sm">
      <span className="text-muted">
        {first} – {last} sur {total} transaction(s)
      </span>
      {pages > 1 && (
        <div className="flex items-center gap-1">
          <button className="icon-btn" disabled={page === 1} onClick={() => onChange(page - 1)} aria-label="Page précédente">
            <ChevronLeft size={16} />
          </button>
          {pageList(page, pages).map((p, i) =>
            p === '…' ? (
              <span key={`e${i}`} className="px-1 text-muted">…</span>
            ) : (
              <button
                key={p}
                onClick={() => onChange(p)}
                aria-current={p === page ? 'page' : undefined}
                className={`min-w-8 h-8 px-2 rounded-md ${p === page ? 'bg-primary-600 text-white' : 'hover:bg-subtle'}`}
              >
                {p}
              </button>
            )
          )}
          <button className="icon-btn" disabled={page === pages} onClick={() => onChange(page + 1)} aria-label="Page suivante">
            <ChevronRight size={16} />
          </button>
        </div>
      )}
    </div>
  );
}

function Total({ label, value, icon: Icon, tone }) {
  return (
    <div className="card p-4 min-w-0">
      <div className="flex items-center justify-between text-xs text-muted">
        {label} <Icon size={16} className={tone} />
      </div>
      <p className={`font-bold text-lg sm:text-xl tabular-nums mt-1 truncate ${tone}`}>{value}</p>
    </div>
  );
}

export default function Transactions() {
  const money = useMoney();
  const { user } = useAuth();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [page, setPage] = useState(1);
  const [result, setResult] = useState({ items: [], total: 0, totals: { income: 0, expense: 0, net: 0 } });
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null); // null = fermé, {} = création, tx = modification
  const [deleting, setDeleting] = useState(null);

  const search = useDebounced(filters.search);
  const queryKey = JSON.stringify({ ...filters, search });

  // « + » de la barre mobile / raccourci PWA → ouvre directement le formulaire
  useEffect(() => {
    if (params.get('new')) {
      setEditing({});
      setParams({}, { replace: true });
    }
  }, [params, setParams]);

  useEffect(() => {
    api.categories.list().then(setCategories).catch((e) => toast(e.message, 'error'));
  }, [toast]);

  useEffect(() => setPage(1), [queryKey]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setResult(await api.transactions.list({ ...JSON.parse(queryKey), limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE }));
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [queryKey, page, toast]);

  useEffect(() => {
    load();
  }, [load]);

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
      if (result.items.length === 1 && page > 1) setPage(page - 1);
      else load();
    } catch (e) {
      toast(e.message, 'error');
    }
  };

  const set = (k) => (e) => setFilters((f) => ({ ...f, [k]: e.target.value, ...(k === 'type' ? { categoryId: '' } : {}) }));
  const hasFilters = Object.values(filters).some(Boolean);
  const visibleCategories = categories.filter((c) => !filters.type || c.type === filters.type);

  return (
    <div className="space-y-5">
      <PageHeader title="Transactions" subtitle="Gère et suis tes flux financiers">
        <a href={api.transactions.exportUrl({ ...filters, search })} className="btn-secondary" download>
          <Download size={16} /> <span className="hidden sm:inline">Exporter CSV</span>
        </a>
        <button onClick={() => setEditing({})} className="btn-primary">
          <Plus size={16} /> Nouvelle transaction
        </button>
      </PageHeader>

      <div className="card p-4 space-y-3">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input aria-label="Rechercher" placeholder="Rechercher une transaction…" value={filters.search} onChange={set('search')} className="input pl-9" />
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <label className="text-xs text-muted">
            Type
            <select value={filters.type} onChange={set('type')} className="input mt-1">
              <option value="">Tous les types</option>
              <option value="INCOME">Revenus</option>
              <option value="EXPENSE">Dépenses</option>
            </select>
          </label>
          <label className="text-xs text-muted">
            Catégorie
            <select value={filters.categoryId} onChange={set('categoryId')} className="input mt-1">
              <option value="">Toutes les catégories</option>
              {visibleCategories.map((c) => (
                <option key={c.id} value={c.id}>{c.icon} {c.name}</option>
              ))}
            </select>
          </label>
          <label className="text-xs text-muted">
            Du
            <input type="date" value={filters.from} onChange={set('from')} className="input mt-1" />
          </label>
          <label className="text-xs text-muted">
            Au
            <input type="date" value={filters.to} onChange={set('to')} className="input mt-1" />
          </label>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <span className="badge bg-subtle text-muted"><Filter size={12} /> Total : {result.total} transaction(s)</span>
          <span className="badge bg-subtle text-muted">Devise ({user.currency})</span>
          {hasFilters && (
            <button onClick={() => setFilters(EMPTY_FILTERS)} className="badge bg-primary-500/10 text-primary-600 dark:text-primary-400 hover:bg-primary-500/20">
              <X size={12} /> Réinitialiser les filtres
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <Total label="Revenus (filtre)" value={money(result.totals.income)} icon={TrendingUp} tone="text-pos" />
        <Total label="Dépenses (filtre)" value={money(result.totals.expense)} icon={TrendingDown} tone="text-neg" />
        <Total label="Solde (filtre)" value={money(result.totals.net)} icon={Scale} tone={result.totals.net >= 0 ? 'text-pos' : 'text-neg'} />
      </div>

      <div className="card overflow-hidden">
        {loading && result.items.length === 0 ? (
          <div className="p-8 text-center text-muted">Chargement…</div>
        ) : result.items.length === 0 ? (
          <EmptyState action={!hasFilters && <button onClick={() => setEditing({})} className="btn-primary">Ajouter la première</button>}>
            {hasFilters ? 'Aucune transaction ne correspond aux filtres' : 'Aucune transaction'}
          </EmptyState>
        ) : (
          <div className={loading ? 'opacity-60 transition-opacity' : ''}>
            <TransactionTable items={result.items} onEdit={setEditing} onDelete={setDeleting} />
            <Pagination page={page} total={result.total} onChange={setPage} />
          </div>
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
