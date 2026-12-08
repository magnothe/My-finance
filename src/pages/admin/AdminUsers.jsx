import { useEffect, useState } from 'react';
import { Search, Eye } from 'lucide-react';
import Page from '../../layouts/Page';
import { ConfirmDialog, EmptyState, Modal, Pagination, Spinner } from '../../components/ui';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { useAsync } from '../../hooks/useAsync';
import { adminApi } from '../../services/endpoints';
import { parseError } from '../../services/api';
import { formatDate, initials } from '../../utils/format';

export default function AdminUsers() {
  const { user: me } = useAuth();
  const toast = useToast();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [term, setTerm] = useState('');
  const [status, setStatus] = useState('');
  const [toggling, setToggling] = useState(null);
  const [viewing, setViewing] = useState(null);

  useEffect(() => { const t = setTimeout(() => { setTerm(search); setPage(1); }, 350); return () => clearTimeout(t); }, [search]);

  const { data, loading, reload } = useAsync(() => adminApi.users({ page, limit: 15, ...(term ? { search: term } : {}), ...(status ? { status } : {}) }), [page, term, status]);
  const { data: detail } = useAsync(() => (viewing ? adminApi.user(viewing) : Promise.resolve(null)), [viewing]);

  return (
    <Page title="Usuários">
      <div className="toolbar">
        <div className="input-icon"><Search size={17} /><input className="input" placeholder="Buscar por nome ou e-mail..." value={search} onChange={(e) => setSearch(e.target.value)} /></div>
        <select className="select" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Status">
          <option value="">Todos</option><option value="active">Ativos</option><option value="inactive">Desativados</option>
        </select>
      </div>
      <div className="card card--flush">
        {loading && !data ? <Spinner /> : !data?.data.length ? <EmptyState title="Nenhum usuário encontrado" /> : (
          <>
            <div className="list list--padded">
              {data.data.map((u) => (
                <div key={u.id} className="list-item">
                  <span className="avatar avatar--sm">{initials(u.name)}</span>
                  <div className="grow">
                    <div className="list-item__title ellipsis">{u.name} {u.role === 'admin' && <span className="badge badge--primary">Admin</span>}</div>
                    <div className="list-item__meta">{u.email} · desde {formatDate(u.created_at?.slice(0, 10))}</div>
                  </div>
                  <span className={`badge ${u.status === 'active' ? 'badge--success' : 'badge--muted'}`}>{u.status === 'active' ? 'Ativo' : 'Desativado'}</span>
                  <button type="button" className="icon-btn icon-btn--ghost" title="Detalhes" onClick={() => setViewing(u.id)}><Eye size={16} /></button>
                  {u.id !== me.id && (
                    <button type="button" className="btn btn--secondary btn--sm" onClick={() => setToggling(u)}>{u.status === 'active' ? 'Desativar' : 'Ativar'}</button>
                  )}
                </div>
              ))}
            </div>
            <Pagination meta={data.meta} onPage={setPage} />
          </>
        )}
      </div>

      <Modal open={!!viewing} onClose={() => setViewing(null)} title="Dados do usuário" size="sm">
        {!detail ? <Spinner /> : (
          <dl className="receipt__rows" style={{ marginTop: 0, borderTop: 0, paddingTop: 0 }}>
            <div><dt>Nome</dt><dd>{detail.name}</dd></div>
            <div><dt>E-mail</dt><dd>{detail.email}</dd></div>
            <div><dt>Telefone</dt><dd>{detail.phone || '—'}</dd></div>
            <div><dt>Perfil</dt><dd>{detail.role === 'admin' ? 'Administrador' : 'Usuário'}</dd></div>
            <div><dt>Cadastro</dt><dd>{formatDate(detail.created_at?.slice(0, 10))}</dd></div>
            <div><dt>Contas</dt><dd>{detail.usage.accounts}</dd></div>
            <div><dt>Lançamentos</dt><dd>{detail.usage.transactions}</dd></div>
            <div><dt>Última atividade</dt><dd>{detail.usage.last_activity ? formatDate(String(detail.usage.last_activity).slice(0, 10)) : '—'}</dd></div>
          </dl>
        )}
      </Modal>

      <ConfirmDialog
        open={!!toggling}
        onClose={() => setToggling(null)}
        danger={toggling?.status === 'active'}
        title={toggling?.status === 'active' ? 'Desativar usuário' : 'Ativar usuário'}
        confirmLabel={toggling?.status === 'active' ? 'Desativar' : 'Ativar'}
        message={toggling?.status === 'active' ? `${toggling?.name} não conseguirá mais fazer login até ser reativado.` : `${toggling?.name} poderá voltar a acessar a plataforma.`}
        onConfirm={async () => {
          try {
            await adminApi.setStatus(toggling.id, toggling.status === 'active' ? 'inactive' : 'active');
            toast.success('Status atualizado.');
            reload();
          } catch (err) { toast.error(parseError(err).message); throw err; }
        }}
      />
    </Page>
  );
}
