import { useEffect, useState } from 'react';
import { Plus, Repeat, Pencil, Pause, Play, CircleStop, CalendarClock } from 'lucide-react';
import Page from '../../layouts/Page';
import { CategoryIcon, ConfirmDialog, EmptyState, Field, Modal, Segmented, Spinner, StatusBadge } from '../../components/ui';
import { useToast } from '../../contexts/ToastContext';
import { useAsync } from '../../hooks/useAsync';
import { accountApi, categoryApi, recurrenceApi } from '../../services/endpoints';
import { parseError } from '../../services/api';
import { FREQUENCIES, formatDate, formatMoney, parseMoneyInput, todayIso } from '../../utils/format';

const STATUS = { active: ['Ativa', 'success'], paused: ['Pausada', 'warning'], ended: ['Encerrada', 'muted'] };

export default function Recurrences() {
  const toast = useToast();
  const [status, setStatus] = useState('active');
  const { data, loading, reload } = useAsync(() => recurrenceApi.list({ status }), [status]);
  const [form, setForm] = useState({ open: false, rec: null });
  const [viewing, setViewing] = useState(null);
  const [ending, setEnding] = useState(null);

  const act = async (fn, msg) => {
    try { await fn(); toast.success(msg); reload(); } catch (err) { toast.error(parseError(err).message); }
  };
  const monthlyTotal = (data || []).filter((r) => r.status === 'active').reduce((s, r) => {
    const factor = { weekly: 52 / 12, monthly: 1, bimonthly: 1 / 2, quarterly: 1 / 3, semiannual: 1 / 6, annual: 1 / 12 }[r.frequency];
    return s + r.amount * factor;
  }, 0);

  return (
    <Page title="Despesas recorrentes" actions={<button type="button" className="btn btn--primary" onClick={() => setForm({ open: true, rec: null })}><Plus size={18} /><span>Nova recorrência</span></button>}>
      <div className="toolbar">
        <Segmented value={status} onChange={setStatus} options={[
          { value: 'active', label: 'Ativas' }, { value: 'paused', label: 'Pausadas' }, { value: 'ended', label: 'Encerradas' }, { value: 'all', label: 'Todas' },
        ]} />
        {status === 'active' && data?.length > 0 && <span className="subtle">≈ {formatMoney(monthlyTotal)} por mês</span>}
      </div>

      <div className="card card--flush">
        {loading && !data ? <Spinner /> : !data?.length ? (
          <EmptyState icon={Repeat} title="Nenhuma recorrência" action={status === 'active' && <button type="button" className="btn btn--primary btn--sm" onClick={() => setForm({ open: true, rec: null })}>Cadastrar</button>}>
            Aluguel, internet, academia, streaming... cadastre uma vez e as despesas são geradas automaticamente.
          </EmptyState>
        ) : (
          <div className="list list--padded">
            {data.map((r) => {
              const [label, tone] = STATUS[r.status];
              return (
                <div key={r.id} className="list-item">
                  <CategoryIcon icon={r.category?.icon} color={r.category?.color} size="sm" />
                  <div className="grow">
                    <div className="list-item__title ellipsis">{r.description}</div>
                    <div className="list-item__meta">
                      <span>{FREQUENCIES[r.frequency]}</span>
                      <span>· {r.next_occurrence ? `próxima ${formatDate(r.next_occurrence, { day: '2-digit', month: 'short' })}` : 'sem próximas'}</span>
                      <span className={`badge badge--${tone}`}>{label}</span>
                    </div>
                  </div>
                  <div className="list-item__amount">{formatMoney(r.amount)}</div>
                  <div className="list-item__actions">
                    <button type="button" className="icon-btn icon-btn--ghost" title="Próximas e histórico" onClick={() => setViewing(r)}><CalendarClock size={16} /></button>
                    {r.status !== 'ended' && <button type="button" className="icon-btn icon-btn--ghost" title="Editar" onClick={() => setForm({ open: true, rec: r })}><Pencil size={16} /></button>}
                    {r.status === 'active' && <button type="button" className="icon-btn icon-btn--ghost" title="Pausar" onClick={() => act(() => recurrenceApi.pause(r.id), 'Recorrência pausada.')}><Pause size={16} /></button>}
                    {r.status === 'paused' && <button type="button" className="icon-btn icon-btn--ghost" title="Retomar" onClick={() => act(() => recurrenceApi.resume(r.id), 'Recorrência retomada.')}><Play size={16} /></button>}
                    {r.status !== 'ended' && <button type="button" className="icon-btn icon-btn--ghost" title="Encerrar" onClick={() => setEnding(r)}><CircleStop size={16} /></button>}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <RecurrenceForm open={form.open} rec={form.rec} onClose={() => setForm({ open: false, rec: null })} onSaved={reload} />
      <DetailModal rec={viewing} onClose={() => setViewing(null)} />
      <ConfirmDialog
        open={!!ending}
        onClose={() => setEnding(null)}
        danger
        title="Encerrar recorrência"
        confirmLabel="Encerrar"
        message={`"${ending?.description}" deixará de gerar despesas. Lançamentos futuros ainda pendentes serão removidos; o histórico pago é mantido.`}
        onConfirm={async () => {
          try { const r = await recurrenceApi.end(ending.id); toast.success(r.message); reload(); } catch (err) { toast.error(parseError(err).message); throw err; }
        }}
      />
    </Page>
  );
}

function RecurrenceForm({ open, rec, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState({});
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const { data: options } = useAsync(async () => {
    if (!open) return null;
    const [acc, cats] = await Promise.all([accountApi.list({ status: 'active' }), categoryApi.list({ type: 'expense', status: 'active' })]);
    return { accounts: acc.data, categories: cats };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setForm(rec ? {
      description: rec.description, amount: String(rec.amount).replace('.', ','), category_id: String(rec.category_id), account_id: String(rec.account_id),
      frequency: rec.frequency, start_date: rec.start_date, end_date: rec.end_date || '', due_day: rec.due_day ? String(rec.due_day) : '', apply_to: 'future',
    } : { description: '', amount: '', category_id: '', account_id: '', frequency: 'monthly', start_date: todayIso(), end_date: '', due_day: String(new Date().getDate()), apply_to: 'future' });
  }, [open, rec]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const editing = !!rec;

  const submit = async (e) => {
    e.preventDefault();
    const amount = parseMoneyInput(form.amount);
    const local = {};
    if (!form.description.trim()) local.description = 'Informe a descrição';
    if (!(amount > 0)) local.amount = 'O valor deve ser maior que zero';
    if (!form.category_id) local.category_id = 'Selecione a categoria';
    if (!form.account_id) local.account_id = 'Selecione a conta';
    if (form.end_date && form.end_date < form.start_date) local.end_date = 'Deve ser após a data inicial';
    if (Object.keys(local).length) { setErrors(local); return; }
    setSaving(true);
    try {
      const common = { description: form.description.trim(), amount, category_id: Number(form.category_id), account_id: Number(form.account_id), end_date: form.end_date || null };
      const dueDay = form.frequency !== 'weekly' && form.due_day ? Number(form.due_day) : undefined;
      if (editing) await recurrenceApi.update(rec.id, { ...common, ...(dueDay ? { due_day: dueDay } : {}), apply_to: form.apply_to });
      else await recurrenceApi.create({ ...common, frequency: form.frequency, start_date: form.start_date, due_day: dueDay || null });
      toast.success(editing ? 'Recorrência atualizada.' : 'Recorrência criada. As despesas serão geradas automaticamente.');
      onSaved();
      onClose();
    } catch (err) {
      const p = parseError(err);
      setErrors(p.fields);
      toast.error(p.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={editing ? 'Editar recorrência' : 'Nova despesa recorrente'}>
      <form onSubmit={submit} noValidate>
        <div className="form-grid">
          <Field label="Descrição" error={errors.description} className="full"><input className="input" value={form.description || ''} onChange={set('description')} placeholder="Ex.: Aluguel" autoFocus /></Field>
          <Field label="Valor (R$)" error={errors.amount}><input className="input" inputMode="decimal" value={form.amount || ''} onChange={set('amount')} placeholder="0,00" /></Field>
          <Field label="Frequência">
            <select className="select" value={form.frequency} onChange={set('frequency')} disabled={editing}>
              {Object.entries(FREQUENCIES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </Field>
          <Field label="Categoria" error={errors.category_id}>
            <select className="select" value={form.category_id || ''} onChange={set('category_id')}>
              <option value="">Selecione</option>
              {(options?.categories || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <Field label="Conta" error={errors.account_id}>
            <select className="select" value={form.account_id || ''} onChange={set('account_id')}>
              <option value="">Selecione</option>
              {(options?.accounts || []).map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </Field>
          <Field label="Data inicial"><input type="date" className="input" value={form.start_date || ''} onChange={set('start_date')} disabled={editing} /></Field>
          {form.frequency !== 'weekly' && (
            <Field label="Dia de vencimento" hint="Em meses mais curtos, usa o último dia">
              <select className="select" value={form.due_day || ''} onChange={set('due_day')}>
                {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </Field>
          )}
          <Field label="Data final (opcional)" error={errors.end_date}><input type="date" className="input" value={form.end_date || ''} onChange={set('end_date')} /></Field>
          {editing && (
            <Field label="Aplicar alterações a" className="full">
              <Segmented block value={form.apply_to} onChange={(v) => setForm((f) => ({ ...f, apply_to: v }))} options={[
                { value: 'future', label: 'Só às próximas' }, { value: 'future_and_pending', label: 'Próximas + pendentes já geradas' },
              ]} />
            </Field>
          )}
        </div>
        <div className="form-actions">
          <button type="button" className="btn btn--secondary" onClick={onClose}>Cancelar</button>
          <button className="btn btn--primary" disabled={saving}>{saving ? 'Salvando...' : 'Salvar'}</button>
        </div>
      </form>
    </Modal>
  );
}

function DetailModal({ rec, onClose }) {
  const { data, loading } = useAsync(() => (rec ? recurrenceApi.get(rec.id) : Promise.resolve(null)), [rec?.id]);
  if (!rec) return null;
  return (
    <Modal open onClose={onClose} title={rec.description}>
      {loading || !data ? <Spinner /> : (
        <div className="stack">
          <p className="subtle">{FREQUENCIES[data.frequency]} · {formatMoney(data.amount)} · {data.account?.name}{data.end_date ? ` · até ${formatDate(data.end_date)}` : ''}</p>
          {data.upcoming.length > 0 && (
            <div>
              <div className="field__label" style={{ marginBottom: 8 }}>Próximas ocorrências</div>
              <div className="row row--wrap" style={{ gap: 6 }}>
                {data.upcoming.map((d) => <span key={d} className="badge badge--primary">{formatDate(d, { day: '2-digit', month: 'short', year: '2-digit' })}</span>)}
              </div>
            </div>
          )}
          <div>
            <div className="field__label" style={{ marginBottom: 4 }}>Lançamentos gerados</div>
            {!data.history.length ? <p className="subtle">Nenhum ainda.</p> : (
              <div className="list">
                {data.history.map((h) => (
                  <div key={h.id} className="list-item">
                    <div className="grow">
                      <div className="list-item__title">{formatDate(h.competence_date)}</div>
                      {h.payment_date && <div className="list-item__meta">Paga em {formatDate(h.payment_date)}</div>}
                    </div>
                    <StatusBadge status={h.effective_status} />
                    <div className="list-item__amount">{formatMoney(h.amount)}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}
