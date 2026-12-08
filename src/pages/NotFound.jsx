import { Link } from 'react-router-dom';
import { EmptyState } from '../components/ui';

export default function NotFound() {
  return (
    <div className="page-loading">
      <EmptyState title="Página não encontrada" action={<Link to="/" className="btn btn--primary">Voltar ao início</Link>}>
        O endereço acessado não existe ou foi movido.
      </EmptyState>
    </div>
  );
}
