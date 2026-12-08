import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, CreditCard, Pencil, Trash2, ShoppingBag, FileText, RotateCcw } from 'lucide-react';
import Page from '../../layouts/Page';
import { ConfirmDialog, EmptyState, Field, Modal, Progress, Spinner } from '../../components/ui';
import { CreditCardVisual, InvoiceBadge, PayInvoiceModal, PurchaseForm } from '../../components/cards';
import { useToast } from '../../contexts/ToastContext';
import { useAsync } from '../../hooks/useAsync';
import { accountApi, cardApi } from '../../services/endpoints';
import { parseError } from '../../services/api';
import { formatDate, formatMoney, invoiceLabel, parseMoneyInput } from '../../utils/format';
import { PALETTE } from '../../utils/icons';

export default function CreditCards() {
  const toast = useToast();
  const { data, loading, reload } = useAsync(() => cardApi.list({ status: 'all' }), []);
  const [form, setForm] = useState({ open: false, card: null });
  const [purchaseFor, setPurchaseFor] = useState(null);
  const [paying, setPaying] = useState(null);
  const [removing, setRemoving] = useState(null);

  const cards = data || [];
  const active = cards.filter((c) => c.status === 'active');
  const totalLimit = active.reduce((s, c) => s + c.credit_limit, 0);
  const totalUsed = active.reduce((s, c) => s + c.used_limit, 0);

  return (
    <Page
      title="Cartões de crédito"
      actions={(
        <>
          {active.length > 0 && <button type="button" className="btn btn--secondary" onClick={() => setPurchaseFor({ id: null })}><ShoppingBag size={17} /><span>Nova compra</span></button>}
          <button type="button" className="btn btn--primary" onClick={() => setForm({ open: true, card: null })}><Plus size={18} /><span>Novo cartão</span></button>
        </>
      )}
    >
      {loading && !data ? <Spinner /> : cards.length === 0 ? (
        <div className="card">
          <EmptyState icon={CreditCard} title="Nenhum cartão cadastrado" action={<button type="button" className="btn btn--primary" onClick={() => setForm({ open: true, card: null })}>Cadastrar cartão</button>}>
            Cadastre seus cartões para acompanhar limite, faturas e compras parceladas.
          </EmptyState>
        </div>
      ) : (
        <div className="stack" style={{ gap: 20 }}>
          <div className="grid grid--3">
            <div className="card kpi"><span className="kpi__label">Limite total</span><span className="kpi__value">{formatMoney(totalLimit)}</span></div>
            <div className="card kpi"><span className="kpi__label">Limite comprometido</span><span className="kpi__value text-expense">{formatMoney(totalUsed)}</span><Progress value={totalLimit ? (totalUsed / totalLimit) * 100 : 0} /></div>
            <div className="card kpi"><span className="kpi__label">Disponível</span><span className="kpi__value text-income">{formatMoney(totalLimit - totalUsed)}</span></div>
          </div>

          <div className="grid grid--3">
            {cards.map((c) => (
              <div key={c.id} className="card stack" style={{ gap: 14 }}>
                <Link to={`/app/cartoes/${c.id}`} style={{ color: 'inherit', textDecoration: 'none' }}><CreditCardVisual card={c} /></Link>
                <div>
                  <div className="row row--between subtle" style={{ marginBottom: 6 }}>
                    <span>Usado {formatMoney(c.used_limit)}</span><span>Limite {formatMoney(c.credit_limit)}</span>
                  </div>
                  <Progress value={c.used_percent} />
                </div>
                {c.invoice_to_pay && (
                  <div className={`alert ${c.invoice_to_pay.effective_status === 'overdue' ? 'alert--danger' : 'alert--warning'}`} style={{ alignItems: 'center' }}>
                    <span className="grow">Fatura {invoiceLabel(c.invoice_to_pay)}: <strong>{formatMoney(c.invoice_to_pay.total_amount)}</strong> · vence {formatDate(c.invoice_to_pay.due_date, { day: '2-digit', month: 'short' })}</span>
                    <button type="button" className="btn btn--primary btn--sm" onClick={() => setPaying({ invoice: c.invoice_to_pay, card: c })}>Pagar</button>
                  </div>
                )}
                {c.current_invoice && (
                  <div className="row row--between" style={{ fontSize: 14 }}>
                    <span className="muted">Fatura atual ({invoiceLabel(c.current_invoice)})</span>
                    <span className="row" style={{ gap: 8 }}><strong>{formatMoney(c.current_invoice.total_amount)}</strong><InvoiceBadge status={c.current_invoice.effective_status} /></span>
                  </div>
                )}
                <div className="subtle">Fecha dia {c.closing_day} · vence dia {c.due_day} · paga com {c.account?.name}</div>
                <div className="row" style={{ gap: 6 }}>
                  {c.status === 'active' && <button type="button" className="btn btn--soft btn--sm grow" onClick={() => setPurchaseFor(c)}><ShoppingBag size={15} /> Compra</button>}
                  <Link to={`/app/cartoes/${c.id}`} className="btn btn--secondary btn--sm grow"><FileText size={15} /> Faturas</Link>
                  <button type="button" className="icon-btn icon-btn--sm" title="Editar" onClick={() => setForm({ open: true, card: c })}><Pencil size={16} /></button>
                  {c.status === 'active'
                    ? <button type="button" className="icon-btn icon-btn--sm" title="Excluir/desativar" onClick={() => setRemoving(c)}><Trash2 size={16} /></button>
                    : <button type="button" className="icon-btn icon-btn--sm" title="Reativar" onClick={async () => { await cardApi.update(c.id, { status: 'active' }); toast.success('Cartão reativado.'); reload(); }}><RotateCcw size={16} /></button>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <CardForm open={form.open} card={form.card} onClose={() => setForm({ open: false, card: null })} onSaved={reload} />
      <PurchaseForm open={!!purchaseFor} defaultCardId={purchaseFor?.id} onClose={() => setPurchaseFor(null)} onSaved={reload} />
      <PayInvoiceModal invoice={paying?.invoice} cardName={paying?.card.name} defaultAccountId={paying?.card.account_id} onClose={() => setPaying(null)} onPaid={reload} />
      <ConfirmDialog
        open={!!removing}
        onClose={() => setRemoving(null)}
        danger
        title="Remover cartão"
        confirmLabel="Remover"
        message={`Se "${removing?.name}" tiver compras, ele será apenas desativado para manter o histórico de faturas.`}
        onConfirm={async () => {
          try { const r = await cardApi.remove(removing.id); toast.success(r.message); reload(); } catch (err) { toast.error(parseError(err).message); throw err; }
        }}
      />
    </Page>
  );
}

function CardForm({ open, card, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState({});
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const { data: accounts } = useAsync(() => (open ? accountApi.list({ status: 'active' }).then((r) => r.data) : Promise.resolve([])), [open]);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setForm(card ? {
      name: card.name, institution: card.institution || '', brand: card.brand || '', last_digits: card.last_digits || '',
      credit_limit: String(card.credit_limit).replace('.', ','), closing_day: String(card.closing_day), due_day: String(card.due_day),
      account_id: String(card.account_id), color: card.color || PALETTE[0],
    } : { name: '', institution: '', brand: '', last_digits: '', credit_limit: '', closing_day: '3', due_day: '10', account_id: '', color: PALETTE[0] });
  }, [open, card]);

  useEffect(() => {
    if (open && !card && accounts?.length && !form.account_id) setForm((f) => ({ ...f, account_id: String(accounts[0].id) }));
  }, [accounts, open, card, form.account_id]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const days = Array.from({ length: 31 }, (_, i) => i + 1);

  const submit = async (e) => {
    e.preventDefault();
    const limit = parseMoneyInput(form.credit_limit);
    const local = {};
    if (!form.name.trim()) local.name = 'Informe o nome';
    if (!(limit > 0)) local.credit_limit = 'O limite deve ser maior que zero';
    if (form.last_digits && !/^\d{4}$/.test(form.last_digits)) local.last_digits = 'Use 4 dígitos';
    if (!form.account_id) local.account_id = 'Selecione a conta de pagamento';
    if (Object.keys(local).length) { setErrors(local); return; }
    setSaving(true);
    try {
      const body = {
        name: form.name.trim(), institution: form.institution || null, brand: form.brand || null, last_digits: form.last_digits || null,
        credit_limit: limit, closing_day: Number(form.closing_day), due_day: Number(form.due_day), account_id: Number(form.account_id), color: form.color,
      };
      if (card) await cardApi.update(card.id, body); else await cardApi.create(body);
      toast.success(card ? 'Cartão atualizado.' : 'Cartão cadastrado.');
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

  const preview = { ...form, credit_limit: parseMoneyInput(form.credit_limit) || 0, available_limit: parseMoneyInput(form.credit_limit) || 0, name: form.name || 'Meu cartão' };

  return (
    <Modal open={open} onClose={onClose} title={card ? 'Editar cartão' : 'Novo cartão'} size="lg">
      <form onSubmit={submit} noValidate className="stack">
        <div style={{ maxWidth: 340, margin: '0 auto', width: '100%' }}><CreditCardVisual card={preview} compact /></div>
        <div className="form-grid">
          <Field label="Nome do cartão" error={errors.name}><input className="input" value={form.name || ''} onChange={set('name')} placeholder="Ex.: Nubank" autoFocus /></Field>
          <Field label="Instituição"><input className="input" value={form.institution || ''} onChange={set('institution')} /></Field>
          <Field label="Bandeira"><input className="input" value={form.brand || ''} onChange={set('brand')} placeholder="Visa, Mastercard..." /></Field>
          <Field label="4 últimos dígitos" error={errors.last_digits}><input className="input" inputMode="numeric" maxLength={4} value={form.last_digits || ''} onChange={set('last_digits')} /></Field>
          <Field label="Limite total (R$)" error={errors.credit_limit}><input className="input" inputMode="decimal" value={form.credit_limit || ''} onChange={set('credit_limit')} placeholder="0,00" /></Field>
          <Field label="Conta para pagar a fatura" error={errors.account_id}>
            <select className="select" value={form.account_id || ''} onChange={set('account_id')}>
              <option value="">Selecione</option>
              {(accounts || []).map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </Field>
          <Field label="Dia de fechamento" hint="Compras após esse dia vão para a próxima fatura">
            <select className="select" value={form.closing_day || '3'} onChange={set('closing_day')}>{days.map((d) => <option key={d} value={d}>{d}</option>)}</select>
          </Field>
          <Field label="Dia de vencimento">
            <select className="select" value={form.due_day || '10'} onChange={set('due_day')}>{days.map((d) => <option key={d} value={d}>{d}</option>)}</select>
          </Field>
          <Field label="Cor" className="full">
            <div className="swatches">
              {PALETTE.map((c) => <button key={c} type="button" className={`swatch ${form.color === c ? 'active' : ''}`} style={{ background: c }} onClick={() => setForm((f) => ({ ...f, color: c }))} aria-label={c} />)}
            </div>
          </Field>
        </div>
        <div className="form-actions" style={{ marginTop: 0 }}>
          <button type="button" className="btn btn--secondary" onClick={onClose}>Cancelar</button>
          <button className="btn btn--primary" disabled={saving}>{saving ? 'Salvando...' : 'Salvar'}</button>
        </div>
      </form>
    </Modal>
  );
}
