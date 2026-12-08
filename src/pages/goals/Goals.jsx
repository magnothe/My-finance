import { useEffect, useState } from 'react';
import { Plus, Target, Pencil, Archive, History, CircleCheck, RotateCcw } from 'lucide-react';
import Page from '../../layouts/Page';
import { ConfirmDialog, EmptyState, Field, Modal, Progress, Segmented, Spinner } from '../../components/ui';
import { useToast } from '../../contexts/ToastContext';
import { useAsync } from '../../hooks/useAsync';
import { goalApi } from '../../services/endpoints';
import { parseError } from '../../services/api';
import { formatDate, formatMoney, parseMoneyInput, todayIso } from '../../utils/format';
import { PALETTE } from '../../utils/icons';

const STATUS_LABEL = { active: 'Em andamento', completed: 'Concluída', archived: 'Arquivada' };

export default function Goals() {
  const toast = useToast();
  const [status, setStatus] = useState('active');
  const { data, loading, reload } = useAsync(() => goalApi.list({ status }), [status]);
  const [form, setForm] = useState({ open: false, goal: null });
  const [contrib, setContrib] = useState(null);
  const [history, setHistory] = useState(null);
  const [archiving, setArchiving] = useState(null);

  return (
    <Page title="Metas financeiras" actions={<button type="button" className="btn btn--primary" onClick={() => setForm({ open: true, goal: null })}><Plus size={18} /><span>Nova meta</span></button>}>
      <div className="toolbar">
        <Segmented value={status} onChange={setStatus} options={[
          { value: 'active', label: 'Em andamento' }, { value: 'completed', label: 'Concluídas' }, { value: 'archived', label: 'Arquivadas' },
        ]} />
      </div>

      {loading && !data ? <Spinner /> : !data?.length ? (
        <div className="card">
          <EmptyState icon={Target} title="Nenhuma meta aqui" action={status === 'active' && <button type="button" className="btn btn--primary" onClick={() => setForm({ open: true, goal: null })}>Criar meta</button>}>
            Defina objetivos como uma viagem, um notebook ou a reserva de emergência e acompanhe a evolução.
          </EmptyState>
        </div>
      ) : (
        <div className="grid grid--3">
          {data.map((g) => {
            const color = g.color || '#7C3AED';
            return (
              <div key={g.id} className="card stack" style={{ gap: 14 }}>
                <div className="row row--between">
                  <span className="cat-icon" style={{ background: `${color}1f`, color }}>{g.status === 'completed' ? <CircleCheck size={20} /> : <Target size={20} />}</span>
                  <span className={`badge ${g.status === 'completed' ? 'badge--success' : g.status === 'archived' ? 'badge--muted' : 'badge--primary'}`}>{STATUS_LABEL[g.status]}</span>
                </div>
                <div>
                  <h3 style={{ fontSize: 17 }}>{g.name}</h3>
                  {g.description && <p className="subtle">{g.description}</p>}
                </div>
                <div>
                  <div className="row row--between" style={{ marginBottom: 6 }}>
                    <strong style={{ fontSize: 20 }}>{formatMoney(g.accumulated_amount)}</strong>
                    <span className="subtle">{g.progress_display.toFixed(0)}%</span>
                  </div>
                  <Progress value={g.progress_display} tone={g.progress >= 100 ? 'success' : ''} />
                  <div className="row row--between subtle" style={{ marginTop: 6 }}>
                    <span>Meta: {formatMoney(g.target_amount)}</span>
                    {g.deadline && <span>Até {formatDate(g.deadline, { month: 'short', year: 'numeric' })}</span>}
                  </div>
                </div>
                <div className="row" style={{ gap: 6 }}>
                  {g.status !== 'archived' && <button type="button" className="btn btn--soft btn--sm grow" onClick={() => setContrib(g)}>Aporte / retirada</button>}
                  <button type="button" className="icon-btn icon-btn--sm" title="Histórico" onClick={() => setHistory(g)}><History size={16} /></button>
                  <button type="button" className="icon-btn icon-btn--sm" title="Editar" onClick={() => setForm({ open: true, goal: g })}><Pencil size={16} /></button>
                  {g.status === 'archived'
                    ? <button type="button" className="icon-btn icon-btn--sm" title="Reativar" onClick={async () => { await goalApi.update(g.id, { status: 'active' }); toast.success('Meta reativada.'); reload(); }}><RotateCcw size={16} /></button>
                    : <button type="button" className="icon-btn icon-btn--sm" title="Arquivar" onClick={() => setArchiving(g)}><Archive size={16} /></button>}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <GoalForm open={form.open} goal={form.goal} onClose={() => setForm({ open: false, goal: null })} onSaved={reload} />
      <ContributionForm goal={contrib} onClose={() => setContrib(null)} onSaved={reload} />
      <HistoryModal goal={history} onClose={() => setHistory(null)} />
      <ConfirmDialog
        open={!!archiving}
        onClose={() => setArchiving(null)}
        title="Arquivar meta"
        confirmLabel="Arquivar"
        message={`"${archiving?.name}" será arquivada. O histórico de aportes é preservado.`}
        onConfirm={async () => { await goalApi.archive(archiving.id); toast.success('Meta arquivada.'); reload(); }}
      />
    </Page>
  );
}

function GoalForm({ open, goal, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState({});
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setForm(goal
      ? { name: goal.name, description: goal.description || '', target_amount: String(goal.target_amount).replace('.', ','), deadline: goal.deadline || '', color: goal.color || PALETTE[0] }
      : { name: '', description: '', target_amount: '', deadline: '', color: PALETTE[0] });
  }, [open, goal]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const submit = async (e) => {
    e.preventDefault();
    const target = parseMoneyInput(form.target_amount);
    const local = {};
    if (!form.name.trim()) local.name = 'Informe o nome';
    if (!(target > 0)) local.target_amount = 'O valor desejado deve ser maior que zero';
    if (Object.keys(local).length) return setErrors(local);
    setSaving(true);
    try {
      const body = { name: form.name.trim(), description: form.description || null, target_amount: target, deadline: form.deadline || null, color: form.color };
      if (goal) await goalApi.update(goal.id, body); else await goalApi.create(body);
      toast.success(goal ? 'Meta atualizada.' : 'Meta criada.');
      onSaved();
      onClose();
    } catch (err) {
      const p = parseError(err);
      setErrors(p.fields);
      toast.error(p.message);
    } finally {
      setSaving(false);
    }
    return undefined;
  };

  return (
    <Modal open={open} onClose={onClose} title={goal ? 'Editar meta' : 'Nova meta'}>
      <form onSubmit={submit} noValidate>
        <div className="form-grid">
          <Field label="Nome" error={errors.name} className="full"><input className="input" value={form.name || ''} onChange={set('name')} placeholder="Ex.: Viagem de férias" autoFocus /></Field>
          <Field label="Valor desejado (R$)" error={errors.target_amount}><input className="input" inputMode="decimal" value={form.target_amount || ''} onChange={set('target_amount')} placeholder="0,00" /></Field>
          <Field label="Data limite (opcional)"><input type="date" className="input" value={form.deadline || ''} min={todayIso()} onChange={set('deadline')} /></Field>
          <Field label="Descrição" className="full"><textarea className="textarea" rows={2} value={form.description || ''} onChange={set('description')} /></Field>
          <Field label="Cor" className="full">
            <div className="swatches">
              {PALETTE.map((c) => <button key={c} type="button" className={`swatch ${form.color === c ? 'active' : ''}`} style={{ background: c }} onClick={() => setForm((f) => ({ ...f, color: c }))} aria-label={c} />)}
            </div>
          </Field>
        </div>
        <div className="form-actions">
          <button type="button" className="btn btn--secondary" onClick={onClose}>Cancelar</button>
          <button className="btn btn--primary" disabled={saving}>{saving ? 'Salvando...' : 'Salvar'}</button>
        </div>
      </form>
    </Modal>
  );
}

function ContributionForm({ goal, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState({ type: 'deposit', amount: '', movement_date: todayIso(), description: '' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  useEffect(() => { if (goal) { setForm({ type: 'deposit', amount: '', movement_date: todayIso(), description: '' }); setError(''); } }, [goal]);
  if (!goal) return null;

  const submit = async (e) => {
    e.preventDefault();
    const amount = parseMoneyInput(form.amount);
    if (!(amount > 0)) return setError('Informe um valor maior que zero');
    setSaving(true);
    try {
      const updated = await goalApi.contribute(goal.id, { ...form, amount, description: form.description || null });
      toast.success(updated.status === 'completed' ? '🎉 Meta atingida!' : 'Movimentação registrada.');
      onSaved();
      onClose();
    } catch (err) {
      setError(parseError(err).message);
    } finally {
      setSaving(false);
    }
    return undefined;
  };

  return (
    <Modal open onClose={onClose} title={goal.name} size="sm">
      <form onSubmit={submit} className="stack" noValidate>
        <Segmented block value={form.type} onChange={(type) => setForm((f) => ({ ...f, type }))} options={[
          { value: 'deposit', label: 'Aporte', className: 'is-income' }, { value: 'withdraw', label: 'Retirada', className: 'is-expense' },
        ]} />
        <p className="subtle">Acumulado: {formatMoney(goal.accumulated_amount)} de {formatMoney(goal.target_amount)}</p>
        <Field label="Valor (R$)" error={error}><input className="input" inputMode="decimal" value={form.amount} onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))} autoFocus /></Field>
        <Field label="Data"><input type="date" className="input" value={form.movement_date} onChange={(e) => setForm((f) => ({ ...f, movement_date: e.target.value }))} /></Field>
        <Field label="Descrição (opcional)"><input className="input" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} /></Field>
        <div className="form-actions">
          <button type="button" className="btn btn--secondary" onClick={onClose}>Cancelar</button>
          <button className="btn btn--primary" disabled={saving}>{saving ? 'Salvando...' : 'Confirmar'}</button>
        </div>
      </form>
    </Modal>
  );
}

function HistoryModal({ goal, onClose }) {
  const { data, loading } = useAsync(() => (goal ? goalApi.history(goal.id) : Promise.resolve(null)), [goal?.id]);
  if (!goal) return null;
  return (
    <Modal open onClose={onClose} title={`Histórico · ${goal.name}`}>
      {loading ? <Spinner /> : !data?.length ? <EmptyState icon={History} title="Sem movimentações" /> : (
        <div className="list">
          {data.map((c) => (
            <div key={c.id} className="list-item">
              <div className="grow">
                <div className="list-item__title">{c.type === 'deposit' ? 'Aporte' : 'Retirada'}</div>
                <div className="list-item__meta">{formatDate(c.movement_date)}{c.description ? ` · ${c.description}` : ''}</div>
              </div>
              <div className={`list-item__amount ${c.type === 'deposit' ? 'text-income' : 'text-expense'}`}>{c.type === 'deposit' ? '+ ' : '− '}{formatMoney(c.amount)}</div>
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
}
