import { Link } from 'react-router-dom';
import { ChartPie, ShieldCheck, Target, Wallet, ArrowLeftRight, PiggyBank, ArrowDown, ArrowUp } from 'lucide-react';
import { Logo, ThemeToggle } from '../components/ui';
import { useAuth } from '../contexts/AuthContext';

const FEATURES = [
  { icon: Wallet, title: 'Todas as contas juntas', text: 'Conta corrente, poupança, carteira e dinheiro em espécie com saldo sempre atualizado.' },
  { icon: ChartPie, title: 'Dashboards claros', text: 'Veja para onde o dinheiro vai com gráficos de categorias, comparativo mensal e evolução do saldo.' },
  { icon: PiggyBank, title: 'Orçamento mensal', text: 'Defina limites por categoria e receba alertas ao chegar em 80% e ao estourar o limite.' },
  { icon: Target, title: 'Metas financeiras', text: 'Acompanhe aportes e retiradas até realizar a viagem, o notebook ou a reserva de emergência.' },
  { icon: ArrowLeftRight, title: 'Transferências', text: 'Movimente dinheiro entre suas contas sem bagunçar o relatório de receitas e despesas.' },
  { icon: ShieldCheck, title: 'Seguro e privado', text: 'Senhas criptografadas, autenticação JWT e seus dados visíveis apenas para você.' },
];

export default function Landing() {
  const { user } = useAuth();
  return (
    <div className="landing">
      <nav className="landing__nav">
        <Logo />
        <div className="row" style={{ marginLeft: 'auto', gap: 8 }}>
          <ThemeToggle />
          {user ? (
            <Link to="/app" className="btn btn--primary">Abrir app</Link>
          ) : (
            <>
              <Link to="/login" className="btn btn--ghost">Entrar</Link>
              <Link to="/cadastro" className="btn btn--primary">Criar conta</Link>
            </>
          )}
        </div>
      </nav>

      <section className="landing__hero">
        <div className="stack" style={{ gap: 22 }}>
          <span className="badge badge--primary" style={{ alignSelf: 'flex-start' }}>Gestão financeira pessoal</span>
          <h1>Tenha controle do seu dinheiro e <em>alcance seus objetivos</em>.</h1>
          <p className="muted" style={{ fontSize: 17, maxWidth: 520 }}>
            Receitas, despesas, contas, orçamentos e metas organizados em um só lugar — no computador, tablet ou celular.
          </p>
          <div className="row row--wrap">
            <Link to={user ? '/app' : '/cadastro'} className="btn btn--primary btn--lg">Começar agora</Link>
            {!user && <Link to="/login" className="btn btn--secondary btn--lg">Já tenho conta</Link>}
          </div>
        </div>

        <div className="landing__showcase" aria-hidden="true">
          <div className="mock-phone" style={{ margin: 0 }}>
            <div className="mock-phone__balance">
              <div style={{ fontSize: 12, opacity: 0.8 }}>Saldo total</div>
              <div style={{ fontSize: 30, fontWeight: 800 }}>R$ 21.350,54</div>
            </div>
            <div className="mock-phone__bars">
              {[50, 80, 45, 95, 60, 70, 35, 85, 55, 75, 40, 90].map((h, i) => <span key={i} style={{ height: `${h}%` }} />)}
            </div>
            <div className="row" style={{ marginTop: 16, gap: 10 }}>
              <div className="flow-card flow-card--income" style={{ minHeight: 90, flex: 1, padding: 12 }}>
                <span className="flow-card__badge"><ArrowDown size={14} /></span>
                <div style={{ fontSize: 13, fontWeight: 800 }}>R$ 18.548</div>
              </div>
              <div className="flow-card flow-card--expense" style={{ minHeight: 90, flex: 1, padding: 12 }}>
                <span className="flow-card__badge"><ArrowUp size={14} /></span>
                <div style={{ fontSize: 13, fontWeight: 800 }}>R$ 1.445</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="landing__features">
        {FEATURES.map((f) => (
          <div key={f.title} className="card">
            <div className="feature__icon"><f.icon size={22} /></div>
            <h3 style={{ fontSize: 17, marginBottom: 6 }}>{f.title}</h3>
            <p className="muted" style={{ fontSize: 14 }}>{f.text}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
