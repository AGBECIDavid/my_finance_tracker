import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, TrendingUp, TrendingDown } from 'lucide-react';
import { api } from '../lib/api.js';
import { useToast } from '../context/ToastContext.jsx';
import Modal from '../components/Modal.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import CategoryForm from '../components/CategoryForm.jsx';
import CategoryIcon from '../components/CategoryIcon.jsx';

export default function Categories() {
  const toast = useToast();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null); // null fermé, {} création, cat modification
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
      setDeleting(null);
      load();
    } catch (e) {
      toast(e.message, 'error');
      setDeleting(null);
    }
  };

  const section = (type, title, Icon, color) => {
    const list = categories.filter((c) => c.type === type);
    return (
      <div className="card p-5">
        <h2 className="font-semibold mb-3 flex items-center gap-2">
          <Icon size={18} className={color} /> {title} ({list.length})
        </h2>
        {list.length === 0 ? (
          <p className="text-sm text-slate-400">Aucune catégorie</p>
        ) : (
          <ul className="space-y-1">
            {list.map((cat) => (
              <li key={cat.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-slate-50">
                <CategoryIcon category={cat} />
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">{cat.name}</p>
                  <p className="text-xs text-slate-500">{cat.transactionCount} transaction(s)</p>
                </div>
                <button onClick={() => setEditing(cat)} className="icon-btn" aria-label={`Modifier ${cat.name}`}>
                  <Pencil size={16} />
                </button>
                <button
                  onClick={() => setDeleting(cat)}
                  className="icon-btn hover:text-red-600 disabled:opacity-30"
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
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="page-title">Catégories</h1>
          <p className="text-slate-500 mt-1 text-sm">Organise tes revenus et dépenses</p>
        </div>
        <button onClick={() => setEditing({})} className="btn-primary">
          <Plus size={16} /> Nouvelle catégorie
        </button>
      </div>

      {loading ? (
        <div className="text-slate-500">Chargement…</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {section('INCOME', 'Revenus', TrendingUp, 'text-green-600')}
          {section('EXPENSE', 'Dépenses', TrendingDown, 'text-red-600')}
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
