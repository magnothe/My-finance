import { useEffect, useState } from 'react';
import { Plus, PiggyBank, Pencil, Trash2, X, TriangleAlert } from 'lucide-react';
import Page from '../../layouts/Page';
import { CategoryIcon, ConfirmDialog, EmptyState, Field, Modal, Progress, Spinner } from '../../components/ui';
import { usePeriod } from '../../contexts/PeriodContext';
import { useToast } from '../../contexts/ToastContext';
import { useAsync } from '../../hooks/useAsync';
import { budgetApi, categoryApi } from '../../services/endpoints';
import { parseError } from '../../services/api';
import { MONTHS, formatMoney, parseMoneyInput } from '../../utils/format';

const ALERT = { ok: null, warning: { cls: 'badge--warning', label: '80% atingido' }, exceeded: { cls: 'badge--danger', label: 'Limite ultrapassado' } };

export default function Budgets() {
  const toast = useToast();
  const { data, loading, reload } = useAsync(() => budgetApi.list(), []);
  const [selectedId, setSelectedId] = useState(null);
  const [form, setForm] = useState({ open: false, budget: null });
  const [removing, setRemoving] = useState(null);

  const budgets = data || [];
  const selected = budgets.find((b) => b.id === selectedId) || budgets[0];

  return (
    <Page title="Orçamentos" actions={<button type="button" className="btn btn--primary" onClick={() => setForm({ open: true, budget: null })}><Plus size={18} /><span>Novo orçamento</span></button>}>
      {loading && !data ? <Spinner /> : budgets.length === 0 ? (
        <div className="card">
          <EmptyState icon={PiggyBank} title="Nenhum orçamento ainda" action={<button type="button" className="btn btn--primary" onClick={() => setForm({ open: true, budget: null })}>Criar orçamento</button>}>
            Defina limites de gasto por categoria. Avisamos quando você chegar a 80% e quando passar do limite.
          </EmptyState>
        </div>
      ) : (
        <div className="stack" style={{ gap: 20 }}>
          <div className="toolbar" style={{ marginBottom: 0 }}>
            <select className="select" value={selected?.id} onChange={(e) => setSelectedId(Number(e.target.value))} aria-label="Mês do orçamento">
              {budgets.map((b) => <option key={b.id} value={b.id}>{MONTHS[b.month - 1]} {b.year}</option>)}
            </select>
            <button type="button" className="btn btn--secondary btn--sm" onClick={() => setForm({ open: true, budget: selected })}><Pencil size={15} /> Editar limites</button>
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => setRemoving(selected)}><Trash2 size={15} /> Excluir</button>
          </div>

          <div className="grid grid--3">
            <div className="card kpi"><span className="kpi__label">Limite total</span><span className="kpi__value">{formatMoney(selected.total_limit)}</span></div>
            <div className="card kpi"><span className="kpi__label">Gasto (despesas pagas)</span><span className="kpi__value text-expense">{formatMoney(selected.total_spent)}</span></div>
            <div className="card kpi">
              <span className="kpi__label">Disponível</span>
              <span className={`kpi__value ${selected.total_remaining < 0 ? 'text-expense' : 'text-income'}`}>{formatMoney(selected.total_remaining)}</span>
              <Progress value={selected.percent} />
            </div>
          </div>

          <div className="card card--flush">
            <div className="card__header"><h3 className="card__title">Por categoria</h3><span className="subtle">{selected.percent.toFixed(0)}% consumido</span></div>
            <div className="list list--padded">
              {selected.items.map((i) => (
                <div key={i.id} className="list-item" style={{ alignItems: 'flex-start' }}>
                  <CategoryIcon icon={i.category?.icon} color={i.category?.color} size="sm" />
                  <div className="grow stack stack--sm">
                    <div className="row row--between row--wrap" style={{ gap: 6 }}>
                      <span className="list-item__title">{i.category?.name}</span>
                      {ALERT[i.alert] && <span className={`badge ${ALERT[i.alert].cls}`}><TriangleAlert size={12} />{ALERT[i.alert].label}</span>}
                    </div>
                    <Progress value={i.percent} />
                    <div className="row row--between subtle">
                      <span>{formatMoney(i.spent)} de {formatMoney(i.limit_amount)}</span>
                      <span className={i.remaining < 0 ? 'text-expense' : ''}>{i.remaining < 0 ? `${formatMoney(-i.remaining)} acima` : `${formatMoney(i.remaining)} restantes`}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <BudgetForm open={form.open} budget={form.budget} onClose={() => setForm({ open: false, budget: null })}
        onSaved={(b) => { reload(); setSelectedId(b.id); }} />
      <ConfirmDialog open={!!removing} onClose={() => setRemoving(null)} danger title="Excluir orçamento" confirmLabel="Excluir"
        message={`O orçamento de ${removing ? `${MONTHS[removing.month - 1]} ${removing.year}` : ''} será excluído. Seus lançamentos não são afetados.`}
        onConfirm={async () => { await budgetApi.remove(removing.id); toast.success('Orçamento excluído.'); setSelectedId(null); reload(); }} />
    </Page>
  );
}

function BudgetForm({ open, budget, onClose, onSaved }) {
  const toast = useToast();
  const { period } = usePeriod();
  const [month, setMonth] = useState({ ...period });
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const { data: categories } = useAsync(() => (open ? categoryApi.list({ type: 'expense', status: 'active' }) : Promise.resolve([])), [open]);

  useEffect(() => {
    if (!open) return;
    setError('');
    setMonth(budget ? { month: budget.month, year: budget.year } : { ...period });
    setItems(budget ? budget.items.map((i) => ({ category_id: String(i.category_id), limit_amount: String(i.limit_amount).replace('.', ',') })) : [{ category_id: '', limit_amount: '' }]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, budget]);

  const update = (idx, key, value) => setItems((list) => list.map((it, i) => (i === idx ? { ...it, [key]: value } : it)));
  const used = new Set(items.map((i) => i.category_id));

  const submit = async (e) => {
    e.preventDefault();
    const parsed = items.filter((i) => i.category_id).map((i) => ({ category_id: Number(i.category_id), limit_amount: parseMoneyInput(i.limit_amount) }));
    if (!parsed.length) return setError('Adicione ao menos uma categoria.');
    if (parsed.some((i) => !(i.limit_amount > 0))) return setError('Todos os limites devem ser maiores que zero.');
    setSaving(true);
    try {
      const saved = budget ? await budgetApi.update(budget.id, { items: parsed }) : await budgetApi.create({ ...month, items: parsed });
      toast.success('Orçamento salvo.');
      onSaved(saved);
      onClose();
    } catch (err) {
      setError(parseError(err).message);
    } finally {
      setSaving(false);
    }
    return undefined;
  };

  const years = [period.year - 1, period.year, period.year + 1];
  return (
    <Modal open={open} onClose={onClose} title={budget ? `Orçamento de ${MONTHS[budget.month - 1]} ${budget.year}` : 'Novo orçamento'} size="lg">
      <form onSubmit={submit} className="stack" noValidate>
        {!budget && (
          <div className="form-grid">
            <Field label="Mês">
              <select className="select" value={month.month} onChange={(e) => setMonth((m) => ({ ...m, month: Number(e.target.value) }))}>
                {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
              </select>
            </Field>
            <Field label="Ano">
              <select className="select" value={month.year} onChange={(e) => setMonth((m) => ({ ...m, year: Number(e.target.value) }))}>
                {years.map((y) => <option key={y} value={y}>{y}</option>)}
              </select>
            </Field>
          </div>
        )}
        <div className="field__label">Limites por categoria</div>
        {items.map((it, idx) => (
          <div key={idx} className="row" style={{ gap: 8 }}>
            <select className="select grow" value={it.category_id} onChange={(e) => update(idx, 'category_id', e.target.value)} aria-label="Categoria">
              <option value="">Categoria</option>
              {(categories || []).filter((c) => !used.has(String(c.id)) || String(c.id) === it.category_id).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <input className="input" style={{ width: 140 }} inputMode="decimal" placeholder="R$ 0,00" value={it.limit_amount} onChange={(e) => update(idx, 'limit_amount', e.target.value)} aria-label="Limite" />
            <button type="button" className="icon-btn icon-btn--sm" onClick={() => setItems((l) => l.filter((_, i) => i !== idx))} aria-label="Remover" disabled={items.length === 1}><X size={16} /></button>
          </div>
        ))}
        <button type="button" className="btn btn--soft btn--sm" style={{ alignSelf: 'flex-start' }} onClick={() => setItems((l) => [...l, { category_id: '', limit_amount: '' }])}><Plus size={15} /> Adicionar categoria</button>
        {error && <div className="alert alert--danger">{error}</div>}
        <div className="form-actions">
          <button type="button" className="btn btn--secondary" onClick={onClose}>Cancelar</button>
          <button className="btn btn--primary" disabled={saving}>{saving ? 'Salvando...' : 'Salvar'}</button>
        </div>
      </form>
    </Modal>
  );
}
