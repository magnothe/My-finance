import { Link } from 'react-router-dom';
import { Logo, ThemeToggle } from '../components/ui';

/** Tela dividida: painel roxo com prévia do app + formulário. */
export default function AuthLayout({ children }) {
  return (
    <div className="auth">
      <aside className="auth__aside">
        <Link to="/" style={{ color: 'inherit' }}><Logo light /></Link>
        <div className="mock-phone" aria-hidden="true">
          <div className="mock-phone__balance">
            <div style={{ fontSize: 12, opacity: 0.8 }}>Saldo disponível</div>
            <div style={{ fontSize: 30, fontWeight: 800 }}>R$ 12.450,54</div>
          </div>
          <div className="mock-phone__bars">
            {[45, 70, 55, 95, 60, 85, 40, 75, 50, 90, 35, 65].map((h, i) => <span key={i} style={{ height: `${h}%` }} />)}
          </div>
        </div>
        <div>
          <h2>Sua vida financeira organizada em um só lugar.</h2>
          <p>Controle receitas, despesas, contas, metas e orçamentos com gráficos claros e regras financeiras confiáveis.</p>
        </div>
      </aside>
      <main className="auth__main">
        <div className="auth__theme"><ThemeToggle /></div>
        <div className="auth__card">
          <div className="mobile-only" style={{ marginBottom: 28 }}><Link to="/" style={{ color: 'inherit' }}><Logo /></Link></div>
          {children}
        </div>
      </main>
    </div>
  );
}
