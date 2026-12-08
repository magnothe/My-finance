import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Wallet, Tags, ArrowDownLeft, ArrowUpRight, ArrowLeftRight, Target, PiggyBank, ChartPie,
  User, Settings, LogOut, Plus, Menu, ShieldCheck, Users, House, ChartColumn, Sun, Moon,
  Repeat, CreditCard, FileText, ShoppingBag,
} from 'lucide-react';
import { Logo } from '../components/ui';
import TransactionForm from '../components/TransactionForm';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { initials } from '../utils/format';

export const NAV = [
  { section: 'Visão geral' },
  { to: '/app', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/app/relatorios', label: 'Relatórios', icon: ChartPie },
  { section: 'Movimentações' },
  { to: '/app/receitas', label: 'Receitas', icon: ArrowDownLeft },
  { to: '/app/despesas', label: 'Despesas', icon: ArrowUpRight },
  { to: '/app/transferencias', label: 'Transferências', icon: ArrowLeftRight },
  { to: '/app/recorrencias', label: 'Recorrentes', icon: Repeat },
  { section: 'Cartões' },
  { to: '/app/cartoes', label: 'Cartões de crédito', icon: CreditCard },
  { to: '/app/faturas', label: 'Faturas', icon: FileText },
  { to: '/app/compras', label: 'Compras parceladas', icon: ShoppingBag },
  { section: 'Organização' },
  { to: '/app/contas', label: 'Contas', icon: Wallet },
  { to: '/app/categorias', label: 'Categorias', icon: Tags },
  { to: '/app/orcamentos', label: 'Orçamentos', icon: PiggyBank },
  { to: '/app/metas', label: 'Metas', icon: Target },
];

const ADMIN_NAV = [
  { section: 'Administração' },
  { to: '/admin', label: 'Painel admin', icon: ShieldCheck, end: true },
  { to: '/admin/usuarios', label: 'Usuários', icon: Users },
  { to: '/admin/categorias', label: 'Categorias padrão', icon: Tags },
];

/** Dispara um evento global para as páginas recarregarem dados após um lançamento rápido. */
export const notifyDataChanged = () => window.dispatchEvent(new Event('myfinance:changed'));
export function useDataChanged(callback) {
  useEffect(() => {
    window.addEventListener('myfinance:changed', callback);
    return () => window.removeEventListener('myfinance:changed', callback);
  }, [callback]);
}

export default function AppLayout() {
  const { user, isAdmin, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [drawer, setDrawer] = useState(false);
  const [quickAdd, setQuickAdd] = useState(null);

  useEffect(() => { setDrawer(false); }, [location.pathname]);

  useEffect(() => {
    const open = (e) => setQuickAdd(e.detail || 'expense');
    window.addEventListener('myfinance:quick-add', open);
    return () => window.removeEventListener('myfinance:quick-add', open);
  }, []);

  const handleLogout = () => { logout(); navigate('/login'); };
  const items = isAdmin ? [...NAV, ...ADMIN_NAV] : NAV;

  return (
    <div className="app">
      <aside className="sidebar">
        <Logo />
        <nav className="sidebar__nav" aria-label="Menu principal">
          {items.map((item) => (item.section
            ? <div key={item.section} className="sidebar__section">{item.section}</div>
            : (
              <NavLink key={item.to} to={item.to} end={item.end} className="nav-link">
                <item.icon size={19} /> {item.label}
              </NavLink>
            )))}
        </nav>
        <div className="sidebar__footer">
          <button type="button" className="btn btn--primary btn--block" style={{ marginBottom: 8 }} onClick={() => setQuickAdd('expense')}>
            <Plus size={18} /> Novo lançamento
          </button>
          <NavLink to="/app/perfil" className="nav-link"><User size={19} /> Perfil</NavLink>
          <NavLink to="/app/configuracoes" className="nav-link"><Settings size={19} /> Configurações</NavLink>
          <button type="button" className="nav-link" onClick={handleLogout}><LogOut size={19} /> Sair</button>
          <div className="sidebar__user">
            <span className="avatar avatar--sm">{initials(user?.name)}</span>
            <div className="grow">
              <div className="ellipsis" style={{ fontWeight: 700, fontSize: 13.5 }}>{user?.name}</div>
              <div className="subtle ellipsis" style={{ fontSize: 12 }}>{user?.email}</div>
            </div>
          </div>
        </div>
      </aside>

      <div className="main">
        <Outlet />
      </div>

      {/* Navegação inferior no celular, como na referência */}
      <nav className="bottom-nav" aria-label="Navegação">
        <NavLink to="/app" end className="bottom-nav__item"><House size={22} />Início</NavLink>
        <NavLink to="/app/relatorios" className="bottom-nav__item"><ChartColumn size={22} />Relatórios</NavLink>
        <button type="button" className="fab" onClick={() => setQuickAdd('expense')} aria-label="Novo lançamento"><Plus size={26} /></button>
        <NavLink to="/app/despesas" className="bottom-nav__item"><ArrowUpRight size={22} />Despesas</NavLink>
        <button type="button" className="bottom-nav__item" onClick={() => setDrawer(true)}><Menu size={22} />Menu</button>
      </nav>

      {drawer && (
        <>
          <div className="drawer-overlay" onClick={() => setDrawer(false)} />
          <div className="drawer" role="dialog" aria-label="Menu">
            <div className="drawer__handle" />
            <div className="row" style={{ marginBottom: 16 }}>
              <span className="avatar avatar--sm">{initials(user?.name)}</span>
              <div className="grow">
                <div style={{ fontWeight: 800 }}>{user?.name}</div>
                <div className="subtle">{user?.email}</div>
              </div>
            </div>
            <div className="drawer__grid">
              {items.filter((i) => !i.section).map((item) => (
                <NavLink key={item.to} to={item.to} end={item.end}><item.icon size={22} />{item.label}</NavLink>
              ))}
              <NavLink to="/app/perfil"><User size={22} />Perfil</NavLink>
              <NavLink to="/app/configuracoes"><Settings size={22} />Configurações</NavLink>
              <button type="button" onClick={toggle}>
                {theme === 'dark' ? <Sun size={22} /> : <Moon size={22} />}
                {theme === 'dark' ? 'Tema claro' : 'Tema escuro'}
              </button>
              <button type="button" onClick={handleLogout}><LogOut size={22} />Sair</button>
            </div>
          </div>
        </>
      )}

      <TransactionForm
        open={!!quickAdd}
        defaultType={quickAdd || 'expense'}
        onClose={() => setQuickAdd(null)}
        onSaved={notifyDataChanged}
      />
    </div>
  );
}
