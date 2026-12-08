import { useEffect, useMemo, useState } from 'react';
import { Modal, Field, Segmented } from './ui';
import { useToast } from '../contexts/ToastContext';
import { accountApi, categoryApi, transactionApi } from '../services/endpoints';
import { parseError } from '../services/api';
import { parseMoneyInput, todayIso } from '../utils/format';

const empty = (type) => ({
  type,
  description: '',
  amount: '',
  category_id: '',
  account_id: '',
  competence_date: todayIso(),
  due_date: '',
  settled: false,
  payment_date: todayIso(),
  notes: '',
});

/**
 * Formulário de receita/despesa usado em toda a aplicação (modal).
 * `transaction` presente = edição.
 */
export default function TransactionForm({ open, onClose, onSaved, defaultType = 'expense', transaction }) {
  const toast = useToast();
  const editing = !!transaction;
  const [form, setForm] = useState(empty(defaultType));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [accounts, setAccounts] = useState([]);
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setForm(transaction ? {
      type: transaction.type,
      description: transaction.description,
      amount: String(transaction.amount).replace('.', ','),
      category_id: String(transaction.category_id),
      account_id: String(transaction.account_id),
      competence_date: transaction.competence_date,
      due_date: transaction.due_date || '',
      settled: transaction.status !== 'pending',
      payment_date: transaction.payment_date || todayIso(),
      notes: transaction.notes || '',
    } : empty(defaultType));
    Promise.all([accountApi.list({ status: 'active' }), categoryApi.list({ status: 'active' })])
      .then(([acc, cats]) => { setAccounts(acc.data); setCategories(cats); })
      .catch(() => toast.error('Não foi possível carregar contas e categorias.'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, transaction, defaultType]);

  const typeCategories = useMemo(() => categories.filter((c) => c.type === form.type), [categories, form.type]);
  const settledLocked = editing && transaction.status !== 'pending';
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    const amount = parseMoneyInput(form.amount);
    const local = {};
    if (!form.description.trim()) local.description = 'Informe a descrição';
    if (!(amount > 0)) local.amount = 'O valor deve ser maior que zero';
    if (!form.category_id) local.category_id = 'Selecione uma categoria';
    if (!form.account_id) local.account_id = 'Selecione uma conta';
    if (Object.keys(local).length) { setErrors(local); return; }

    const body = {
      description: form.description.trim(),
      amount,
      category_id: Number(form.category_id),
      account_id: Number(form.account_id),
      competence_date: form.competence_date,
      due_date: form.due_date || null,
      notes: form.notes || null,
    };

    setSaving(true);
    try {
      let saved;
      if (editing) {
        saved = await transactionApi.update(transaction.id, body);
      } else {
        saved = await transactionApi.create({
          ...body,
          type: form.type,
          status: form.settled ? (form.type === 'income' ? 'received' : 'paid') : 'pending',
          payment_date: form.settled ? form.payment_date : null,
        });
      }
      toast.success(editing ? 'Lançamento atualizado.' : form.type === 'income' ? 'Receita cadastrada.' : 'Despesa cadastrada.');
      onSaved?.(saved);
      onClose();
    } catch (err) {
      const { message, fields } = parseError(err);
      setErrors(fields);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const isIncome = form.type === 'income';
  return (
    <Modal open={open} onClose={onClose} title={editing ? 'Editar lançamento' : isIncome ? 'Nova receita' : 'Nova despesa'}>
      <form onSubmit={submit} noValidate>
        {!editing && (
          <div style={{ marginBottom: 16 }}>
            <Segmented
              block
              value={form.type}
              onChange={(type) => setForm((f) => ({ ...f, type, category_id: '' }))}
              options={[
                { value: 'expense', label: 'Despesa', className: 'is-expense' },
                { value: 'income', label: 'Receita', className: 'is-income' },
              ]}
            />
          </div>
        )}
        {settledLocked && (
          <div className="alert alert--info" style={{ marginBottom: 14 }}>
            Lançamento já efetivado: valor e conta não podem ser alterados. Para corrigir, cancele e lance novamente.
          </div>
        )}
        <div className="form-grid">
          <Field label="Descrição" error={errors.description} className="full">
            <input className={`input ${errors.description ? 'input--invalid' : ''}`} value={form.description} onChange={set('description')} placeholder={isIncome ? 'Ex.: Salário' : 'Ex.: Supermercado'} maxLength={160} autoFocus />
          </Field>
          <Field label="Valor (R$)" error={errors.amount}>
            <input className={`input ${errors.amount ? 'input--invalid' : ''}`} value={form.amount} onChange={set('amount')} inputMode="decimal" placeholder="0,00" disabled={settledLocked} />
          </Field>
          <Field label="Data de competência" error={errors.competence_date}>
            <input type="date" className="input" value={form.competence_date} onChange={set('competence_date')} required />
          </Field>
          <Field label="Categoria" error={errors.category_id}>
            <select className={`select ${errors.category_id ? 'input--invalid' : ''}`} value={form.category_id} onChange={set('category_id')}>
              <option value="">Selecione</option>
              {typeCategories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <Field label="Conta" error={errors.account_id} hint={!accounts.length ? 'Cadastre uma conta primeiro' : undefined}>
            <select className={`select ${errors.account_id ? 'input--invalid' : ''}`} value={form.account_id} onChange={set('account_id')} disabled={settledLocked}>
              <option value="">Selecione</option>
              {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </Field>
          {!isIncome && (
            <Field label="Vencimento" error={errors.due_date}>
              <input type="date" className="input" value={form.due_date} onChange={set('due_date')} />
            </Field>
          )}
          {!editing && (
            <label className="row full" style={{ gap: 10, cursor: 'pointer', fontWeight: 600 }}>
              <input type="checkbox" checked={form.settled} onChange={set('settled')} style={{ width: 18, height: 18, accentColor: 'var(--primary)' }} />
              {isIncome ? 'Já recebi este valor' : 'Já paguei esta despesa'}
            </label>
          )}
          {!editing && form.settled && (
            <Field label={isIncome ? 'Data do recebimento' : 'Data do pagamento'}>
              <input type="date" className="input" value={form.payment_date} onChange={set('payment_date')} />
            </Field>
          )}
          <Field label="Observações" className="full">
            <textarea className="textarea" value={form.notes} onChange={set('notes')} rows={2} maxLength={2000} />
          </Field>
        </div>
        <div className="form-actions">
          <button type="button" className="btn btn--secondary" onClick={onClose}>Cancelar</button>
          <button type="submit" className="btn btn--primary" disabled={saving}>{saving ? 'Salvando...' : 'Salvar'}</button>
        </div>
      </form>
    </Modal>
  );
}
