import { Sun, Moon, Monitor, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Page from '../../layouts/Page';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';

export default function Settings() {
  const { theme, setTheme } = useTheme();
  const { logout } = useAuth();
  const navigate = useNavigate();

  const useSystem = () => {
    const dark = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
    setTheme(dark ? 'dark' : 'light');
  };

  const options = [
    { value: 'light', label: 'Claro', icon: Sun, onClick: () => setTheme('light') },
    { value: 'dark', label: 'Escuro', icon: Moon, onClick: () => setTheme('dark') },
    { value: 'system', label: 'Do sistema', icon: Monitor, onClick: useSystem },
  ];

  return (
    <Page title="Configurações">
      <div className="stack" style={{ gap: 20, maxWidth: 720 }}>
        <div className="card stack">
          <div>
            <h3 className="card__title">Aparência</h3>
            <p className="subtle">Escolha o tema da interface. A preferência fica salva neste navegador.</p>
          </div>
          <div className="grid grid--3" style={{ gap: 12 }}>
            {options.map((o) => {
              const active = theme === o.value;
              return (
                <button key={o.value} type="button" onClick={o.onClick} className="card"
                  style={{ cursor: 'pointer', textAlign: 'left', borderColor: active ? 'var(--primary)' : undefined, boxShadow: active ? '0 0 0 3px var(--primary-soft)' : undefined }}>
                  <div style={{
                    height: 70, borderRadius: 12, marginBottom: 12,
                    background: o.value === 'dark' ? '#15112a' : o.value === 'light' ? '#f3f1fa' : 'linear-gradient(90deg,#f3f1fa 50%,#15112a 50%)',
                    border: '1px solid var(--border)', display: 'grid', placeItems: 'center',
                  }}>
                    <span style={{ width: 46, height: 14, borderRadius: 6, background: 'linear-gradient(90deg,#2a0975,#6a1bf0)' }} />
                  </div>
                  <div className="row" style={{ gap: 8, fontWeight: 700 }}><o.icon size={17} />{o.label}</div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="card row row--between row--wrap">
          <div>
            <h3 className="card__title">Sessão</h3>
            <p className="subtle">Encerrar a sessão neste dispositivo.</p>
          </div>
          <button type="button" className="btn btn--secondary" onClick={() => { logout(); navigate('/login'); }}><LogOut size={17} /> Sair</button>
        </div>
      </div>
    </Page>
  );
}
