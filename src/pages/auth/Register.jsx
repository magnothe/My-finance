import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CircleAlert } from 'lucide-react';
import AuthLayout from '../../layouts/AuthLayout';
import { Field } from '../../components/ui';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { parseError } from '../../services/api';

export default function Register() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '', phone: '' });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    const local = {};
    if (form.name.trim().length < 2) local.name = 'Informe seu nome';
    if (form.password.length < 8) local.password = 'A senha deve ter no mínimo 8 caracteres';
    if (form.password !== form.confirm) local.confirm = 'As senhas não conferem';
    setErrors(local);
    if (Object.keys(local).length) return;

    setError('');
    setLoading(true);
    try {
      await register({ name: form.name, email: form.email, password: form.password, phone: form.phone || null });
      toast.success('Conta criada! Comece cadastrando suas contas.');
      navigate('/app/contas', { replace: true });
    } catch (err) {
      const { message, fields } = parseError(err);
      setErrors(fields);
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <h1>Crie sua conta</h1>
      <p className="muted" style={{ margin: '6px 0 24px' }}>Leva menos de um minuto.</p>
      <form className="stack" onSubmit={submit} noValidate>
        {error && <div className="alert alert--danger"><CircleAlert size={18} />{error}</div>}
        <Field label="Nome completo" error={errors.name}>
          <input className="input" autoComplete="name" value={form.name} onChange={set('name')} required />
        </Field>
        <Field label="E-mail" error={errors.email}>
          <input className="input" type="email" autoComplete="email" value={form.email} onChange={set('email')} required />
        </Field>
        <Field label="Telefone (opcional)" error={errors.phone}>
          <input className="input" type="tel" autoComplete="tel" value={form.phone} onChange={set('phone')} />
        </Field>
        <div className="form-grid">
          <Field label="Senha" error={errors.password} hint="Mínimo 8 caracteres">
            <input className="input" type="password" autoComplete="new-password" value={form.password} onChange={set('password')} required />
          </Field>
          <Field label="Confirmar senha" error={errors.confirm}>
            <input className="input" type="password" autoComplete="new-password" value={form.confirm} onChange={set('confirm')} required />
          </Field>
        </div>
        <button className="btn btn--primary btn--lg btn--block" disabled={loading}>{loading ? 'Criando...' : 'Criar conta'}</button>
        <p className="muted" style={{ textAlign: 'center', fontSize: 14 }}>
          Já tem conta? <Link to="/login" style={{ fontWeight: 700 }}>Entrar</Link>
        </p>
      </form>
    </AuthLayout>
  );
}
