import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { TriangleAlert } from 'lucide-react';
import Page from '../../layouts/Page';
import { Field, Modal } from '../../components/ui';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { userApi } from '../../services/endpoints';
import { parseError } from '../../services/api';
import { formatDate, initials } from '../../utils/format';

export default function Profile() {
  const { user, setUser, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: user.name, email: user.email, phone: user.phone || '', birth_date: user.birth_date || '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [pwd, setPwd] = useState({ current_password: '', new_password: '', confirm: '' });
  const [pwdError, setPwdError] = useState('');
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePwd, setDeletePwd] = useState('');
  const [deleteError, setDeleteError] = useState('');

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const saveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    try {
      const updated = await userApi.update({ ...form, phone: form.phone || null, birth_date: form.birth_date || null });
      setUser(updated);
      toast.success('Perfil atualizado.');
    } catch (err) {
      const p = parseError(err);
      setErrors(p.fields);
      toast.error(p.message);
    } finally {
      setSaving(false);
    }
  };

  const savePassword = async (e) => {
    e.preventDefault();
    if (pwd.new_password.length < 8) return setPwdError('A nova senha deve ter no mínimo 8 caracteres.');
    if (pwd.new_password !== pwd.confirm) return setPwdError('As senhas não conferem.');
    setPwdError('');
    try {
      await userApi.changePassword({ current_password: pwd.current_password, new_password: pwd.new_password });
      setPwd({ current_password: '', new_password: '', confirm: '' });
      toast.success('Senha alterada.');
    } catch (err) {
      setPwdError(parseError(err).message);
    }
    return undefined;
  };

  const deleteAccount = async () => {
    try {
      await userApi.deleteAccount(deletePwd);
      logout();
      navigate('/', { replace: true });
    } catch (err) {
      setDeleteError(parseError(err).message);
    }
  };

  return (
    <Page title="Meu perfil">
      <div className="grid grid--2" style={{ alignItems: 'start' }}>
        <form className="card stack" onSubmit={saveProfile} noValidate>
          <div className="row">
            <span className="avatar" style={{ width: 60, height: 60, fontSize: 20 }}>{initials(user.name)}</span>
            <div>
              <h3 style={{ fontSize: 18 }}>{user.name}</h3>
              <p className="subtle">Membro desde {formatDate(user.created_at?.slice(0, 10), { month: 'long', year: 'numeric' })}</p>
            </div>
          </div>
          <div className="form-grid">
            <Field label="Nome completo" error={errors.name} className="full"><input className="input" value={form.name} onChange={set('name')} /></Field>
            <Field label="E-mail" error={errors.email} className="full"><input className="input" type="email" value={form.email} onChange={set('email')} /></Field>
            <Field label="Telefone" error={errors.phone}><input className="input" type="tel" value={form.phone} onChange={set('phone')} /></Field>
            <Field label="Data de nascimento" error={errors.birth_date}><input className="input" type="date" value={form.birth_date} onChange={set('birth_date')} /></Field>
          </div>
          <div className="form-actions" style={{ marginTop: 0 }}><button className="btn btn--primary" disabled={saving}>{saving ? 'Salvando...' : 'Salvar alterações'}</button></div>
        </form>

        <div className="stack" style={{ gap: 20 }}>
          <form className="card stack" onSubmit={savePassword} noValidate>
            <h3 className="card__title">Alterar senha</h3>
            <Field label="Senha atual"><input className="input" type="password" autoComplete="current-password" value={pwd.current_password} onChange={(e) => setPwd({ ...pwd, current_password: e.target.value })} /></Field>
            <div className="form-grid">
              <Field label="Nova senha"><input className="input" type="password" autoComplete="new-password" value={pwd.new_password} onChange={(e) => setPwd({ ...pwd, new_password: e.target.value })} /></Field>
              <Field label="Confirmar"><input className="input" type="password" autoComplete="new-password" value={pwd.confirm} onChange={(e) => setPwd({ ...pwd, confirm: e.target.value })} /></Field>
            </div>
            {pwdError && <div className="alert alert--danger">{pwdError}</div>}
            <div className="form-actions" style={{ marginTop: 0 }}><button className="btn btn--secondary">Alterar senha</button></div>
          </form>

          <div className="card stack" style={{ borderColor: 'color-mix(in srgb, var(--expense) 35%, var(--border))' }}>
            <h3 className="card__title">Excluir minha conta</h3>
            <p className="muted" style={{ fontSize: 14 }}>
              Conforme a LGPD, você pode solicitar a exclusão da sua conta. Todos os seus dados financeiros serão removidos permanentemente.
            </p>
            <button type="button" className="btn btn--ghost" style={{ color: 'var(--expense)', alignSelf: 'flex-start' }} onClick={() => setDeleteOpen(true)}>Excluir conta</button>
          </div>
        </div>
      </div>

      <Modal open={deleteOpen} onClose={() => setDeleteOpen(false)} title="Excluir conta" size="sm">
        <div className="stack">
          <div className="alert alert--danger"><TriangleAlert size={18} />Esta ação é irreversível.</div>
          <Field label="Confirme sua senha" error={deleteError}>
            <input className="input" type="password" value={deletePwd} onChange={(e) => setDeletePwd(e.target.value)} autoFocus />
          </Field>
          <div className="form-actions" style={{ marginTop: 0 }}>
            <button type="button" className="btn btn--secondary" onClick={() => setDeleteOpen(false)}>Voltar</button>
            <button type="button" className="btn btn--danger" onClick={deleteAccount} disabled={!deletePwd}>Excluir definitivamente</button>
          </div>
        </div>
      </Modal>
    </Page>
  );
}
