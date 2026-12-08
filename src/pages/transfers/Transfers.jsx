import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDownUp, Check, ChevronDown, ArrowLeftRight, Ban } from 'lucide-react';
import Page from '../../layouts/Page';
import { AccountIcon, ConfirmDialog, EmptyState, Field, Modal, Pagination, Spinner } from '../../components/ui';
import { useToast } from '../../contexts/ToastContext';
import { useAsync } from '../../hooks/useAsync';
import { accountApi, transferApi } from '../../services/endpoints';
import { parseError } from '../../services/api';
import { formatDate, formatMoney, parseMoneyInput, todayIso } from '../../utils/format';

function AccountPicker({ label, accounts, value, onChange }) {
  const selected = accounts.find((a) => String(a.id) === String(value));
  return (
    <div>
      <div className="field__label" style={{ marginBottom: 6 }}>{label}</div>
      <label className="account-select">
        {selected ? <AccountIcon type={selected.type} color={selected.color || '#6A1BF0'} size="sm" /> : <span className="cat-icon cat-icon--sm" style={{ background: 'var(--surface-3)' }} />}
        <div className="grow">
          <div style={{ fontWeight: 700 }}>{selected?.name || 'Selecione uma conta'}</div>
          {selected && <div className="subtle">Saldo: {formatMoney(selected.balance)}</div>}
        </div>
        <ChevronDown size={18} className="muted" />
        <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={label}>
          <option value="">Selecione</option>
          {accounts.map((a) => <option key={a.id} value={a.id}>{a.name} — {formatMoney(a.balance)}</option>)}
        </select>
      </label>
    </div>
  );
}

