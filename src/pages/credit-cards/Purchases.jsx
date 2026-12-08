import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, ShoppingBag, Ban, ListOrdered } from 'lucide-react';
import Page from '../../layouts/Page';
import { CategoryIcon, ConfirmDialog, EmptyState, Modal, Pagination, Progress, Spinner } from '../../components/ui';
import { InvoiceBadge, PurchaseForm } from '../../components/cards';
import { useToast } from '../../contexts/ToastContext';
import { useAsync } from '../../hooks/useAsync';
import { cardApi, purchaseApi } from '../../services/endpoints';
import { parseError } from '../../services/api';
import { formatDate, formatMoney, invoiceLabel } from '../../utils/format';

const INSTALLMENT_STATUS = { pending: ['Pendente', 'warning'], paid: ['Paga', 'success'], cancelled: ['Cancelada', 'muted'] };

export default function Purchases() {
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const cardFilter = params.get('card') || '';
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [viewing, setViewing] = useState(null);
  const [cancelling, setCancelling] = useState(null);

  const { data: cards } = useAsync(() => cardApi.list({ status: 'all' }), []);
  const { data, loading, reload } = useAsync(
    () => purchaseApi.list({ page, limit: 15, ...(cardFilter ? { credit_card_id: cardFilter } : {}), ...(status ? { status } : {}) }),
    [page, cardFilter, status],
  );

  return (
    <Page title="Compras parceladas" actions={<button type="button" className="btn btn--primary" onClick={() => setFormOpen(true)}><Plus size={18} /><span>Nova compra</span></button>}>
      <div className="toolbar">
        <select className="select" value={cardFilter} onChange={(e) => { setParams(e.target.value ? { card: e.target.value } : {}); setPage(1); }} aria-label="Cartão">
          <option value="">Todos os cartões</option>
          {(cards || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select className="select" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Status">
          <option value="">Todas</option><option value="active">Ativas</option><option value="cancelled">Canceladas</option>
        </select>
      </div>

      <div className="card card--flush">
        {loading && !data ? <Spinner /> : !data?.data.length ? (
          <EmptyState icon={ShoppingBag} title="Nenhuma compra" action={<button type="button" className="btn btn--primary btn--sm" onClick={() => setFormOpen(true)}>Registrar compra</button>}>
            Compras no cartão são divididas automaticamente nas faturas de cada mês.
          </EmptyState>
        ) : (
          <>
            <div className="list list--padded">
              {data.data.map((p) => {
                const total = p.installments_count;
                const paid = p.paid_installments || 0;
                return (
                  <div key={p.id} className="list-item" style={{ opacity: p.status === 'cancelled' ? 0.55 : 1 }}>
                    <CategoryIcon icon={p.category?.icon} color={p.category?.color} size="sm" />
                    <div className="grow stack" style={{ gap: 4 }}>
                      <div className="list-item__title ellipsis">{p.description}</div>
                      <div className="list-item__meta">
                        <span>{p.card?.name}</span>
                        <span>· {formatDate(p.purchase_date, { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                        {p.status === 'cancelled' && <span className="badge badge--muted">Cancelada</span>}
                      </div>
                      {total > 1 && (
                        <div className="row" style={{ gap: 8, maxWidth: 260 }}>
                          <div className="grow"><Progress value={(paid / total) * 100} tone="success" /></div>
                          <span className="subtle" style={{ fontSize: 12 }}>{paid}/{total} pagas</span>
                        </div>
                      )}
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div className="list-item__amount">{formatMoney(p.total_amount)}</div>
                      <div className="subtle" style={{ fontSize: 12 }}>{total > 1 ? `${total}x de ${formatMoney(p.total_amount / total)}` : 'À vista'}</div>
                    </div>
                    <div className="list-item__actions">
                      <button type="button" className="icon-btn icon-btn--ghost" title="Parcelas" onClick={() => setViewing(p)}><ListOrdered size={16} /></button>
                      {p.status === 'active' && p.pending_installments > 0 && (
                        <button type="button" className="icon-btn icon-btn--ghost" title="Cancelar compra" onClick={() => setCancelling(p)}><Ban size={16} /></button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            <Pagination meta={data.meta} onPage={setPage} />
          </>
        )}
      </div>

      <PurchaseForm open={formOpen} defaultCardId={cardFilter ? Number(cardFilter) : undefined} onClose={() => setFormOpen(false)} onSaved={reload} />
      <InstallmentsModal purchase={viewing} onClose={() => setViewing(null)} />
      <ConfirmDialog
        open={!!cancelling}
        onClose={() => setCancelling(null)}
        danger
        title="Cancelar compra"
        confirmLabel="Cancelar compra"
        message={`As parcelas ainda não pagas de "${cancelling?.description}" serão removidas das faturas e o limite será liberado. Parcelas em faturas já pagas continuam no histórico.`}
        onConfirm={async () => {
          try { const r = await purchaseApi.cancel(cancelling.id); toast.success(r.message); reload(); } catch (err) { toast.error(parseError(err).message); throw err; }
        }}
      />
    </Page>
  );
}

function InstallmentsModal({ purchase, onClose }) {
  const { data, loading } = useAsync(() => (purchase ? purchaseApi.installments(purchase.id) : Promise.resolve(null)), [purchase?.id]);
  if (!purchase) return null;
  return (
    <Modal open onClose={onClose} title={purchase.description}>
      <p className="subtle" style={{ marginBottom: 10 }}>{formatMoney(purchase.total_amount)} em {purchase.installments_count}x · {purchase.card?.name}</p>
      {loading || !data ? <Spinner /> : (
        <div className="list">
          {data.map((i) => {
            const [label, tone] = INSTALLMENT_STATUS[i.status];
            return (
              <div key={i.id} className="list-item">
                <span className="cat-icon cat-icon--sm" style={{ background: 'var(--primary-soft)', color: 'var(--primary)', fontWeight: 800, fontSize: 13 }}>{i.installment_number}</span>
                <div className="grow">
                  <div className="list-item__title">Fatura {invoiceLabel(i.invoice)}</div>
                  <div className="list-item__meta">Vence {formatDate(i.due_date)} <InvoiceBadge status={i.invoice.effective_status} /></div>
                </div>
                <span className={`badge badge--${tone}`}>{label}</span>
                <div className="list-item__amount">{formatMoney(i.amount)}</div>
              </div>
            );
          })}
        </div>
      )}
    </Modal>
  );
}
