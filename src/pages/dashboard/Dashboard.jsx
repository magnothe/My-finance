import { useCallback, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, Area, AreaChart, PieChart, Pie, Cell,
} from 'recharts';
import {
  ArrowDownLeft, ArrowUpRight, ArrowLeftRight, History, Bell, Eye, EyeOff, ArrowDown, ArrowUp,
  Scale, Clock, CircleCheck, TriangleAlert, Target, Wallet, CreditCard,
} from 'lucide-react';
import Page, { openQuickAdd } from '../../layouts/Page';
import { useDataChanged } from '../../layouts/AppLayout';
import { ChartTooltip, EmptyState, MonthPicker, Progress, Spinner, ThemeToggle, CategoryIcon } from '../../components/ui';
import TransactionItem from '../../components/TransactionItem';
import { useAuth } from '../../contexts/AuthContext';
import { usePeriod } from '../../contexts/PeriodContext';
import { useToast } from '../../contexts/ToastContext';
import { useAsync } from '../../hooks/useAsync';
import { useChartColors } from '../../hooks/useChartColors';
import { dashboardApi, transactionApi } from '../../services/endpoints';
import { parseError } from '../../services/api';
import { formatCompact, formatMoney, initials, monthLabel, MONTHS, formatDate, todayIso } from '../../utils/format';

