import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CircleCheck, CircleAlert } from 'lucide-react';
import AuthLayout from '../../layouts/AuthLayout';
import { Field } from '../../components/ui';
import { authApi } from '../../services/endpoints';
import { parseError } from '../../services/api';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      setResult(await authApi.forgot({ email }));
    } catch (err) {
      setError(parseError(err).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <h1>Recuperar senha</h1>
      <p className="muted" style={{ margin: '6px 0 24px' }}>Informe seu e-mail e enviaremos um link para criar uma nova senha.</p>
      {result ? (
        <div className="stack">
          <div className="alert alert--info"><CircleCheck size={18} />{result.message}</div>
          {result.dev_reset_url && (
            <div className="card" style={{ fontSize: 13 }}>
              <strong>Ambiente de desenvolvimento:</strong> sem serviço de e-mail configurado.{' '}
              <a href={result.dev_reset_url.replace(/^https?:\/\/[^/]+/, '')}>Abrir link de redefinição</a>
            </div>
          )}
          <Link to="/login" className="btn btn--secondary btn--block">Voltar para o login</Link>
        </div>
      ) : (
        <form className="stack" onSubmit={submit}>
          {error && <div className="alert alert--danger"><CircleAlert size={18} />{error}</div>}
          <Field label="E-mail">
            <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </Field>
          <button className="btn btn--primary btn--lg btn--block" disabled={loading}>{loading ? 'Enviando...' : 'Enviar link'}</button>
          <Link to="/login" style={{ textAlign: 'center', fontWeight: 600, fontSize: 14 }}>Voltar para o login</Link>
        </form>
      )}
    </AuthLayout>
  );
}
