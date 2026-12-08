import { Check, Pencil, Trash2 } from 'lucide-react';
import { CategoryIcon, Money, StatusBadge } from './ui';
import { formatDate } from '../utils/format';

/** Linha de lançamento no estilo da lista de contatos da referência. */
export default function TransactionItem({ tx, onSettle, onEdit, onDelete, compact = false }) {
  const pending = tx.status === 'pending';
  const date = tx.status === 'pending' ? (tx.due_date || tx.competence_date) : (tx.payment_date || tx.competence_date);
  return (
    <div className="list-item">
      <CategoryIcon icon={tx.category?.icon} color={tx.category?.color} size={compact ? 'sm' : 'md'} />
      <div className="grow">
        <div className="list-item__title ellipsis">{tx.description}</div>
        <div className="list-item__meta">
          <span>{tx.category?.name}</span>
          <span className="hide-sm">· {tx.account?.name}</span>
          <span>· {formatDate(date, { day: '2-digit', month: 'short' })}</span>
          {!compact && <StatusBadge status={tx.effective_status} />}
        </div>
      </div>
      <div className="stack stack--sm" style={{ alignItems: 'flex-end', gap: 4 }}>
        <Money value={tx.amount} type={tx.type} signed className={`list-item__amount ${tx.status === 'cancelled' ? 'muted' : ''}`} />
        {compact && <StatusBadge status={tx.effective_status} />}
      </div>
      {(onSettle || onEdit || onDelete) && (
        <div className="list-item__actions">
          {pending && onSettle && (
            <button type="button" className="icon-btn icon-btn--ghost" title={tx.type === 'income' ? 'Marcar como recebida' : 'Marcar como paga'} onClick={() => onSettle(tx)} style={{ color: 'var(--income)' }}>
              <Check size={18} />
            </button>
          )}
          {tx.status !== 'cancelled' && onEdit && (
            <button type="button" className="icon-btn icon-btn--ghost" title="Editar" onClick={() => onEdit(tx)}><Pencil size={16} /></button>
          )}
          {tx.status !== 'cancelled' && onDelete && (
            <button type="button" className="icon-btn icon-btn--ghost" title={pending ? 'Excluir' : 'Cancelar e estornar'} onClick={() => onDelete(tx)}><Trash2 size={16} /></button>
          )}
        </div>
      )}
    </div>
  );
}
