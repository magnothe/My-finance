import { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Download, Printer, FileText } from 'lucide-react';
import Page from '../../layouts/Page';
import { ChartTooltip, EmptyState, Field, Progress, Segmented, Spinner, StatusBadge } from '../../components/ui';
import { usePeriod } from '../../contexts/PeriodContext';
import { useToast } from '../../contexts/ToastContext';
import { useAsync } from '../../hooks/useAsync';
import { useChartColors } from '../../hooks/useChartColors';
import { accountApi, categoryApi, reportApi } from '../../services/endpoints';
import { parseError } from '../../services/api';
import { formatCompact, formatDate, formatMoney, monthBounds, monthLabel } from '../../utils/format';

const TABS = [
  { value: 'expense', label: 'Despesas' },
  { value: 'income', label: 'Receitas' },
  { value: 'cash-flow', label: 'Fluxo de caixa' },
  { value: 'cards', label: 'Cartões' },
  { value: 'goals', label: 'Metas' },
];

export default function Reports() {
  const toast = useToast();
  const { period } = usePeriod();
  const colors = useChartColors();
  const [tab, setTab] = useState('expense');
  const [filters, setFilters] = useState({ ...monthBounds(period), category_id: '', account_id: '', status: '' });
  const [exporting, setExporting] = useState(false);

  const { data: options } = useAsync(async () => {
    const [accounts, categories] = await Promise.all([accountApi.list({ status: 'all' }), categoryApi.list({ status: 'all' })]);
    return { accounts: accounts.data, categories };
  }, []);

  // RN076: filtros combinados — só envia os preenchidos
  const query = useMemo(() => Object.fromEntries(Object.entries(filters).filter(([, v]) => v)), [filters]);
  const { data, loading, error } = useAsync(() => {
    if (tab === 'income') return reportApi.income(query);
    if (tab === 'expense') return reportApi.expenses(query);
    if (tab === 'cash-flow') return reportApi.cashFlow({ start_date: query.start_date, end_date: query.end_date, account_id: query.account_id });
    if (tab === 'cards') return reportApi.cards({ start_date: query.start_date, end_date: query.end_date });
    return reportApi.goals();
  }, [tab, JSON.stringify(query)]);

  const set = (k) => (e) => setFilters((f) => ({ ...f, [k]: e.target.value }));
  const isTx = tab === 'income' || tab === 'expense';

  // RN078: exportação respeita os mesmos filtros
  const exportCsv = async () => {
    setExporting(true);
    try {
      const res = await reportApi.csv({ ...query, type: tab });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `myfinance_${tab}_${filters.start_date}_${filters.end_date}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(parseError(err).message);
    } finally {
      setExporting(false);
    }
  };

  const categories = (options?.categories || []).filter((c) => c.type === tab);

  return (
    <Page
      title="Relatórios"
      actions={(
        <>
          {isTx && <button type="button" className="btn btn--secondary" onClick={exportCsv} disabled={exporting}><Download size={17} /><span>CSV</span></button>}
          <button type="button" className="btn btn--secondary desktop-only" onClick={() => window.print()}><Printer size={17} /><span>PDF</span></button>
        </>
      )}
    >
      <div className="toolbar"><Segmented value={tab} onChange={setTab} options={TABS} /></div>

      {tab !== 'goals' && (
        <div className="card" style={{ marginBottom: 20 }}>
          <div className="grid grid--4" style={{ gap: 12 }}>
            <Field label="De"><input type="date" className="input" value={filters.start_date} onChange={set('start_date')} /></Field>
            <Field label="Até"><input type="date" className="input" value={filters.end_date} onChange={set('end_date')} /></Field>
            {tab !== 'cards' && <Field label="Conta">
              <select className="select" value={filters.account_id} onChange={set('account_id')}>
                <option value="">Todas</option>
                {(options?.accounts || []).map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            </Field>}
            {isTx && (
              <Field label="Categoria">
                <select className="select" value={filters.category_id} onChange={set('category_id')}>
                  <option value="">Todas</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </Field>
            )}
            {isTx && (
              <Field label="Status">
                <select className="select" value={filters.status} onChange={set('status')}>
                  <option value="">Todos (exceto cancelados)</option>
                  <option value="pending">Pendentes (previsto)</option>
                  {tab === 'expense' && <option value="overdue">Vencidas</option>}
                  <option value={tab === 'income' ? 'received' : 'paid'}>{tab === 'income' ? 'Recebidas' : 'Pagas'} (realizado)</option>
                </select>
              </Field>
            )}
          </div>
        </div>
      )}

      {error ? <div className="alert alert--danger">{parseError(error).message}</div>
        : loading || !data ? <Spinner />
          : isTx ? <TransactionsReport data={data} type={tab} colors={colors} />
            : tab === 'cash-flow' ? <CashFlowReport data={data} colors={colors} />
              : tab === 'cards' ? <CardsReport data={data} />
                : <GoalsReport data={data} />}
    </Page>
  );
}

function TransactionsReport({ data, type, colors }) {
  const t = data.totals;
  const tone = type === 'income' ? 'text-income' : 'text-expense';
  if (!t.count) return <div className="card"><EmptyState icon={FileText} title="Sem dados no período">Ajuste os filtros para ver o relatório.</EmptyState></div>;
  return (
    <div className="stack" style={{ gap: 20 }}>
      <div className="grid grid--4">
        <div className="card kpi"><span className="kpi__label">Total</span><span className={`kpi__value ${tone}`}>{formatMoney(t.total)}</span><span className="kpi__foot">{t.count} lançamentos</span></div>
        <div className="card kpi"><span className="kpi__label">Realizado</span><span className="kpi__value">{formatMoney(t.realized)}</span><span className="kpi__foot">{type === 'income' ? 'Recebido' : 'Pago'}</span></div>
        <div className="card kpi"><span className="kpi__label">Previsto</span><span className="kpi__value">{formatMoney(t.forecast)}</span><span className="kpi__foot">Pendente</span></div>
        <div className="card kpi"><span className="kpi__label">{type === 'expense' ? 'Vencido' : 'Categorias'}</span><span className="kpi__value">{type === 'expense' ? formatMoney(t.overdue) : data.by_category.length}</span></div>
      </div>

      <div className="grid grid--2">
        <div className="card">
          <div className="card__header"><h3 className="card__title">Por categoria</h3></div>
          <div className="row pie-legend" style={{ gap: 16, alignItems: 'center' }}>
            <div style={{ width: 160, height: 160, flexShrink: 0 }}>
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={data.by_category} dataKey="total" nameKey="name" innerRadius={48} outerRadius={76} paddingAngle={2} stroke="none">
                    {data.by_category.map((c) => <Cell key={c.category_id} fill={c.color} />)}
                  </Pie>
                  <Tooltip content={<ChartTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="stack grow" style={{ gap: 8 }}>
              {data.by_category.map((c) => (
                <div key={c.category_id} className="row" style={{ gap: 8, fontSize: 13 }}>
                  <i style={{ width: 9, height: 9, borderRadius: 3, background: c.color, flexShrink: 0 }} />
                  <span className="grow ellipsis">{c.name}</span>
                  <strong>{formatMoney(c.total)}</strong>
                  <span className="subtle" style={{ width: 42, textAlign: 'right' }}>{c.percent.toFixed(0)}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="card">
          <div className="card__header"><h3 className="card__title">Por mês</h3></div>
          <div style={{ height: 200 }}>
            <ResponsiveContainer>
              <BarChart data={data.by_month} margin={{ left: -12 }}>
                <CartesianGrid vertical={false} stroke={colors.grid} strokeDasharray="4 4" />
                <XAxis dataKey="month" tickFormatter={monthLabel} tickLine={false} axisLine={false} tick={{ fill: colors.text, fontSize: 12 }} />
                <YAxis tickFormatter={formatCompact} tickLine={false} axisLine={false} tick={{ fill: colors.text, fontSize: 12 }} width={54} />
                <Tooltip cursor={{ fill: colors.grid, opacity: 0.4 }} content={<ChartTooltip labelFormatter={monthLabel} />} />
                <Bar dataKey="realized" name="Realizado" stackId="a" fill={type === 'income' ? colors.income : colors.expense} maxBarSize={28} />
                <Bar dataKey="forecast" name="Previsto" stackId="a" fill={colors.grid} radius={[8, 8, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="card card--flush">
        <div className="card__header" style={{ paddingBottom: 14 }}><h3 className="card__title">{type === 'expense' ? 'Maiores despesas' : 'Maiores receitas'}</h3></div>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Data</th><th>Descrição</th><th className="hide-sm">Categoria</th><th className="hide-sm">Conta</th><th className="hide-sm">Status</th><th className="right">Valor</th></tr></thead>
            <tbody>
              {data.top.map((tx) => (
                <tr key={tx.id}>
                  <td>{formatDate(tx.competence_date, { day: '2-digit', month: 'short' })}</td>
                  <td>{tx.description}</td>
                  <td className="hide-sm">{tx.category?.name}</td>
                  <td className="hide-sm">{tx.account?.name}</td>
                  <td className="hide-sm"><StatusBadge status={tx.effective_status} /></td>
                  <td className={`right ${tone}`} style={{ fontWeight: 700 }}>{formatMoney(tx.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function CashFlowReport({ data, colors }) {
  return (
    <div className="stack" style={{ gap: 20 }}>
      <div className="grid grid--4">
        <div className="card kpi"><span className="kpi__label">Saldo inicial</span><span className="kpi__value">{formatMoney(data.initial_balance)}</span></div>
        <div className="card kpi"><span className="kpi__label">Entradas realizadas</span><span className="kpi__value text-income">{formatMoney(data.inflow)}</span></div>
        <div className="card kpi"><span className="kpi__label">Saídas realizadas</span><span className="kpi__value text-expense">{formatMoney(data.outflow)}</span></div>
        <div className="card kpi"><span className="kpi__label">Saldo final</span><span className="kpi__value">{formatMoney(data.final_balance)}</span></div>
      </div>
      <div className="card">
        <div className="card__header"><h3 className="card__title">Saldo diário</h3><span className="subtle">Apenas valores efetivados</span></div>
        {!data.daily.length ? <EmptyState title="Sem movimentações no período" /> : (
          <div style={{ height: 280 }}>
            <ResponsiveContainer>
              <LineChart data={data.daily} margin={{ left: -12, right: 8 }}>
                <CartesianGrid vertical={false} stroke={colors.grid} strokeDasharray="4 4" />
                <XAxis dataKey="date" tickFormatter={(d) => formatDate(d, { day: '2-digit', month: '2-digit' })} tickLine={false} axisLine={false} tick={{ fill: colors.text, fontSize: 12 }} />
                <YAxis tickFormatter={formatCompact} tickLine={false} axisLine={false} tick={{ fill: colors.text, fontSize: 12 }} width={54} />
                <Tooltip content={<ChartTooltip labelFormatter={(d) => formatDate(d)} />} />
                <Line type="monotone" dataKey="balance" name="Saldo" stroke={colors.line} strokeWidth={3} dot={false} />
                <Line type="monotone" dataKey="inflow" name="Entradas" stroke={colors.positive} strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="outflow" name="Saídas" stroke={colors.negative} strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}

function CardsReport({ data }) {
  const t = data.totals;
  return (
    <div className="stack" style={{ gap: 20 }}>
      <div className="grid grid--4">
        <div className="card kpi"><span className="kpi__label">Limite total</span><span className="kpi__value">{formatMoney(t.credit_limit)}</span></div>
        <div className="card kpi"><span className="kpi__label">Limite comprometido</span><span className="kpi__value text-expense">{formatMoney(t.committed)}</span></div>
        <div className="card kpi"><span className="kpi__label">Faturas no período</span><span className="kpi__value">{formatMoney(t.invoices_total)}</span></div>
        <div className="card kpi"><span className="kpi__label">Pagamentos realizados</span><span className="kpi__value text-income">{formatMoney(t.paid)}</span></div>
      </div>
      <div className="grid grid--2">
        <div className="card">
          <div className="card__header"><h3 className="card__title">Limite por cartão</h3></div>
          <div className="stack">
            {data.cards.map((c) => (
              <div key={c.id} className="stack stack--sm">
                <div className="row row--between"><strong>{c.name}</strong><span className="subtle">{formatMoney(c.used_limit)} / {formatMoney(c.credit_limit)}</span></div>
                <Progress value={c.used_percent} />
              </div>
            ))}
            {!data.cards.length && <EmptyState title="Nenhum cartão" />}
          </div>
        </div>
        <div className="card">
          <div className="card__header"><h3 className="card__title">Faturas com vencimento no período</h3></div>
          {!data.invoices.length ? <EmptyState title="Nenhuma fatura no período" /> : (
            <div className="list">
              {data.invoices.map((i) => (
                <div key={i.id} className="list-item">
                  <div className="grow">
                    <div className="list-item__title">{i.card?.name} · {String(i.reference_month).padStart(2, '0')}/{i.reference_year}</div>
                    <div className="list-item__meta">Vence {formatDate(i.due_date)}{i.paid_at ? ` · paga ${formatDate(i.paid_at)}` : ''}</div>
                  </div>
                  <span className={`badge ${i.status === 'paid' ? 'badge--success' : 'badge--warning'}`}>{i.status === 'paid' ? 'Paga' : 'A pagar'}</span>
                  <div className="list-item__amount">{formatMoney(i.total_amount)}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="card card--flush">
        <div className="card__header" style={{ paddingBottom: 14 }}><h3 className="card__title">Compras no período</h3></div>
        {!data.purchases.length ? <EmptyState title="Nenhuma compra no período" /> : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Data</th><th>Descrição</th><th className="hide-sm">Cartão</th><th className="hide-sm">Parcelas</th><th className="right">Total</th></tr></thead>
              <tbody>
                {data.purchases.map((p) => (
                  <tr key={p.id} style={{ opacity: p.status === 'cancelled' ? 0.5 : 1 }}>
                    <td>{formatDate(p.purchase_date, { day: '2-digit', month: 'short' })}</td>
                    <td>{p.description}</td>
                    <td className="hide-sm">{p.card?.name}</td>
                    <td className="hide-sm">{p.paid_installments}/{p.installments_count} pagas</td>
                    <td className="right" style={{ fontWeight: 700 }}>{formatMoney(p.total_amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function GoalsReport({ data }) {
  const groups = [['Em andamento', data.in_progress], ['Concluídas', data.completed], ['Arquivadas', data.archived]];
  return (
    <div className="stack" style={{ gap: 20 }}>
      <div className="grid grid--3">
        <div className="card kpi"><span className="kpi__label">Total das metas</span><span className="kpi__value">{formatMoney(data.totals.target)}</span></div>
        <div className="card kpi"><span className="kpi__label">Total acumulado</span><span className="kpi__value text-income">{formatMoney(data.totals.accumulated)}</span></div>
        <div className="card kpi"><span className="kpi__label">Concluídas</span><span className="kpi__value">{data.completed.length}</span></div>
      </div>
      {groups.filter(([, list]) => list.length).map(([title, list]) => (
        <div key={title} className="card">
          <div className="card__header"><h3 className="card__title">{title}</h3></div>
          <div className="stack">
            {list.map((g) => (
              <div key={g.id} className="stack stack--sm">
                <div className="row row--between"><strong>{g.name}</strong><span className="subtle">{formatMoney(g.accumulated_amount)} / {formatMoney(g.target_amount)} · {g.progress.toFixed(0)}%</span></div>
                <Progress value={g.progress_display} tone={g.progress >= 100 ? 'success' : ''} />
              </div>
            ))}
          </div>
        </div>
      ))}
      {!groups.some(([, l]) => l.length) && <div className="card"><EmptyState title="Nenhuma meta cadastrada" /></div>}
    </div>
  );
}
