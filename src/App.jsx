import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from './contexts/ThemeContext';
import { AuthProvider } from './contexts/AuthContext';
import { ToastProvider } from './contexts/ToastContext';
import { PeriodProvider } from './contexts/PeriodContext';
import { AdminRoute, PrivateRoute, PublicOnlyRoute } from './routes/guards';
import AppLayout from './layouts/AppLayout';
import { Spinner } from './components/ui';

import Landing from './pages/Landing';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import ForgotPassword from './pages/auth/ForgotPassword';
import ResetPassword from './pages/auth/ResetPassword';
import Dashboard from './pages/dashboard/Dashboard';

// Páginas carregadas sob demanda (code splitting)
const Transactions = lazy(() => import('./pages/transactions/Transactions'));
const Accounts = lazy(() => import('./pages/accounts/Accounts'));
const Categories = lazy(() => import('./pages/categories/Categories'));
const Transfers = lazy(() => import('./pages/transfers/Transfers'));
const Goals = lazy(() => import('./pages/goals/Goals'));
const Budgets = lazy(() => import('./pages/budgets/Budgets'));
const Reports = lazy(() => import('./pages/reports/Reports'));
const Profile = lazy(() => import('./pages/profile/Profile'));
const Settings = lazy(() => import('./pages/profile/Settings'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const AdminUsers = lazy(() => import('./pages/admin/AdminUsers'));
const AdminCategories = lazy(() => import('./pages/admin/AdminCategories'));
const NotFound = lazy(() => import('./pages/NotFound'));
const CreditCards = lazy(() => import('./pages/credit-cards/CreditCards'));
const CardDetail = lazy(() => import('./pages/credit-cards/CardDetail'));
const Purchases = lazy(() => import('./pages/credit-cards/Purchases'));
const Invoices = lazy(() => import('./pages/credit-cards/Invoices'));
const Recurrences = lazy(() => import('./pages/recurrences/Recurrences'));

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <PeriodProvider>
            <BrowserRouter>
              <Suspense fallback={<div className="page-loading"><Spinner block={false} /></div>}>
                <Routes>
                  <Route path="/" element={<Landing />} />
                  <Route element={<PublicOnlyRoute />}>
                    <Route path="/login" element={<Login />} />
                    <Route path="/cadastro" element={<Register />} />
                    <Route path="/recuperar-senha" element={<ForgotPassword />} />
                  </Route>
                  <Route path="/redefinir-senha" element={<ResetPassword />} />

                  <Route element={<PrivateRoute />}>
                    <Route element={<AppLayout />}>
                      <Route path="/app" element={<Dashboard />} />
                      <Route path="/app/receitas" element={<Transactions type="income" />} />
                      <Route path="/app/despesas" element={<Transactions type="expense" />} />
                      <Route path="/app/lancamentos" element={<Transactions />} />
                      <Route path="/app/contas" element={<Accounts />} />
                      <Route path="/app/categorias" element={<Categories />} />
                      <Route path="/app/transferencias" element={<Transfers />} />
                      <Route path="/app/metas" element={<Goals />} />
                      <Route path="/app/recorrencias" element={<Recurrences />} />
                      <Route path="/app/cartoes" element={<CreditCards />} />
                      <Route path="/app/cartoes/:id" element={<CardDetail />} />
                      <Route path="/app/compras" element={<Purchases />} />
                      <Route path="/app/faturas" element={<Invoices />} />
                      <Route path="/app/orcamentos" element={<Budgets />} />
                      <Route path="/app/relatorios" element={<Reports />} />
                      <Route path="/app/perfil" element={<Profile />} />
                      <Route path="/app/configuracoes" element={<Settings />} />
                      <Route element={<AdminRoute />}>
                        <Route path="/admin" element={<AdminDashboard />} />
                        <Route path="/admin/usuarios" element={<AdminUsers />} />
                        <Route path="/admin/categorias" element={<AdminCategories />} />
                      </Route>
                    </Route>
                  </Route>

                  <Route path="/dashboard" element={<Navigate to="/app" replace />} />
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </Suspense>
            </BrowserRouter>
          </PeriodProvider>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
