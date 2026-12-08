import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Search, Receipt } from 'lucide-react';
import Page from '../../layouts/Page';
import { useDataChanged } from '../../layouts/AppLayout';
import { ConfirmDialog, EmptyState, Modal, MonthPicker, Pagination, Segmented, Spinner, Field } from '../../components/ui';
import TransactionForm from '../../components/TransactionForm';
import TransactionItem from '../../components/TransactionItem';
import { usePeriod } from '../../contexts/PeriodContext';
import { useToast } from '../../contexts/ToastContext';
import { useAsync } from '../../hooks/useAsync';
import { accountApi, categoryApi, transactionApi } from '../../services/endpoints';
import { parseError } from '../../services/api';
import { formatMoney, monthBounds, todayIso } from '../../utils/format';

const TITLES = { income: 'Receitas', expense: 'Despesas', undefined: 'Histórico de lançamentos' };

export default function Transactions({ type }) {
  const toast = useToast();
  const { period, shift } = usePeriod();
  const [params, setParams] = useSearchParams();
  const [filters, setFilters] = useState({ status: params.get('status') || '', category_id: '', account_id: '', search: '' });
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [form, setForm] = useState({ open: false, tx: null });
  const [settling, setSettling] = useState(null);
  const [removing, setRemoving] = useState(null);
  const [allPeriods, setAllPeriods] = useState(params.get('status') === 'pending');

  // Reinicia filtros quando troca de Receitas <-> Despesas
  useEffect(() => {
    setFilters({ status: params.get('status') || '', category_id: '', account_id: '', search: '' });
    setPage(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type]);

  useEffect(() => {
    const t = setTimeout(() => { setFilters((f) => ({ ...f, search })); setPage(1); }, 350);
    return () => clearTimeout(t);
  }, [search]);

  const { data: options } = useAsync(async () => {
    const [accounts, categories] = await Promise.all([accountApi.list({ status: 'all' }), categoryApi.list({ status: 'all' })]);
    return { accounts: accounts.data, categories };
  }, []);

  const query = useMemo(() => {
    const q = { page, limit: 15, ...(allPeriods ? {} : monthBounds(period)) };
    if (type) q.type = type;
    Object.entries(filters).forEach(([k, v]) => { if (v) q[k] = v; });
    if (filters.status === 'pending' || filters.status === 'overdue') q.sort = 'date_asc';
    return q;
  }, [page, period, type, filters, allPeriods]);

  const { data, loading, reload } = useAsync(() => transactionApi.list(query), [JSON.stringify(query)]);
  useDataChanged(useCallback(() => { reload(); }, [reload]));

  const setFilter = (k) => (e) => {
    setFilters((f) => ({ ...f, [k]: e.target.value }));
    setPage(1);
    if (k === 'status') setParams(e.target.value ? { status: e.target.value } : {});
  };

  const categories = (options?.categories || []).filter((c) => !type || c.type === type);
  const statusOptions = type === 'income'
    ? [['pending', 'Pendentes'], ['received', 'Recebidas'], ['cancelled', 'Canceladas']]
    : type === 'expense'
      ? [['pending', 'Pendentes'], ['overdue', 'Vencidas'], ['paid', 'Pagas'], ['cancelled', 'Canceladas']]
      : [['pending', 'Pendentes'], ['overdue', 'Vencidas'], ['paid', 'Pagas'], ['received', 'Recebidas'], ['cancelled', 'Canceladas']];

  const remove = async () => {
    const tx = removing;
    const res = await transactionApi.remove(tx.id).catch((err) => { toast.error(parseError(err).message); throw err; });
    toast.success(res.message);
    reload();
  };

  const totals = data?.meta?.totals;

  return (
    <Page
      title={TITLES[type]}
      actions={(
        <button type="button" className="btn btn--primary" onClick={() => setForm({ open: true, tx: null })}>
          <Plus size={18} /><span>{type === 'income' ? 'Nova receita' : type === 'expense' ? 'Nova despesa' : 'Novo lançamento'}</span>
        </button>
      )}
    >
      <div className="toolbar">
        {!allPeriods && <MonthPicker period={period} onShift={(d) => { shift(d); setPage(1); }} />}
        <Segmented
          value={allPeriods ? 'all' : 'month'}
          onChange={(v) => { setAllPeriods(v === 'all'); setPage(1); }}
          options={[{ value: 'month', label: 'Mês' }, { value: 'all', label: 'Todo período' }]}
        />
        <div className="input-icon">
          <Search size={17} />
          <input className="input" placeholder="Buscar descrição..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="select" value={filters.status} onChange={setFilter('status')} aria-label="Status">
          <option value="">Todos os status</option>
          {statusOptions.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <select className="select" value={filters.category_id} onChange={setFilter('category_id')} aria-label="Categoria">
          <option value="">Todas as categorias</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}{!type ? ` (${c.type === 'income' ? 'receita' : 'despesa'})` : ''}</option>)}
        </select>
        <select className="select" value={filters.account_id} onChange={setFilter('account_id')} aria-label="Conta">
          <option value="">Todas as contas</option>
          {(options?.accounts || []).map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
      </div>

      {totals && (
        <div className="grid grid--3" style={{ marginBottom: 18 }}>
          {type !== 'expense' && (
            <div className="card kpi"><span className="kpi__label">Total de receitas</span><span className="kpi__value text-income">{formatMoney(totals.income)}</span></div>
          )}
          {type !== 'income' && (
            <div className="card kpi"><span className="kpi__label">Total de despesas</span><span className="kpi__value text-expense">{formatMoney(totals.expense)}</span></div>
          )}
          <div className="card kpi"><span className="kpi__label">Lançamentos</span><span className="kpi__value">{data.meta.total}</span></div>
        </div>
      )}

      <div className="card card--flush">
        {loading && !data ? <Spinner /> : data?.data.length === 0 ? (
          <EmptyState icon={Receipt} title="Nenhum lançamento encontrado"
            action={<button type="button" className="btn btn--primary btn--sm" onClick={() => setForm({ open: true, tx: null })}>Adicionar</button>}>
            Ajuste os filtros ou cadastre um novo lançamento.
          </EmptyState>
        ) : (
          <>
            <div className="list list--padded">
              {data?.data.map((tx) => (
                <TransactionItem
                  key={tx.id}
                  tx={tx}
                  onSettle={(t) => setSettling(t)}
                  onEdit={(t) => setForm({ open: true, tx: t })}
                  onDelete={(t) => setRemoving(t)}
                />
              ))}
            </div>
            <Pagination meta={data?.meta} onPage={setPage} />
          </>
        )}
      </div>

      <TransactionForm open={form.open} transaction={form.tx} defaultType={type || 'expense'} onClose={() => setForm({ open: false, tx: null })} onSaved={reload} />
      <SettleModal tx={settling} onClose={() => setSettling(null)} onDone={reload} />
      <ConfirmDialog
        open={!!removing}
        onClose={() => setRemoving(null)}
        danger
        title={removing?.status === 'pending' ? 'Excluir lançamento' : 'Cancelar lançamento'}
        confirmLabel={removing?.status === 'pending' ? 'Excluir' : 'Cancelar e estornar'}
        message={removing?.status === 'pending'
          ? `"${removing?.description}" será excluído. Como está pendente, o saldo não é afetado.`
          : `"${removing?.description}" já foi efetivado. Ele será cancelado e o valor de ${formatMoney(removing?.amount)} será estornado na conta, mantendo o histórico.`}
        onConfirm={remove}
      />
    </Page>
  );
}

