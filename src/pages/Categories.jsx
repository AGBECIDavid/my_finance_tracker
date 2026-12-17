import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, TrendingUp, TrendingDown } from 'lucide-react';
import { api } from '../lib/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { PageHeader } from '../components/Layout.jsx';
import Modal from '../components/Modal.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import CategoryForm from '../components/CategoryForm.jsx';
import CategoryIcon from '../components/CategoryIcon.jsx';

export default function Categories() {
  const toast = useToast();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const load = useCallback(async () => {
    try {
      setCategories(await api.categories.list());
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const save = async (data) => {
    if (editing?.id) {
      await api.categories.update(editing.id, data);
      toast('Catégorie modifiée');
    } else {
      await api.categories.create(data);
      toast('Catégorie créée');
    }
    setEditing(null);
    load();
  };

  const remove = async () => {
    try {
      await api.categories.remove(deleting.id);
      toast('Catégorie supprimée');
      load();
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      setDeleting(null);
    }
  };

  const section = (type, title, subtitle, Icon, tone) => {
    const list = categories.filter((c) => c.type === type);
    return (
      <section className="card p-5">
        <div className="flex items-center gap-3 mb-4">
          <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${tone}`}>
            <Icon size={18} />
          </div>
          <div>
            <h2 className="font-semibold">{title} ({list.length})</h2>
            <p className="text-xs text-muted">{subtitle}</p>
          </div>
        </div>
        {list.length === 0 ? (
          <p className="text-sm text-muted">Aucune catégorie</p>
        ) : (
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 2xl:grid-cols-2 gap-2">
            {list.map((cat) => (
              <li key={cat.id} className="flex items-center gap-3 p-3 rounded-lg border border-line hover:bg-subtle/60 transition-colors">
                <CategoryIcon category={cat} />
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">{cat.name}</p>
                  <p className="text-xs text-muted">{cat.transactionCount} transaction(s)</p>
                </div>
                <button onClick={() => setEditing(cat)} className="icon-btn" aria-label={`Modifier ${cat.name}`}>
                  <Pencil size={16} />
                </button>
                <button
                  onClick={() => setDeleting(cat)}
                  className="icon-btn hover:!text-neg disabled:opacity-30 disabled:pointer-events-none"
                  disabled={cat.transactionCount > 0}
                  title={cat.transactionCount > 0 ? 'Utilisée par des transactions' : undefined}
                  aria-label={`Supprimer ${cat.name}`}
                >
                  <Trash2 size={16} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    );
  };

  return (
    <div>
      <PageHeader title="Catégories" subtitle="Organise tes revenus et dépenses par catégorie">
        <button onClick={() => setEditing({})} className="btn-primary">
          <Plus size={16} /> Nouvelle catégorie
        </button>
      </PageHeader>

      {loading ? (
        <div className="text-muted">Chargement…</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
          {section('INCOME', 'Revenus', 'Catégories de revenus', TrendingUp, 'bg-pos/10 text-pos')}
          {section('EXPENSE', 'Dépenses', 'Catégories de dépenses', TrendingDown, 'bg-neg/10 text-neg')}
        </div>
      )}

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing?.id ? 'Modifier la catégorie' : 'Nouvelle catégorie'}>
        {editing !== null && (
          <CategoryForm key={editing.id ?? 'new'} initial={editing.id ? editing : null} onSubmit={save} onCancel={() => setEditing(null)} />
        )}
      </Modal>

      <ConfirmDialog
        open={deleting !== null}
        title="Supprimer la catégorie"
        message={deleting ? `Supprimer la catégorie « ${deleting.name} » ?` : ''}
        onConfirm={remove}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}
