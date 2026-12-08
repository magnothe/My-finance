import { useEffect, useId, useState } from 'react';
import { ChevronLeft, ChevronRight, Moon, Sun, X, Inbox, Tag } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import { CATEGORY_ICONS, ACCOUNT_ICONS } from '../utils/icons';
import { MONTHS, STATUS, formatMoney } from '../utils/format';

/** Marca: um "M" que vira linha de crescimento, terminando numa moeda dourada. */
export function LogoMark({ size = 36 }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="logo__mark">
      <defs>
        <linearGradient id={`lg${id}`} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#3B0FB0" />
          <stop offset=".55" stopColor="#7C3AED" />
          <stop offset="1" stopColor="#E879F9" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="18" fill={`url(#lg${id})`} />
      <path d="M15 47V21l16 16 18-20" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="49" cy="17" r="5.5" fill="#FCD34D" />
    </svg>
  );
}

export function Logo({ light = false, to }) {
  const content = (
    <>
      <LogoMark />
      <span className="logo__word"><span>My</span><b>Finance</b></span>
    </>
  );
  const cls = `logo ${light ? 'logo--light' : ''}`;
  return to ? <a href={to} className={cls}>{content}</a> : <div className={cls}>{content}</div>;
}

export function ThemeToggle({ className = 'icon-btn', size = 18 }) {
  const { theme, toggle } = useTheme();
  const dark = theme === 'dark';
  return (
    <button type="button" className={className} onClick={toggle} aria-label={dark ? 'Ativar tema claro' : 'Ativar tema escuro'} title={dark ? 'Tema claro' : 'Tema escuro'}>
      {dark ? <Sun size={size} /> : <Moon size={size} />}
    </button>
  );
}

export function Spinner({ block = true }) {
  const el = <div className="spinner" role="status" aria-label="Carregando" />;
  return block ? <div className="loading">{el}</div> : el;
}

export function EmptyState({ icon: Icon = Inbox, title, children, action }) {
  return (
    <div className="empty">
      <div className="empty__icon"><Icon size={24} /></div>
      {title && <div className="empty__title">{title}</div>}
      {children && <p className="subtle" style={{ maxWidth: 320 }}>{children}</p>}
      {action}
    </div>
  );
}

export function Modal({ open, onClose, title, children, size = '' }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="modal-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className={`modal ${size ? `modal--${size}` : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        {title && (
          <div className="modal__header">
            <h2 className="modal__title">{title}</h2>
            <button type="button" className="icon-btn icon-btn--sm" onClick={onClose} aria-label="Fechar"><X size={18} /></button>
          </div>
        )}
        <div className="modal__body">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({ open, title = 'Confirmar', message, confirmLabel = 'Confirmar', danger, onConfirm, onClose }) {
  const [busy, setBusy] = useState(false);
  const handle = async () => {
    setBusy(true);
    try { await onConfirm(); onClose(); } finally { setBusy(false); }
  };
  return (
    <Modal open={open} onClose={onClose} title={title} size="sm">
      <p className="muted">{message}</p>
      <div className="form-actions">
        <button type="button" className="btn btn--secondary" onClick={onClose}>Voltar</button>
        <button type="button" className={`btn ${danger ? 'btn--danger' : 'btn--primary'}`} onClick={handle} disabled={busy}>
          {busy ? 'Aguarde...' : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

export function Field({ label, error, hint, children, className = '' }) {
  return (
    <label className={`field ${className}`}>
      {label && <span className="field__label">{label}</span>}
      {children}
      {error ? <span className="field__error">{error}</span> : hint ? <span className="field__hint">{hint}</span> : null}
    </label>
  );
}

export function StatusBadge({ status }) {
  const s = STATUS[status] || { label: status, tone: 'muted' };
  return <span className={`badge badge--${s.tone}`}>{s.label}</span>;
}

export function Progress({ value, tone }) {
  const pct = Math.max(0, Math.min(100, Number(value) || 0));
  const auto = tone || (value > 100 ? 'danger' : value >= 80 ? 'warning' : '');
  return (
    <div className={`progress ${auto ? `progress--${auto}` : ''}`} role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
      <div className="progress__bar" style={{ width: `${pct}%` }} />
    </div>
  );
}

export function CategoryIcon({ icon, color = '#7C3AED', size = 'md' }) {
  const Icon = CATEGORY_ICONS[icon] || Tag;
  return (
    <span className={`cat-icon ${size === 'sm' ? 'cat-icon--sm' : ''}`} style={{ background: `${color}1f`, color }}>
      <Icon size={size === 'sm' ? 17 : 20} />
    </span>
  );
}

export function AccountIcon({ type, color = '#6A1BF0', size = 'md' }) {
  const Icon = ACCOUNT_ICONS[type] || ACCOUNT_ICONS.other;
  return (
    <span className={`cat-icon ${size === 'sm' ? 'cat-icon--sm' : ''}`} style={{ background: `${color}1f`, color }}>
      <Icon size={size === 'sm' ? 17 : 20} />
    </span>
  );
}

export function Money({ value, type, signed = false, className = '' }) {
  const tone = type === 'income' ? 'text-income' : type === 'expense' ? 'text-expense' : '';
  const sign = signed && type ? (type === 'income' ? '+ ' : '− ') : '';
  return <span className={`${tone} ${className}`}>{sign}{formatMoney(value)}</span>;
}

export function MonthPicker({ period, onShift }) {
  return (
    <div className="month-picker">
      <button type="button" className="icon-btn icon-btn--ghost" onClick={() => onShift(-1)} aria-label="Mês anterior"><ChevronLeft size={18} /></button>
      <span className="month-picker__label">{MONTHS[period.month - 1]} {period.year}</span>
      <button type="button" className="icon-btn icon-btn--ghost" onClick={() => onShift(1)} aria-label="Próximo mês"><ChevronRight size={18} /></button>
    </div>
  );
}

export function Pagination({ meta, onPage }) {
  if (!meta || meta.pages <= 1) return null;
  return (
    <div className="pagination">
      <span>Página {meta.page} de {meta.pages} · {meta.total} registros</span>
      <div className="row" style={{ gap: 6 }}>
        <button type="button" className="btn btn--secondary btn--sm" disabled={meta.page <= 1} onClick={() => onPage(meta.page - 1)}>Anterior</button>
        <button type="button" className="btn btn--secondary btn--sm" disabled={meta.page >= meta.pages} onClick={() => onPage(meta.page + 1)}>Próxima</button>
      </div>
    </div>
  );
}

export function Segmented({ options, value, onChange, block = false }) {
  return (
    <div className={`segmented ${block ? 'segmented--block' : ''}`} role="tablist">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          className={`${value === o.value ? 'active' : ''} ${o.className || ''}`}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function ChartTooltip({ active, payload, label, labelFormatter }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      <div className="chart-tooltip__title">{labelFormatter ? labelFormatter(label) : label}</div>
      {payload.map((p) => (
        <div key={p.dataKey} className="row" style={{ gap: 8 }}>
          <i style={{ width: 8, height: 8, borderRadius: 3, background: p.color || p.payload?.color }} />
          <span className="muted">{p.name}:</span>
          <strong>{formatMoney(p.value)}</strong>
        </div>
      ))}
    </div>
  );
}
