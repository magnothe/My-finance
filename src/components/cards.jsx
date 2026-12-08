import { useEffect, useState } from 'react';
import { Wifi } from 'lucide-react';
import { Field, Modal } from './ui';
import { useToast } from '../contexts/ToastContext';
import { accountApi, cardApi, categoryApi, invoiceApi, purchaseApi } from '../services/endpoints';
import { parseError } from '../services/api';
import { formatDate, formatMoney, invoiceLabel, parseMoneyInput, todayIso, INVOICE_STATUS } from '../utils/format';

export function InvoiceBadge({ status }) {
  const s = INVOICE_STATUS[status] || { label: status, tone: 'muted' };
  return <span className={`badge badge--${s.tone}`}>{s.label}</span>;
}

/** Cartão de crédito "físico" com gradiente na cor escolhida. */
export function CreditCardVisual({ card, compact = false }) {
  const color = card.color || '#6A1BF0';
  return (
    <div
      className={`credit-card ${compact ? 'credit-card--compact' : ''} ${card.status === 'inactive' ? 'account-card--inactive' : ''}`}
      style={{ background: `radial-gradient(260px 160px at 100% 0%, rgba(255,255,255,.22), transparent 60%), linear-gradient(135deg, ${color}, color-mix(in srgb, ${color} 55%, #0d0627))` }}
    >
      <div className="row row--between">
        <div>
          <div style={{ fontWeight: 800, fontSize: compact ? 14 : 16 }}>{card.name}</div>
          <div style={{ fontSize: 12, opacity: 0.8 }}>{card.institution || 'Cartão de crédito'}</div>
        </div>
        <Wifi size={20} style={{ transform: 'rotate(90deg)', opacity: 0.85 }} />
      </div>
      <span className="credit-card__chip" />
      <div className="row row--between" style={{ alignItems: 'flex-end' }}>
        <div>
          <div style={{ fontSize: 11, opacity: 0.75 }}>Disponível</div>
          <div style={{ fontWeight: 800, fontSize: compact ? 16 : 20 }}>{formatMoney(card.available_limit)}</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ letterSpacing: 2, fontSize: 13, opacity: 0.9 }}>•••• {card.last_digits || '0000'}</div>
          {card.brand && <div style={{ fontSize: 11, fontWeight: 800, opacity: 0.85, textTransform: 'uppercase' }}>{card.brand}</div>}
        </div>
      </div>
    </div>
  );
}

