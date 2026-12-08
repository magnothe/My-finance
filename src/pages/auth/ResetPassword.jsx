import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CircleAlert } from 'lucide-react';
import AuthLayout from '../../layouts/AuthLayout';
import { Field } from '../../components/ui';
import { authApi } from '../../services/endpoints';
import { parseError } from '../../services/api';
import { useToast } from '../../contexts/ToastContext';

export default function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState({ password: '', confirm: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (form.password.length < 8) return setError('A senha deve ter no mínimo 8 caracteres.');
    if (form.password !== form.confirm) return setError('As senhas não conferem.');
    setLoading(true);
    setError('');
    try {
      await authApi.reset({ token, password: form.password });
      toast.success('Senha redefinida! Faça login com a nova senha.');
      navigate('/login', { replace: true });
    } catch (err) {
      setError(parseError(err).message);
    } finally {
      setLoading(false);
    }
    return undefined;
  };

  return (
    <AuthLayout>
      <h1>Nova senha</h1>
      <p className="muted" style={{ margin: '6px 0 24px' }}>Escolha uma senha forte com pelo menos 8 caracteres.</p>
      {!token ? (
        <div className="stack">
          <div className="alert alert--danger"><CircleAlert size={18} />Link inválido. Solicite uma nova recuperação.</div>
          <Link to="/recuperar-senha" className="btn btn--secondary">Solicitar novo link</Link>
        </div>
      ) : (
        <form className="stack" onSubmit={submit}>
          {error && <div className="alert alert--danger"><CircleAlert size={18} />{error}</div>}
          <Field label="Nova senha">
            <input className="input" type="password" autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </Field>
          <Field label="Confirmar nova senha">
            <input className="input" type="password" autoComplete="new-password" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} />
          </Field>
          <button className="btn btn--primary btn--lg btn--block" disabled={loading}>{loading ? 'Salvando...' : 'Redefinir senha'}</button>
        </form>
      )}
    </AuthLayout>
  );
}
