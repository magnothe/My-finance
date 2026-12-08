import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronLeft, ShoppingBag, Receipt } from 'lucide-react';
import Page from '../../layouts/Page';
import { CategoryIcon, EmptyState, Progress, Spinner } from '../../components/ui';
import { CreditCardVisual, InvoiceBadge, PayInvoiceModal, PurchaseForm } from '../../components/cards';
import { useAsync } from '../../hooks/useAsync';
import { cardApi, invoiceApi } from '../../services/endpoints';
import { formatDate, formatMoney, invoiceLabel } from '../../utils/format';

/** Detalhe do cartão com navegação entre faturas (mês a mês). */
export default function CardDetail() {
  const { id } = useParams();
  const { data: card, reload: reloadCard } = useAsync(() => cardApi.get(id), [id]);
  const { data: invoices, loading, reload: reloadInvoices } = useAsync(() => cardApi.invoices(id), [id]);
  const [selected, setSelected] = useState(null);
  const [purchaseOpen, setPurchaseOpen] = useState(false);
  const [paying, setPaying] = useState(null);

  // Seleciona a fatura atual (aberta) por padrão
  useEffect(() => {
    if (!invoices?.length || selected) return;
    const open = [...invoices].reverse().find((i) => i.effective_status === 'open');
    setSelected((open || invoices[0]).id);
  }, [invoices, selected]);

  const { data: invoice, loading: loadingInvoice, reload: reloadInvoice } = useAsync(
    () => (selected ? invoiceApi.get(selected) : Promise.resolve(null)), [selected],
  );

  const refresh = () => { reloadCard(); reloadInvoices(); reloadInvoice(); };
  const chronological = [...(invoices || [])].reverse();

  return (
    <Page
      title={card?.name || 'Cartão'}
      actions={card?.status === 'active' && <button type="button" className="btn btn--primary" onClick={() => setPurchaseOpen(true)}><ShoppingBag size={17} /><span>Nova compra</span></button>}
    >
      <Link to="/app/cartoes" className="row" style={{ gap: 4, fontWeight: 700, fontSize: 14, marginBottom: 16, width: 'fit-content' }}><ChevronLeft size={18} /> Cartões</Link>
      {!card ? <Spinner /> : (
        <div className="grid grid--dash" style={{ alignItems: 'start' }}>
          <div className="stack" style={{ gap: 20 }}>
            <div className="chips" role="tablist" aria-label="Faturas">
              {chronological.map((inv) => (
                <button key={inv.id} type="button" role="tab" aria-selected={selected === inv.id} className={`chip ${selected === inv.id ? 'active' : ''}`} onClick={() => setSelected(inv.id)}>
                  <span>{invoiceLabel(inv)}</span>
                  <small>{formatMoney(inv.total_amount)}</small>
                </button>
              ))}
            </div>

            {loading || loadingInvoice || !invoice ? <Spinner /> : (
              <div className="card card--flush">
                <div style={{ padding: 20 }} className="stack">
                  <div className="row row--between row--wrap">
                    <div>
                      <div className="kpi__label">Fatura de {invoiceLabel(invoice)}</div>
                      <div style={{ fontSize: 30, fontWeight: 800 }}>{formatMoney(invoice.total_amount)}</div>
                    </div>
                    <div className="row" style={{ gap: 8 }}>
                      <InvoiceBadge status={invoice.effective_status} />
                      {['closed', 'overdue'].includes(invoice.effective_status) && invoice.total_amount > 0 && (
                        <button type="button" className="btn btn--primary btn--sm" onClick={() => setPaying(invoice)}>Pagar fatura</button>
                      )}
                    </div>
                  </div>
                  <div className="row row--wrap subtle" style={{ gap: 18 }}>
                    <span>Fecha em {formatDate(invoice.closing_date)}</span>
                    <span>Vence em {formatDate(invoice.due_date)}</span>
                    {invoice.paid_at && <span className="text-income">Paga em {formatDate(invoice.paid_at)}{invoice.paymentAccount ? ` · ${invoice.paymentAccount.name}` : ''}</span>}
                  </div>
                </div>
                {!invoice.installments.length ? (
                  <EmptyState icon={Receipt} title="Nenhuma compra nesta fatura" />
                ) : (
                  <div className="list list--padded" style={{ borderTop: '1px solid var(--border)' }}>
                    {invoice.installments.map((i) => (
                      <div key={i.id} className="list-item" style={{ opacity: i.status === 'cancelled' ? 0.5 : 1 }}>
                        <CategoryIcon icon={i.purchase.category?.icon} color={i.purchase.category?.color} size="sm" />
                        <div className="grow">
                          <div className="list-item__title ellipsis">{i.purchase.description}</div>
                          <div className="list-item__meta">
                            <span>{formatDate(i.purchase.purchase_date, { day: '2-digit', month: 'short' })}</span>
                            {i.purchase.installments_count > 1 && <span>· Parcela {i.installment_number}/{i.purchase.installments_count}</span>}
                            {i.status === 'cancelled' && <span className="badge badge--muted">Cancelada</span>}
                          </div>
                        </div>
                        <div className="list-item__amount">{formatMoney(i.amount)}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="stack" style={{ gap: 20 }}>
            <CreditCardVisual card={card} />
            <div className="card stack">
              <div className="row row--between"><span className="muted">Limite total</span><strong>{formatMoney(card.credit_limit)}</strong></div>
              <div className="row row--between"><span className="muted">Comprometido</span><strong className="text-expense">{formatMoney(card.used_limit)}</strong></div>
              <Progress value={card.used_percent} />
              <div className="row row--between"><span className="muted">Disponível</span><strong className="text-income">{formatMoney(card.available_limit)}</strong></div>
              <div className="subtle">Fecha dia {card.closing_day} · vence dia {card.due_day} · paga com {card.account?.name}</div>
              <Link to={`/app/compras?card=${card.id}`} className="btn btn--secondary btn--sm">Ver compras deste cartão</Link>
            </div>
          </div>
        </div>
      )}

      <PurchaseForm open={purchaseOpen} defaultCardId={Number(id)} onClose={() => setPurchaseOpen(false)} onSaved={refresh} />
      <PayInvoiceModal invoice={paying} cardName={card?.name} defaultAccountId={card?.account_id} onClose={() => setPaying(null)} onPaid={refresh} />
    </Page>
  );
}
