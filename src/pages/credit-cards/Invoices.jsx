import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText } from 'lucide-react';
import Page from '../../layouts/Page';
import { EmptyState, Segmented, Spinner } from '../../components/ui';
import { InvoiceBadge, PayInvoiceModal } from '../../components/cards';
import { useAsync } from '../../hooks/useAsync';
import { invoiceApi } from '../../services/endpoints';
import { formatDate, formatMoney, invoiceLabel } from '../../utils/format';

export default function Invoices() {
  const [status, setStatus] = useState('');
  const { data, loading, reload } = useAsync(() => invoiceApi.list(status ? { status } : {}), [status]);
  const [paying, setPaying] = useState(null);

  const toPay = (data || []).filter((i) => ['closed', 'overdue'].includes(i.effective_status) && i.total_amount > 0);
  const toPayTotal = toPay.reduce((s, i) => s + i.total_amount, 0);

  return (
    <Page title="Faturas">
      <div className="grid grid--3" style={{ marginBottom: 18 }}>
        <div className="card kpi"><span className="kpi__label">A pagar</span><span className="kpi__value text-expense">{formatMoney(toPayTotal)}</span><span className="kpi__foot">{toPay.length} fatura(s) fechada(s)</span></div>
      </div>
      <div className="toolbar">
        <Segmented value={status} onChange={setStatus} options={[
          { value: '', label: 'Todas' }, { value: 'open', label: 'Abertas' }, { value: 'closed', label: 'Fechadas' }, { value: 'overdue', label: 'Vencidas' }, { value: 'paid', label: 'Pagas' },
        ]} />
      </div>
      <div className="card card--flush">
        {loading && !data ? <Spinner /> : !data?.length ? <EmptyState icon={FileText} title="Nenhuma fatura" /> : (
          <div className="list list--padded">
            {data.map((inv) => (
              <div key={inv.id} className="list-item">
                <span className="cat-icon cat-icon--sm" style={{ background: `${inv.card?.color || '#6A1BF0'}22`, color: inv.card?.color || 'var(--primary)' }}><FileText size={17} /></span>
                <div className="grow">
                  <Link to={`/app/cartoes/${inv.credit_card_id}`} className="list-item__title" style={{ color: 'inherit' }}>{inv.card?.name} · {invoiceLabel(inv)}</Link>
                  <div className="list-item__meta">
                    Fecha {formatDate(inv.closing_date, { day: '2-digit', month: 'short' })} · vence {formatDate(inv.due_date, { day: '2-digit', month: 'short' })}
                    {inv.paid_at && ` · paga em ${formatDate(inv.paid_at, { day: '2-digit', month: 'short' })}`}
                    <InvoiceBadge status={inv.effective_status} />
                  </div>
                </div>
                <div className="list-item__amount" style={{ minWidth: 100 }}>{formatMoney(inv.total_amount)}</div>
                {['closed', 'overdue'].includes(inv.effective_status) && inv.total_amount > 0 && (
                  <button type="button" className="btn btn--primary btn--sm" onClick={() => setPaying(inv)}>Pagar</button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
      <PayInvoiceModal invoice={paying} cardName={paying?.card?.name} defaultAccountId={paying?.card?.account_id} onClose={() => setPaying(null)} onPaid={reload} />
    </Page>
  );
}