function Kpi({ icon: Icon, label, value, foot, tone = 'primary' }) {
  const colors = {
    primary: ['var(--primary-soft)', 'var(--primary)'],
    income: ['var(--income-soft)', 'var(--income)'],
    expense: ['var(--expense-soft)', 'var(--expense)'],
    warning: ['var(--warning-soft)', 'var(--warning)'],
  }[tone];
  return (
    <div className="card kpi">
      <div className="kpi__top">
        <span className="kpi__label">{label}</span>
        <span className="kpi__icon" style={{ background: colors[0], color: colors[1] }}><Icon size={18} /></span>
      </div>
      <div className="kpi__value">{value}</div>
      {foot && <div className="kpi__foot">{foot}</div>}
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const { period, shift } = usePeriod();
  const toast = useToast();
  const navigate = useNavigate();
  const colors = useChartColors();
  const [hidden, setHidden] = useState(() => localStorage.getItem('myfinance:hide-balance') === '1');

  const { data, loading, reload } = useAsync(async () => {
    const p = { month: period.month, year: period.year };
    const [summary, comparison, byCategory, cashFlow, recent, upcoming, overview] = await Promise.all([
      dashboardApi.summary(p),
      dashboardApi.comparison({ ...p, months: 7 }),
      dashboardApi.byCategory(p),
      dashboardApi.cashFlow({ ...p, months: 6 }),
      dashboardApi.recent(),
      dashboardApi.upcoming(),
      dashboardApi.overview(p),
    ]);
    return { summary, comparison, byCategory, cashFlow, recent, upcoming, overview };
  }, [period.month, period.year]);

  useDataChanged(useCallback(() => { reload(); }, [reload]));

  const toggleHidden = () => {
    setHidden((h) => {
      try { localStorage.setItem('myfinance:hide-balance', h ? '0' : '1'); } catch { /* ignore */ }
      return !h;
    });
  };
  const mask = (v) => (hidden ? 'R$ ••••••' : formatMoney(v));

  const settle = async (tx) => {
    try {
      await (tx.type === 'income' ? transactionApi.receive(tx.id, {}) : transactionApi.pay(tx.id, {}));
      toast.success(tx.type === 'income' ? 'Receita marcada como recebida.' : 'Despesa marcada como paga.');
      reload();
    } catch (err) { toast.error(parseError(err).message); }
  };

  const s = data?.summary;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite';
  const today = todayIso();

  return (
    <Page hideTopbar>
      {/* Hero no estilo da tela "Home" da referência */}
      <section className="hero" style={{ marginTop: 16 }}>
        <div className="hero__top">
          <div className="row">
            <span className="avatar">{initials(user?.name)}</span>
            <div>
              <div className="hero__greeting">{greeting},</div>
              <div className="hero__name">{user?.name?.split(' ')[0]}</div>
            </div>
          </div>
          <div className="row" style={{ gap: 8 }}>
            <ThemeToggle className="icon-btn icon-btn--glass" />
            <button type="button" className="icon-btn icon-btn--glass" aria-label="Contas a vencer" onClick={() => navigate('/app/despesas?status=pending')}>
              <Bell size={18} />
              {s?.expense.overdue > 0 && <span className="icon-btn__dot" />}
            </button>
          </div>
        </div>
        <div className="hero__balance">
          <button type="button" className="hero__label" onClick={toggleHidden}>
            Saldo disponível {hidden ? <EyeOff size={14} /> : <Eye size={14} />}
          </button>
          <div className="hero__value">{s ? mask(s.total_balance) : '—'}</div>
          {s && (
            <div className="hero__sub">
              <span><ArrowDown size={14} /> {mask(s.income.received)} recebidos</span>
              <span><ArrowUp size={14} /> {mask(s.expense.paid)} pagos</span>
            </div>
          )}
        </div>
      </section>

      <div className="quick-actions">
        <button type="button" className="quick-action" onClick={() => openQuickAdd('income')}>
          <span className="quick-action__icon"><ArrowDownLeft size={20} /></span>Receita
        </button>
        <button type="button" className="quick-action" onClick={() => openQuickAdd('expense')}>
          <span className="quick-action__icon"><ArrowUpRight size={20} /></span>Despesa
        </button>
        <Link to="/app/transferencias" className="quick-action">
          <span className="quick-action__icon"><ArrowLeftRight size={20} /></span>Transferir
        </Link>
        <Link to="/app/lancamentos" className="quick-action">
          <span className="quick-action__icon"><History size={20} /></span>Histórico
        </Link>
      </div>

      <div className="row row--between row--wrap" style={{ margin: '28px 0 16px' }}>
        <h2 style={{ fontSize: 20, fontWeight: 800 }}>Resumo de {MONTHS[period.month - 1].toLowerCase()}</h2>
        <MonthPicker period={period} onShift={shift} />
      </div>

      {loading && !data ? <Spinner /> : data && (
        <div className="stack" style={{ gap: 20 }}>
          <div className="grid grid--4">
            <Kpi icon={Scale} label="Resultado do mês" tone={s.result >= 0 ? 'income' : 'expense'}
              value={<span className={s.result >= 0 ? 'text-income' : 'text-expense'}>{formatMoney(s.result)}</span>}
              foot="Recebido − pago no período" />
            <Kpi icon={ArrowDownLeft} label="Receitas do mês" tone="income" value={formatMoney(s.income.forecast)}
              foot={`${formatMoney(s.income.received)} recebidos`} />
            <Kpi icon={ArrowUpRight} label="Despesas do mês" tone="expense" value={formatMoney(s.expense.forecast)}
              foot={`${formatMoney(s.expense.paid)} pagas${s.expense.card_pending ? ` · ${formatMoney(s.expense.card_pending)} no cartão` : ''}`} />
            <Kpi icon={Clock} label="Despesas pendentes" tone="warning" value={formatMoney(s.expense.pending)}
              foot={s.expense.overdue > 0 ? `${formatMoney(s.expense.overdue)} vencidas` : `${s.transactions_count} lançamentos no mês`} />
          </div>

          <div className="grid grid--dash">
            {/* Gráfico 1 – Receitas x Despesas (tela "Statistic") */}
            <div className="card">
              <div className="card__header">
                <h3 className="card__title">Receitas x Despesas</h3>
                <span className="badge badge--muted">Realizado · 7 meses</span>
              </div>
              <div style={{ height: 260 }}>
                <ResponsiveContainer>
                  <BarChart data={data.comparison} barGap={6} margin={{ left: -12, right: 4 }}>
                    <CartesianGrid vertical={false} stroke={colors.grid} strokeDasharray="4 4" />
                    <XAxis dataKey="month" tickFormatter={monthLabel} tickLine={false} axisLine={false} tick={{ fill: colors.text, fontSize: 12 }} />
                    <YAxis tickFormatter={formatCompact} tickLine={false} axisLine={false} tick={{ fill: colors.text, fontSize: 12 }} width={54} />
                    <Tooltip cursor={{ fill: colors.grid, opacity: 0.4 }} content={<ChartTooltip labelFormatter={monthLabel} />} />
                    <Bar dataKey="income" name="Receitas" fill={colors.income} radius={[8, 8, 8, 8]} maxBarSize={14} />
                    <Bar dataKey="expense" name="Despesas" fill={colors.expense} radius={[8, 8, 8, 8]} maxBarSize={14} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="legend">
                <span><i style={{ background: colors.income }} />Receitas</span>
                <span><i style={{ background: colors.expense }} />Despesas</span>
              </div>
            </div>

            <div className="stack" style={{ gap: 20 }}>
              <div className="grid grid--flow" style={{ gap: 14 }}>
                <div className="flow-card flow-card--income">
                  <span className="flow-card__ring" />
                  <span className="flow-card__badge"><ArrowDown size={16} /></span>
                  <ArrowDown className="flow-card__ghost" size={110} strokeWidth={2.5} />
                  <div>
                    <div className="flow-card__label">Receitas</div>
                    <div className="flow-card__value">{mask(s.income.received)}</div>
                  </div>
                </div>
                <div className="flow-card flow-card--expense">
                  <span className="flow-card__ring" />
                  <span className="flow-card__badge"><ArrowUp size={16} /></span>
                  <ArrowUp className="flow-card__ghost" size={110} strokeWidth={2.5} />
                  <div>
                    <div className="flow-card__label">Despesas</div>
                    <div className="flow-card__value">{mask(s.expense.paid)}</div>
                  </div>
                </div>
              </div>

              {/* Gráfico 2 – Despesas por categoria */}
              <div className="card">
                <div className="card__header"><h3 className="card__title">Despesas por categoria</h3></div>
                {data.byCategory.length === 0 ? (
                  <EmptyState title="Sem despesas pagas">Nenhuma despesa paga neste mês.</EmptyState>
                ) : (
                  <div className="row pie-legend" style={{ gap: 16, alignItems: 'center' }}>
                    <div style={{ width: 130, height: 130, flexShrink: 0 }}>
                      <ResponsiveContainer>
                        <PieChart>
                          <Pie data={data.byCategory} dataKey="total" nameKey="name" innerRadius={40} outerRadius={62} paddingAngle={3} stroke="none">
                            {data.byCategory.map((c) => <Cell key={c.category_id} fill={c.color} />)}
                          </Pie>
                          <Tooltip content={<ChartTooltip />} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="stack grow" style={{ gap: 8 }}>
                      {data.byCategory.slice(0, 5).map((c) => (
                        <div key={c.category_id} className="row" style={{ gap: 8, fontSize: 13 }}>
                          <i style={{ width: 9, height: 9, borderRadius: 3, background: c.color, flexShrink: 0 }} />
                          <span className="grow ellipsis">{c.name}</span>
                          <strong>{c.percent.toFixed(0)}%</strong>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid--dash">
            {/* Gráfico 3 – Evolução do saldo */}
            <div className="card">
              <div className="card__header">
                <h3 className="card__title">Evolução do saldo</h3>
                <span className="badge badge--muted">Fim de cada mês</span>
              </div>
              <div style={{ height: 240 }}>
                <ResponsiveContainer>
                  <AreaChart data={data.cashFlow} margin={{ left: -12, right: 4 }}>
                    <defs>
                      <linearGradient id="balanceFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={colors.line} stopOpacity={0.35} />
                        <stop offset="100%" stopColor={colors.line} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid vertical={false} stroke={colors.grid} strokeDasharray="4 4" />
                    <XAxis dataKey="month" tickFormatter={monthLabel} tickLine={false} axisLine={false} tick={{ fill: colors.text, fontSize: 12 }} />
                    <YAxis tickFormatter={formatCompact} tickLine={false} axisLine={false} tick={{ fill: colors.text, fontSize: 12 }} width={54} />
                    <Tooltip content={<ChartTooltip labelFormatter={monthLabel} />} />
                    <Area type="monotone" dataKey="balance" name="Saldo" stroke={colors.line} strokeWidth={3} fill="url(#balanceFill)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card">
              <div className="card__header">
                <h3 className="card__title">Próximos vencimentos</h3>
                <Link to="/app/despesas?status=pending" className="card__link">Ver todos</Link>
              </div>
              {data.overview.invoices_to_pay.map((inv) => (
                <div key={`inv-${inv.id}`} className={`alert ${inv.effective_status === 'overdue' ? 'alert--danger' : 'alert--warning'}`} style={{ alignItems: 'center', marginBottom: 10 }}>
                  <CreditCard size={18} />
                  <span className="grow">Fatura {inv.card?.name}: <strong>{formatMoney(inv.total_amount)}</strong> · vence {formatDate(inv.due_date, { day: '2-digit', month: 'short' })}</span>
                  <Link to="/app/faturas" className="btn btn--primary btn--sm">Pagar</Link>
                </div>
              ))}
              {data.upcoming.length === 0 ? (
                <EmptyState icon={CircleCheck} title="Tudo em dia!">Nenhuma despesa pendente.</EmptyState>
              ) : (
                <div className="list">
                  {data.upcoming.map((tx) => {
                    const due = tx.due_date || tx.competence_date;
                    return (
                      <div key={tx.id} className="list-item">
                        <CategoryIcon icon={tx.category?.icon} color={tx.category?.color} size="sm" />
                        <div className="grow">
                          <div className="list-item__title ellipsis">{tx.description}</div>
                          <div className="list-item__meta" style={{ color: due < today ? 'var(--expense)' : undefined }}>
                            {due < today ? 'Venceu' : 'Vence'} em {formatDate(due, { day: '2-digit', month: 'short' })}
                          </div>
                        </div>
                        <div className="list-item__amount">{formatMoney(tx.amount)}</div>
                        <button type="button" className="btn btn--soft btn--sm" onClick={() => settle(tx)}>Pagar</button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="grid grid--dash">
            <div className="card">
              <div className="card__header">
                <h3 className="card__title">Últimas movimentações</h3>
                <Link to="/app/lancamentos" className="card__link">Ver histórico</Link>
              </div>
              {data.recent.length === 0 ? (
                <EmptyState icon={Wallet} title="Nenhum lançamento ainda"
                  action={<button type="button" className="btn btn--primary btn--sm" onClick={() => openQuickAdd('expense')}>Adicionar lançamento</button>}>
                  Cadastre receitas e despesas para ver seu resumo aqui.
                </EmptyState>
              ) : (
                <div className="list">
                  {data.recent.slice(0, 6).map((tx) => <TransactionItem key={tx.id} tx={tx} compact />)}
                </div>
              )}
            </div>

            <div className="stack" style={{ gap: 20 }}>
              {/* Gráfico 4 – Despesas mensais */}
              <div className="card">
                <div className="card__header">
                  <h3 className="card__title">Despesas mensais</h3>
                </div>
                <div style={{ height: 150 }}>
                  <ResponsiveContainer>
                    <BarChart data={data.comparison} margin={{ left: -20, right: 0 }}>
                      <XAxis dataKey="month" tickFormatter={monthLabel} tickLine={false} axisLine={false} tick={{ fill: colors.text, fontSize: 11 }} />
                      <YAxis hide />
                      <Tooltip cursor={{ fill: colors.grid, opacity: 0.4 }} content={<ChartTooltip labelFormatter={monthLabel} />} />
                      <Bar dataKey="expense" name="Despesas" fill={colors.expense} radius={[8, 8, 4, 4]} maxBarSize={22} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="card">
                <div className="card__header">
                  <h3 className="card__title">Metas e orçamento</h3>
                  <Link to="/app/metas" className="card__link">Metas</Link>
                </div>
                <div className="stack" style={{ gap: 14 }}>
                  {data.overview.budget_alerts.map((a) => (
                    <div key={a.id} className={`alert ${a.alert === 'exceeded' ? 'alert--danger' : 'alert--warning'}`}>
                      <TriangleAlert size={18} />
                      <span>
                        {a.category?.name}: {a.alert === 'exceeded' ? 'limite ultrapassado' : `${a.percent.toFixed(0)}% do limite usado`}
                        {' '}({formatMoney(a.spent)} de {formatMoney(a.limit_amount)})
                      </span>
                    </div>
                  ))}
                  {data.overview.goals.length === 0 && data.overview.budget_alerts.length === 0 && (
                    <EmptyState icon={Target} title="Sem metas ativas" action={<Link to="/app/metas" className="btn btn--soft btn--sm">Criar meta</Link>} />
                  )}
                  {data.overview.goals.map((g) => (
                    <div key={g.id} className="stack stack--sm">
                      <div className="row row--between" style={{ fontSize: 14 }}>
                        <strong className="ellipsis">{g.name}</strong>
                        <span className="subtle">{g.progress_display.toFixed(0)}%</span>
                      </div>
                      <Progress value={g.progress_display} tone={g.progress >= 100 ? 'success' : ''} />
                      <div className="subtle">{formatMoney(g.accumulated_amount)} de {formatMoney(g.target_amount)}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </Page>
  );
}
