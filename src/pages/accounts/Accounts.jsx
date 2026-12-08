import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, History, Wallet, RotateCcw } from 'lucide-react';
import Page from '../../layouts/Page';
import { ConfirmDialog, EmptyState, Field, Modal, Pagination, Spinner } from '../../components/ui';
import { useToast } from '../../contexts/ToastContext';
import { useAsync } from '../../hooks/useAsync';
import { accountApi } from '../../services/endpoints';
import { parseError } from '../../services/api';
import { ACCOUNT_TYPES, formatDate, formatMoney, parseMoneyInput } from '../../utils/format';
import { ACCOUNT_ICONS, PALETTE } from '../../utils/icons';

export default function Accounts() {
  const toast = useToast();
  const { data, loading, reload } = useAsync(() => accountApi.list({ status: 'all' }), []);
  const [form, setForm] = useState({ open: false, account: null });
  const [removing, setRemoving] = useState(null);
  const [history, setHistory] = useState(null);

  const accounts = data?.data || [];

  const reactivate = async (a) => {
    try { await accountApi.update(a.id, { status: 'active' }); toast.success('Conta reativada.'); reload(); } catch (err) { toast.error(parseError(err).message); }
  };

  return (
    <Page title="Contas" actions={<button type="button" className="btn btn--primary" onClick={() => setForm({ open: true, account: null })}><Plus size={18} /><span>Nova conta</span></button>}>
      {loading && !data ? <Spinner /> : (
        <div className="stack" style={{ gap: 20 }}>
          <div className="card row row--between row--wrap">
            <div>
              <div className="kpi__label">Saldo total (contas ativas)</div>
              <div style={{ fontSize: 30, fontWeight: 800 }}>{formatMoney(data?.total_balance)}</div>
            </div>
            <span className="badge badge--primary">{accounts.filter((a) => a.status === 'active').length} contas ativas</span>
          </div>

          {accounts.length === 0 ? (
            <div className="card">
              <EmptyState icon={Wallet} title="Cadastre sua primeira conta"
                action={<button type="button" className="btn btn--primary" onClick={() => setForm({ open: true, account: null })}>Nova conta</button>}>
                Conta corrente, poupança, carteira ou dinheiro em espécie — o saldo é calculado automaticamente.
              </EmptyState>
            </div>
          ) : (
            <div className="grid grid--3">
              {accounts.map((a) => {
                const color = a.color || '#6A1BF0';
                return (
                  <div key={a.id} className={`account-card ${a.status === 'inactive' ? 'account-card--inactive' : ''}`}
                    style={{ background: `linear-gradient(145deg, ${color}, color-mix(in srgb, ${color} 60%, #12062e))` }}>
                    <div className="row row--between">
                      <div className="row" style={{ gap: 10 }}>
                        <span style={{ width: 38, height: 38, borderRadius: 12, display: 'grid', placeItems: 'center', background: 'rgba(255,255,255,.18)' }}>
                          <AccountIconWhite type={a.type} />
                        </span>
                        <div>
                          <div style={{ fontWeight: 800 }}>{a.name}</div>
                          <div style={{ fontSize: 12, opacity: 0.8 }}>{ACCOUNT_TYPES[a.type]}{a.institution ? ` · ${a.institution}` : ''}</div>
                        </div>
                      </div>
                      {a.status === 'inactive' && <span className="badge" style={{ background: 'rgba(255,255,255,.2)', color: '#fff' }}>Inativa</span>}
                    </div>
                    <div>
                      <div style={{ fontSize: 12, opacity: 0.8 }}>Saldo atual</div>
                      <div className="account-card__balance">{formatMoney(a.balance)}</div>
                    </div>
                    <div className="row" style={{ gap: 6 }}>
                      <button type="button" className="icon-btn icon-btn--glass icon-btn--sm" title="Movimentações" onClick={() => setHistory(a)}><History size={16} /></button>
                      <button type="button" className="icon-btn icon-btn--glass icon-btn--sm" title="Editar" onClick={() => setForm({ open: true, account: a })}><Pencil size={16} /></button>
                      {a.status === 'active'
                        ? <button type="button" className="icon-btn icon-btn--glass icon-btn--sm" title="Excluir/desativar" onClick={() => setRemoving(a)}><Trash2 size={16} /></button>
                        : <button type="button" className="icon-btn icon-btn--glass icon-btn--sm" title="Reativar" onClick={() => reactivate(a)}><RotateCcw size={16} /></button>}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      <AccountForm open={form.open} account={form.account} onClose={() => setForm({ open: false, account: null })} onSaved={reload} />
      <MovementsModal account={history} onClose={() => setHistory(null)} />
      <ConfirmDialog
        open={!!removing}
        onClose={() => setRemoving(null)}
        danger
        title="Remover conta"
        confirmLabel="Remover"
        message={`Se "${removing?.name}" tiver movimentações, ela será apenas desativada para preservar o histórico. Caso contrário, será excluída.`}
        onConfirm={async () => {
          try { const r = await accountApi.remove(removing.id); toast.success(r.message); reload(); } catch (err) { toast.error(parseError(err).message); throw err; }
        }}
      />
    </Page>
  );
}

function AccountIconWhite({ type }) {
  const Icon = ACCOUNT_ICONS[type] || ACCOUNT_ICONS.other;
  return <Icon size={19} color="#fff" />;
}

function AccountForm({ open, account, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState({});
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setForm(account
      ? { name: account.name, type: account.type, institution: account.institution || '', initial_balance: String(account.initial_balance).replace('.', ','), color: account.color || PALETTE[0] }
      : { name: '', type: 'checking', institution: '', initial_balance: '', color: PALETTE[0] });
  }, [open, account]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    const initial = parseMoneyInput(form.initial_balance || '0');
    if (!form.name.trim()) return setErrors({ name: 'Informe o nome da conta' });
    if (Number.isNaN(initial)) return setErrors({ initial_balance: 'Valor inválido' });
    setSaving(true);
    try {
      const body = { name: form.name.trim(), type: form.type, institution: form.institution || null, initial_balance: initial, color: form.color };
      if (account) await accountApi.update(account.id, body); else await accountApi.create(body);
      toast.success(account ? 'Conta atualizada.' : 'Conta criada.');
      onSaved();
      onClose();
    } catch (err) {
      const { message, fields } = parseError(err);
      setErrors(fields);
      toast.error(message);
    } finally {
      setSaving(false);
    }
    return undefined;
  };

  return (
    <Modal open={open} onClose={onClose} title={account ? 'Editar conta' : 'Nova conta'}>
      <form onSubmit={submit} noValidate>
        <div className="form-grid">
          <Field label="Nome da conta" error={errors.name} className="full">
            <input className="input" value={form.name || ''} onChange={set('name')} placeholder="Ex.: Nubank, Carteira" autoFocus />
          </Field>
          <Field label="Tipo">
            <select className="select" value={form.type} onChange={set('type')}>
              {Object.entries(ACCOUNT_TYPES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </Field>
          <Field label="Banco / instituição (opcional)">
            <input className="input" value={form.institution || ''} onChange={set('institution')} />
          </Field>
          <Field label="Saldo inicial (R$)" error={errors.initial_balance} hint="Saldo da conta no momento do cadastro" className="full">
            <input className="input" inputMode="decimal" value={form.initial_balance || ''} onChange={set('initial_balance')} placeholder="0,00" />
          </Field>
          <Field label="Cor" className="full">
            <div className="swatches">
              {PALETTE.map((c) => (
                <button key={c} type="button" className={`swatch ${form.color === c ? 'active' : ''}`} style={{ background: c }} onClick={() => setForm((f) => ({ ...f, color: c }))} aria-label={c} />
              ))}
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

function MovementsModal({ account, onClose }) {
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [account]);
  const { data, loading } = useAsync(() => (account ? accountApi.movements(account.id, { page, limit: 10 }) : Promise.resolve(null)), [account?.id, page]);
  if (!account) return null;
  return (
    <Modal open onClose={onClose} title={`Movimentações · ${account.name}`} size="lg">
      {loading && !data ? <Spinner /> : !data?.data.length ? (
        <EmptyState icon={History} title="Sem movimentações">Pagamentos, recebimentos e transferências efetivados aparecem aqui.</EmptyState>
      ) : (
        <>
          <div className="list">
            {data.data.map((m) => (
              <div key={m.id} className="list-item">
                <div className="grow">
                  <div className="list-item__title ellipsis">{m.description}</div>
                  <div className="list-item__meta">
                    {formatDate(m.movement_date)} · {m.transfer_id ? 'Transferência' : 'Lançamento'}
                    {m.kind === 'reversal' && <span className="badge badge--muted">Estorno</span>}
                  </div>
                </div>
                <div className={`list-item__amount ${m.type === 'in' ? 'text-income' : 'text-expense'}`}>
                  {m.type === 'in' ? '+ ' : '− '}{formatMoney(m.amount)}
                </div>
              </div>
            ))}
          </div>
          <Pagination meta={{ ...data.meta, pages: Math.ceil(data.meta.total / data.meta.limit) }} onPage={setPage} />
        </>
      )}
    </Modal>
  );
}
