import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, CircleAlert } from 'lucide-react';
import AuthLayout from '../../layouts/AuthLayout';
import { Field } from '../../components/ui';
import { useAuth } from '../../contexts/AuthContext';
import { parseError } from '../../services/api';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(form);
      navigate(location.state?.from?.pathname || (user.role === 'admin' ? '/admin' : '/app'), { replace: true });
    } catch (err) {
      setError(parseError(err).message);
    } finally {
      setLoading(false);
    }
  };

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <AuthLayout>
      <h1>Bem-vindo de volta 👋</h1>
      <p className="muted" style={{ margin: '6px 0 26px' }}>Entre para acompanhar suas finanças.</p>
      <form className="stack" onSubmit={submit}>
        {error && <div className="alert alert--danger"><CircleAlert size={18} />{error}</div>}
        <Field label="E-mail">
          <div className="input-icon">
            <Mail size={18} />
            <input className="input" type="email" autoComplete="email" value={form.email} onChange={set('email')} placeholder="voce@email.com" required />
          </div>
        </Field>
        <Field label="Senha">
          <div className="input-icon">
            <Lock size={18} />
            <input className="input" type={show ? 'text' : 'password'} autoComplete="current-password" value={form.password} onChange={set('password')} placeholder="••••••••" required />
            <button type="button" className="icon-btn icon-btn--ghost input-icon__end" onClick={() => setShow((s) => !s)} aria-label={show ? 'Ocultar senha' : 'Mostrar senha'}>
              {show ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
        </Field>
        <div style={{ textAlign: 'right', marginTop: -6 }}>
          <Link to="/recuperar-senha" style={{ fontSize: 13, fontWeight: 600 }}>Esqueci minha senha</Link>
        </div>
        <button className="btn btn--primary btn--lg btn--block" disabled={loading}>{loading ? 'Entrando...' : 'Entrar'}</button>
        <p className="muted" style={{ textAlign: 'center', fontSize: 14 }}>
          Ainda não tem conta? <Link to="/cadastro" style={{ fontWeight: 700 }}>Criar conta grátis</Link>
        </p>
      </form>
    </AuthLayout>
  );
}