export function PurchaseForm({ open, onClose, onSaved, defaultCardId }) {
  const toast = useToast();
  const [form, setForm] = useState({});
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [cards, setCards] = useState([]);
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setForm({ credit_card_id: defaultCardId ? String(defaultCardId) : '', category_id: '', description: '', total_amount: '', installments_count: '1', purchase_date: todayIso(), notes: '' });
    Promise.all([cardApi.list({ status: 'active' }), categoryApi.list({ type: 'expense', status: 'active' })])
      .then(([c, cats]) => {
        setCards(c);
        setCategories(cats);
        if (!defaultCardId && c.length) setForm((f) => ({ ...f, credit_card_id: String(c[0].id) }));
      })
      .catch(() => toast.error('Não foi possível carregar cartões.'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, defaultCardId]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const total = parseMoneyInput(form.total_amount);
  const count = Number(form.installments_count) || 1;
  const card = cards.find((c) => String(c.id) === form.credit_card_id);
  const perInstallment = total > 0 ? Math.floor((total * 100) / count) / 100 : 0;

  const submit = async (e) => {
    e.preventDefault();
    const local = {};
    if (!form.credit_card_id) local.credit_card_id = 'Selecione o cartão';
    if (!form.description?.trim()) local.description = 'Informe a descrição';
    if (!(total > 0)) local.total_amount = 'O valor deve ser maior que zero';
    if (!form.category_id) local.category_id = 'Selecione a categoria';
    if (!Number.isInteger(count) || count < 1) local.installments_count = 'Parcelas inválidas';
    if (Object.keys(local).length) { setErrors(local); return; }
    setSaving(true);
    try {
      await purchaseApi.create({
        credit_card_id: Number(form.credit_card_id), category_id: Number(form.category_id), description: form.description.trim(),
        total_amount: total, installments_count: count, purchase_date: form.purchase_date, notes: form.notes || null,
      });
      toast.success(count > 1 ? `Compra registrada em ${count}x.` : 'Compra registrada.');
      onSaved?.();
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
    <Modal open={open} onClose={onClose} title="Nova compra no cartão">
      <form onSubmit={submit} noValidate>
        <div className="form-grid">
          <Field label="Cartão" error={errors.credit_card_id} className="full" hint={card ? `Disponível: ${formatMoney(card.available_limit)} · fecha dia ${card.closing_day}` : undefined}>
            <select className="select" value={form.credit_card_id || ''} onChange={set('credit_card_id')}>
              <option value="">Selecione</option>
              {cards.map((c) => <option key={c.id} value={c.id}>{c.name} •••• {c.last_digits || '----'}</option>)}
            </select>
          </Field>
          <Field label="Descrição" error={errors.description} className="full">
            <input className="input" value={form.description || ''} onChange={set('description')} placeholder="Ex.: Notebook" maxLength={160} />
          </Field>
          <Field label="Valor total (R$)" error={errors.total_amount}>
            <input className="input" inputMode="decimal" value={form.total_amount || ''} onChange={set('total_amount')} placeholder="0,00" />
          </Field>
          <Field label="Parcelas" error={errors.installments_count} hint={count > 1 && total > 0 ? `${count}x de ~${formatMoney(perInstallment)}` : undefined}>
            <select className="select" value={form.installments_count || '1'} onChange={set('installments_count')}>
              {Array.from({ length: 24 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n === 1 ? 'À vista' : `${n}x`}</option>)}
            </select>
          </Field>
          <Field label="Categoria" error={errors.category_id}>
            <select className="select" value={form.category_id || ''} onChange={set('category_id')}>
              <option value="">Selecione</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <Field label="Data da compra">
            <input type="date" className="input" value={form.purchase_date || ''} onChange={set('purchase_date')} />
          </Field>
        </div>
        <div className="form-actions">
          <button type="button" className="btn btn--secondary" onClick={onClose}>Cancelar</button>
          <button className="btn btn--primary" disabled={saving}>{saving ? 'Salvando...' : 'Registrar compra'}</button>
        </div>
      </form>
    </Modal>
  );
}

export function PayInvoiceModal({ invoice, cardName, defaultAccountId, onClose, onPaid }) {
  const toast = useToast();
  const [accounts, setAccounts] = useState([]);
  const [accountId, setAccountId] = useState('');
  const [date, setDate] = useState(todayIso());
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!invoice) return;
    setDate(todayIso());
    setAccountId(defaultAccountId ? String(defaultAccountId) : '');
    accountApi.list({ status: 'active' }).then((r) => {
      setAccounts(r.data);
      if (!defaultAccountId && r.data.length) setAccountId(String(r.data[0].id));
    });
  }, [invoice, defaultAccountId]);

  if (!invoice) return null;
  const account = accounts.find((a) => String(a.id) === accountId);

  const pay = async () => {
    setBusy(true);
    try {
      await invoiceApi.pay(invoice.id, { account_id: Number(accountId), payment_date: date });
      toast.success('Fatura paga!');
      onPaid?.();
      onClose();
    } catch (err) {
      toast.error(parseError(err).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open onClose={onClose} title="Pagar fatura" size="sm">
      <div className="stack">
        <div className="card" style={{ background: 'var(--surface-2)', textAlign: 'center' }}>
          <div className="muted">{cardName} · {invoiceLabel(invoice)}</div>
          <div style={{ fontSize: 30, fontWeight: 800 }}>{formatMoney(invoice.total_amount)}</div>
          <div className="subtle">Vence em {formatDate(invoice.due_date)}</div>
        </div>
        <Field label="Pagar com a conta" hint={account ? `Saldo: ${formatMoney(account.balance)}` : undefined}>
          <select className="select" value={accountId} onChange={(e) => setAccountId(e.target.value)}>
            {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        </Field>
        <Field label="Data do pagamento"><input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
        <p className="subtle">O pagamento sai da conta escolhida. As compras já contam como despesas, então a fatura não é somada de novo.</p>
        <div className="form-actions" style={{ marginTop: 0 }}>
          <button type="button" className="btn btn--secondary" onClick={onClose}>Cancelar</button>
          <button type="button" className="btn btn--primary" onClick={pay} disabled={busy || !accountId}>{busy ? 'Pagando...' : 'Confirmar pagamento'}</button>
        </div>
      </div>
    </Modal>
  );
}
