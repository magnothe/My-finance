const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const compact = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 });

export const formatMoney = (v) => brl.format(Number(v) || 0);
export const formatCompact = (v) => compact.format(Number(v) || 0);

export function formatDate(iso, opts = { day: '2-digit', month: 'short', year: 'numeric' }) {
  if (!iso) return '—';
  const [y, m, d] = String(iso).slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('pt-BR', opts);
}

export const MONTHS = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
export const MONTHS_SHORT = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

/** "2026-07" -> "Jul" */
export const monthLabel = (ym) => MONTHS_SHORT[Number(String(ym).slice(5, 7)) - 1];

export const pad = (n) => String(n).padStart(2, '0');

export function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function monthBounds({ year, month }) {
  const last = new Date(year, month, 0).getDate();
  return { start_date: `${year}-${pad(month)}-01`, end_date: `${year}-${pad(month)}-${pad(last)}` };
}

export const ACCOUNT_TYPES = {
  checking: 'Conta corrente',
  savings: 'Poupança',
  wallet: 'Carteira digital',
  digital: 'Conta digital',
  cash: 'Dinheiro em espécie',
  investment: 'Investimentos',
  other: 'Outra',
};

export const STATUS = {
  pending: { label: 'Pendente', tone: 'warning' },
  paid: { label: 'Paga', tone: 'success' },
  received: { label: 'Recebida', tone: 'success' },
  cancelled: { label: 'Cancelada', tone: 'muted' },
  overdue: { label: 'Vencida', tone: 'danger' },
};

export function initials(name = '') {
  return name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
}

/** Converte "1.234,56" / "1234.56" / number em number. */
export function parseMoneyInput(value) {
  if (typeof value === 'number') return value;
  const str = String(value || '').trim();
  if (!str) return NaN;
  const normalized = str.includes(',') ? str.replace(/\./g, '').replace(',', '.') : str;
  return Number(normalized);
}

export const FREQUENCIES = {
  weekly: 'Semanal',
  monthly: 'Mensal',
  bimonthly: 'Bimestral',
  quarterly: 'Trimestral',
  semiannual: 'Semestral',
  annual: 'Anual',
};

export const INVOICE_STATUS = {
  open: { label: 'Aberta', tone: 'primary' },
  closed: { label: 'Fechada', tone: 'warning' },
  overdue: { label: 'Vencida', tone: 'danger' },
  paid: { label: 'Paga', tone: 'success' },
};

/** "2026-07" ou {reference_month, reference_year} -> "Jul/2026" */
export const invoiceLabel = (inv) => `${MONTHS_SHORT[inv.reference_month - 1]}/${inv.reference_year}`;
