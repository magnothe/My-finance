import { Bell } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ThemeToggle } from '../components/ui';

/** Cabeçalho + área de conteúdo padrão das páginas autenticadas. */
export default function Page({ title, actions, children, hideTopbar = false }) {
  const navigate = useNavigate();
  return (
    <>
      {!hideTopbar && (
        <header className="topbar">
          <h1 className="topbar__title ellipsis">{title}</h1>
          <div className="topbar__actions">
            {actions}
            <ThemeToggle />
            <button type="button" className="icon-btn desktop-only" aria-label="Próximos vencimentos" onClick={() => navigate('/app/despesas?status=pending')}>
              <Bell size={18} />
            </button>
          </div>
        </header>
      )}
      <main className="content">{children}</main>
    </>
  );
}

/** Abre o formulário rápido de lançamento a partir de qualquer página. */
export const openQuickAdd = (type = 'expense') => window.dispatchEvent(new CustomEvent('myfinance:quick-add', { detail: type }));
