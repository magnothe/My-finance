import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Users, UserCheck, UserPlus, Receipt, Wallet, Activity } from 'lucide-react';
import Page from '../../layouts/Page';
import { Spinner } from '../../components/ui';
import { useAsync } from '../../hooks/useAsync';
import { useChartColors } from '../../hooks/useChartColors';
import { adminApi } from '../../services/endpoints';
import { monthLabel } from '../../utils/format';

function Stat({ icon: Icon, label, value }) {
  return (
    <div className="card kpi">
      <div className="kpi__top">
        <span className="kpi__label">{label}</span>
        <span className="kpi__icon" style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}><Icon size={18} /></span>
      </div>
      <div className="kpi__value">{value}</div>
    </div>
  );
}

/** Indicadores agregados da plataforma — sem acesso a lançamentos individuais dos usuários. */
export default function AdminDashboard() {
  const colors = useChartColors();
  const { data, loading } = useAsync(() => adminApi.stats(), []);

  return (
    <Page title="Painel administrativo">
      {loading || !data ? <Spinner /> : (
        <div className="stack" style={{ gap: 20 }}>
          <div className="grid grid--3">
            <Stat icon={Users} label="Usuários cadastrados" value={data.users_total} />
            <Stat icon={UserCheck} label="Usuários ativos" value={data.users_active} />
            <Stat icon={UserPlus} label="Novos (30 dias)" value={data.users_new_30d} />
            <Stat icon={Activity} label="Usuários engajados (30 dias)" value={data.users_engaged_30d} />
            <Stat icon={Receipt} label="Lançamentos (30 dias)" value={data.transactions_30d} />
            <Stat icon={Wallet} label="Contas financeiras" value={data.accounts_total} />
          </div>
          <div className="card">
            <div className="card__header"><h3 className="card__title">Cadastros por mês</h3></div>
            <div style={{ height: 260 }}>
              <ResponsiveContainer>
                <BarChart data={data.signups_by_month} margin={{ left: -20 }}>
                  <CartesianGrid vertical={false} stroke={colors.grid} strokeDasharray="4 4" />
                  <XAxis dataKey="month" tickFormatter={monthLabel} tickLine={false} axisLine={false} tick={{ fill: colors.text, fontSize: 12 }} />
                  <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: colors.text, fontSize: 12 }} />
                  <Tooltip cursor={{ fill: colors.grid, opacity: 0.4 }} contentStyle={{ background: colors.surface, border: 'none', borderRadius: 12 }} labelFormatter={monthLabel} />
                  <Bar dataKey="total" name="Cadastros" fill={colors.expense} radius={[8, 8, 4, 4]} maxBarSize={36} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <p className="subtle">Por privacidade, o painel administrativo mostra apenas dados cadastrais e indicadores agregados — nunca os lançamentos financeiros dos usuários.</p>
        </div>
      )}
    </Page>
  );
}