function SettleModal({ tx, onClose, onDone }) {
  const toast = useToast();
  const [date, setDate] = useState(todayIso());
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (tx) setDate(todayIso()); }, [tx]);
  if (!tx) return null;
  const income = tx.type === 'income';

  const confirm = async () => {
    setBusy(true);
    try {
      await (income ? transactionApi.receive(tx.id, { payment_date: date }) : transactionApi.pay(tx.id, { payment_date: date }));
      toast.success(income ? 'Recebimento registrado.' : 'Pagamento registrado.');
      onDone();
      onClose();
    } catch (err) {
      toast.error(parseError(err).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open onClose={onClose} title={income ? 'Registrar recebimento' : 'Registrar pagamento'} size="sm">
      <div className="stack">
        <div className="card" style={{ background: 'var(--surface-2)', textAlign: 'center' }}>
          <div className="muted">{tx.description}</div>
          <div style={{ fontSize: 28, fontWeight: 800 }} className={income ? 'text-income' : 'text-expense'}>{formatMoney(tx.amount)}</div>
          <div className="subtle">{tx.account?.name}</div>
        </div>
        <Field label={income ? 'Data do recebimento' : 'Data do pagamento'}>
          <input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <div className="form-actions" style={{ marginTop: 0 }}>
          <button type="button" className="btn btn--secondary" onClick={onClose}>Cancelar</button>
          <button type="button" className="btn btn--primary" onClick={confirm} disabled={busy}>{busy ? 'Salvando...' : 'Confirmar'}</button>
        </div>
      </div>
    </Modal>
  );
}
