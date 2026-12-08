import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, RotateCcw, Lock } from 'lucide-react';
import Page from '../../layouts/Page';
import { CategoryIcon, ConfirmDialog, EmptyState, Field, Modal, Segmented, Spinner } from '../../components/ui';
import { useToast } from '../../contexts/ToastContext';
import { useAsync } from '../../hooks/useAsync';
import { categoryApi, adminApi } from '../../services/endpoints';
import { parseError } from '../../services/api';
import { CATEGORY_ICONS, PALETTE } from '../../utils/icons';

/**
 * Lista de categorias. Também é reutilizada pelo admin (`admin` = true) para gerenciar as categorias padrão.
 */
export default function Categories({ admin = false }) {
  const toast = useToast();
  const api = admin
    ? { list: () => adminApi.categories(), create: adminApi.createCategory, update: adminApi.updateCategory, remove: adminApi.removeCategory }
    : { list: () => categoryApi.list({ status: 'all' }), create: categoryApi.create, update: categoryApi.update, remove: categoryApi.remove };
  const [type, setType] = useState('expense');
  const { data, loading, reload } = useAsync(() => api.list(), []);
  const [form, setForm] = useState({ open: false, category: null });
  const [removing, setRemoving] = useState(null);

  const list = (data || []).filter((c) => c.type === type);
  const editable = (c) => admin || !c.is_default;

  const reactivate = async (c) => {
    try { await api.update(c.id, { status: 'active' }); toast.success('Categoria reativada.'); reload(); } catch (err) { toast.error(parseError(err).message); }
  };

  return (
    <Page
      title={admin ? 'Categorias padrão' : 'Categorias'}
      actions={<button type="button" className="btn btn--primary" onClick={() => setForm({ open: true, category: null })}><Plus size={18} /><span>Nova categoria</span></button>}
    >
      <div className="toolbar">
        <Segmented value={type} onChange={setType} options={[
          { value: 'expense', label: 'Despesas', className: 'is-expense' },
          { value: 'income', label: 'Receitas', className: 'is-income' },
        ]} />
        {!admin && <span className="subtle">Categorias padrão (com cadeado) não podem ser alteradas.</span>}
      </div>

      <div className="card card--flush">
        {loading && !data ? <Spinner /> : list.length === 0 ? <EmptyState title="Nenhuma categoria" /> : (
          <div className="list list--padded">
            {list.map((c) => (
              <div key={c.id} className="list-item" style={{ opacity: c.status === 'inactive' ? 0.55 : 1 }}>
                <CategoryIcon icon={c.icon} color={c.color} />
                <div className="grow">
                  <div className="list-item__title">{c.name}</div>
                  <div className="list-item__meta">
                    {c.is_default ? <><Lock size={12} /> Padrão</> : 'Personalizada'}
                    {c.status === 'inactive' && <span className="badge badge--muted">Desativada</span>}
                  </div>
                </div>
                {editable(c) && (
                  <div className="list-item__actions">
                    <button type="button" className="icon-btn icon-btn--ghost" title="Editar" onClick={() => setForm({ open: true, category: c })}><Pencil size={16} /></button>
                    {c.status === 'active'
                      ? <button type="button" className="icon-btn icon-btn--ghost" title="Excluir/desativar" onClick={() => setRemoving(c)}><Trash2 size={16} /></button>
                      : <button type="button" className="icon-btn icon-btn--ghost" title="Reativar" onClick={() => reactivate(c)}><RotateCcw size={16} /></button>}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <CategoryForm open={form.open} category={form.category} defaultType={type} api={api} onClose={() => setForm({ open: false, category: null })} onSaved={reload} />
      <ConfirmDialog
        open={!!removing}
        onClose={() => setRemoving(null)}
        danger
        title="Remover categoria"
        confirmLabel="Remover"
        message={`Se "${removing?.name}" já foi usada em lançamentos, ela será apenas desativada e não aparecerá em novos lançamentos.`}
        onConfirm={async () => {
          try { const r = await api.remove(removing.id); toast.success(r.message); reload(); } catch (err) { toast.error(parseError(err).message); throw err; }
        }}
      />
    </Page>
  );
}

function CategoryForm({ open, category, defaultType, api, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState({});
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    setForm(category
      ? { name: category.name, type: category.type, color: category.color, icon: category.icon }
      : { name: '', type: defaultType, color: PALETTE[0], icon: 'tag' });
  }, [open, category, defaultType]);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return setError('Informe o nome');
    setSaving(true);
    try {
      if (category) await api.update(category.id, { name: form.name.trim(), color: form.color, icon: form.icon });
      else await api.create({ ...form, name: form.name.trim() });
      toast.success(category ? 'Categoria atualizada.' : 'Categoria criada.');
      onSaved();
      onClose();
    } catch (err) {
      const p = parseError(err);
      setError(p.fields.name || p.message);
    } finally {
      setSaving(false);
    }
    return undefined;
  };

  return (
    <Modal open={open} onClose={onClose} title={category ? 'Editar categoria' : 'Nova categoria'}>
      <form onSubmit={submit} className="stack" noValidate>
        {!category && (
          <Segmented block value={form.type} onChange={(t) => setForm((f) => ({ ...f, type: t }))} options={[
            { value: 'expense', label: 'Despesa', className: 'is-expense' },
            { value: 'income', label: 'Receita', className: 'is-income' },
          ]} />
        )}
        <div className="row">
          <CategoryIcon icon={form.icon} color={form.color} />
          <Field label="Nome" error={error} className="grow">
            <input className="input" value={form.name || ''} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} maxLength={60} autoFocus />
          </Field>
        </div>
        <Field label="Cor">
          <div className="swatches">
            {PALETTE.map((c) => <button key={c} type="button" className={`swatch ${form.color === c ? 'active' : ''}`} style={{ background: c }} onClick={() => setForm((f) => ({ ...f, color: c }))} aria-label={c} />)}
          </div>
        </Field>
        <Field label="Ícone">
          <div className="icon-picker">
            {Object.entries(CATEGORY_ICONS).map(([name, Icon]) => (
              <button key={name} type="button" className={form.icon === name ? 'active' : ''} onClick={() => setForm((f) => ({ ...f, icon: name }))} aria-label={name}><Icon size={18} /></button>
            ))}
          </div>
        </Field>
        <div className="form-actions">
          <button type="button" className="btn btn--secondary" onClick={onClose}>Cancelar</button>
          <button className="btn btn--primary" disabled={saving}>{saving ? 'Salvando...' : 'Salvar'}</button>
        </div>
      </form>
    </Modal>
  );
}