export default function Transfers() {
  const toast = useToast();
  const [page, setPage] = useState(1);
  const { data: accData, reload: reloadAccounts } = useAsync(() => accountApi.list({ status: 'active' }), []);
  const { data, loading, reload } = useAsync(() => transferApi.list({ page, limit: 10 }), [page]);
  const accounts = accData?.data || [];

  const [form, setForm] = useState({ source: '', destination: '', amount: '', date: todayIso(), description: '' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [cancelling, setCancelling] = useState(null);

  useEffect(() => {
    if (accounts.length >= 2 && !form.source) setForm((f) => ({ ...f, source: String(accounts[0].id), destination: String(accounts[1].id) }));
  }, [accounts, form.source]);

  const swap = () => setForm((f) => ({ ...f, source: f.destination, destination: f.source }));

  const submit = async (e) => {
    e.preventDefault();
    const amount = parseMoneyInput(form.amount);
    if (!form.source || !form.destination) return setError('Selecione as contas de origem e destino.');
    if (form.source === form.destination) return setError('A conta de destino deve ser diferente da origem.');
    if (!(amount > 0)) return setError('Informe um valor maior que zero.');
    setError('');
    setSaving(true);
    try {
      const transfer = await transferApi.create({
        source_account_id: Number(form.source),
        destination_account_id: Number(form.destination),
        amount,
        transfer_date: form.date,
        description: form.description || null,
      });
      setReceipt(transfer);
      setForm((f) => ({ ...f, amount: '', description: '' }));
      reload();
      reloadAccounts();
    } catch (err) {
      setError(parseError(err).message);
    } finally {
      setSaving(false);
    }
    return undefined;
  };

  return (
    <Page title="Transferências">
      <div className="grid grid--2" style={{ alignItems: 'start' }}>
        <form className="card transfer-panel" style={{ width: '100%' }} onSubmit={submit}>
          <h3 className="card__title" style={{ marginBottom: 16 }}>Transferir entre contas</h3>
          {accounts.length < 2 ? (
            <EmptyState icon={ArrowLeftRight} title="Você precisa de duas contas" action={<Link to="/app/contas" className="btn btn--primary btn--sm">Cadastrar conta</Link>}>
              Transferências movimentam dinheiro entre suas próprias contas.
            </EmptyState>
          ) : (
            <div className="stack">
              <AccountPicker label="De" accounts={accounts} value={form.source} onChange={(v) => setForm((f) => ({ ...f, source: v }))} />
              <button type="button" className="icon-btn swap-btn" onClick={swap} aria-label="Inverter contas"><ArrowDownUp size={18} /></button>
              <AccountPicker label="Para" accounts={accounts} value={form.destination} onChange={(v) => setForm((f) => ({ ...f, destination: v }))} />

              <div className="amount-display">
                <input
                  inputMode="decimal"
                  placeholder="R$ 0,00"
                  value={form.amount}
                  onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value.replace(/[^\d.,]/g, '') }))}
                  aria-label="Valor da transferência"
                />
                <div className="amount-display__hint">Transferências não contam como receita nem despesa</div>
              </div>

              <div className="form-grid">
                <Field label="Data"><input type="date" className="input" value={form.date} onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))} /></Field>
                <Field label="Descrição (opcional)"><input className="input" value={form.description} maxLength={160} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} /></Field>
              </div>
              {error && <div className="alert alert--danger">{error}</div>}
              <button className="btn btn--primary btn--lg btn--block" disabled={saving}>{saving ? 'Transferindo...' : 'Continuar'}</button>
            </div>
          )}
        </form>

        <div className="card card--flush">
          <div className="card__header"><h3 className="card__title">Histórico</h3></div>
          {loading && !data ? <Spinner /> : !data?.data.length ? (
            <EmptyState icon={ArrowLeftRight} title="Nenhuma transferência" />
          ) : (
            <>
              <div className="list list--padded">
                {data.data.map((t) => (
                  <div key={t.id} className="list-item" style={{ opacity: t.status === 'cancelled' ? 0.55 : 1 }}>
                    <span className="cat-icon cat-icon--sm" style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}><ArrowLeftRight size={17} /></span>
                    <div className="grow">
                      <div className="list-item__title ellipsis">{t.sourceAccount?.name} → {t.destinationAccount?.name}</div>
                      <div className="list-item__meta">
                        {formatDate(t.transfer_date)} · Ref. {t.reference}
                        {t.status === 'cancelled' && <span className="badge badge--muted">Cancelada</span>}
                      </div>
                    </div>
                    <div className="list-item__amount">{formatMoney(t.amount)}</div>
                    {t.status === 'completed' && (
                      <button type="button" className="icon-btn icon-btn--ghost" title="Cancelar transferência" onClick={() => setCancelling(t)}><Ban size={16} /></button>
                    )}
                  </div>
                ))}
              </div>
              <Pagination meta={data.meta} onPage={setPage} />
            </>
          )}
        </div>
      </div>

      {/* Comprovante (tela "Receipt" da referência) */}
      <Modal open={!!receipt} onClose={() => setReceipt(null)} size="sm" title="Comprovante">
        {receipt && (
          <div className="receipt">
            <div className="receipt__check"><Check size={30} strokeWidth={3} /></div>
            <h3 style={{ fontSize: 18 }}>Transferência realizada!</h3>
            <p className="subtle">O valor já foi movimentado entre suas contas.</p>
            <dl className="receipt__rows">
              <div><dt>Valor</dt><dd>{formatMoney(receipt.amount)}</dd></div>
              <div><dt>De</dt><dd>{receipt.sourceAccount?.name}</dd></div>
              <div><dt>Para</dt><dd>{receipt.destinationAccount?.name}</dd></div>
              <div><dt>Data</dt><dd>{formatDate(receipt.transfer_date)}</dd></div>
              <div><dt>Nº de referência</dt><dd>{receipt.reference}</dd></div>
            </dl>
            <button type="button" className="btn btn--primary btn--lg btn--block" style={{ marginTop: 22 }} onClick={() => setReceipt(null)}>Concluir</button>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!cancelling}
        onClose={() => setCancelling(null)}
        danger
        title="Cancelar transferência"
        confirmLabel="Cancelar transferência"
        message={`Os ${formatMoney(cancelling?.amount)} voltarão para ${cancelling?.sourceAccount?.name}. O histórico é mantido.`}
        onConfirm={async () => {
          try { await transferApi.cancel(cancelling.id); toast.success('Transferência cancelada.'); reload(); reloadAccounts(); } catch (err) { toast.error(parseError(err).message); throw err; }
        }}
      />
    </Page>
  );
}
