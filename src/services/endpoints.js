import api from './api';

const get = (url, params) => api.get(url, { params }).then((r) => r.data);
const post = (url, body) => api.post(url, body).then((r) => r.data);
const put = (url, body) => api.put(url, body).then((r) => r.data);
const patch = (url, body) => api.patch(url, body).then((r) => r.data);
const del = (url, config) => api.delete(url, config).then((r) => r.data);

export const authApi = {
  login: (body) => post('/auth/login', body),
  register: (body) => post('/auth/register', body),
  forgot: (body) => post('/auth/forgot-password', body),
  reset: (body) => post('/auth/reset-password', body),
  me: () => get('/auth/me'),
};

export const userApi = {
  update: (body) => put('/users/profile', body),
  changePassword: (body) => put('/users/password', body),
  deleteAccount: (password) => del('/users/account', { data: { password } }),
};

export const dashboardApi = {
  summary: (p) => get('/dashboard/summary', p),
  comparison: (p) => get('/dashboard/monthly-comparison', p),
  byCategory: (p) => get('/dashboard/expenses-by-category', p),
  cashFlow: (p) => get('/dashboard/cash-flow', p),
  recent: () => get('/dashboard/recent-transactions'),
  upcoming: () => get('/dashboard/upcoming'),
  overview: (p) => get('/dashboard/overview', p),
};

export const accountApi = {
  list: (p) => get('/accounts', p),
  get: (id) => get(`/accounts/${id}`),
  movements: (id, p) => get(`/accounts/${id}/movements`, p),
  create: (b) => post('/accounts', b),
  update: (id, b) => put(`/accounts/${id}`, b),
  remove: (id) => del(`/accounts/${id}`),
};

export const categoryApi = {
  list: (p) => get('/categories', p),
  create: (b) => post('/categories', b),
  update: (id, b) => put(`/categories/${id}`, b),
  remove: (id) => del(`/categories/${id}`),
};

export const transactionApi = {
  list: (p) => get('/transactions', p),
  create: (b) => post('/transactions', b),
  update: (id, b) => put(`/transactions/${id}`, b),
  remove: (id, mode) => del(`/transactions/${id}`, { params: mode ? { mode } : {} }),
  pay: (id, b) => patch(`/transactions/${id}/pay`, b),
  receive: (id, b) => patch(`/transactions/${id}/receive`, b),
};

export const transferApi = {
  list: (p) => get('/transfers', p),
  create: (b) => post('/transfers', b),
  cancel: (id) => del(`/transfers/${id}`),
};

export const goalApi = {
  list: (p) => get('/goals', p),
  create: (b) => post('/goals', b),
  update: (id, b) => put(`/goals/${id}`, b),
  archive: (id) => del(`/goals/${id}`),
  contribute: (id, b) => post(`/goals/${id}/contributions`, b),
  history: (id) => get(`/goals/${id}/history`),
};

export const budgetApi = {
  list: () => get('/budgets'),
  create: (b) => post('/budgets', b),
  update: (id, b) => put(`/budgets/${id}`, b),
  remove: (id) => del(`/budgets/${id}`),
};

export const cardApi = {
  list: (p) => get('/credit-cards', p),
  get: (id) => get(`/credit-cards/${id}`),
  create: (b) => post('/credit-cards', b),
  update: (id, b) => put(`/credit-cards/${id}`, b),
  remove: (id) => del(`/credit-cards/${id}`),
  invoices: (id) => get(`/credit-cards/${id}/invoices`),
};

export const invoiceApi = {
  list: (p) => get('/invoices', p),
  get: (id) => get(`/invoices/${id}`),
  pay: (id, b) => patch(`/invoices/${id}/pay`, b),
};

export const purchaseApi = {
  list: (p) => get('/purchases', p),
  create: (b) => post('/purchases', b),
  installments: (id) => get(`/purchases/${id}/installments`),
  cancel: (id) => del(`/purchases/${id}`),
};

export const recurrenceApi = {
  list: (p) => get('/recurrences', p),
  get: (id) => get(`/recurrences/${id}`),
  create: (b) => post('/recurrences', b),
  update: (id, b) => put(`/recurrences/${id}`, b),
  pause: (id) => patch(`/recurrences/${id}/pause`),
  resume: (id) => patch(`/recurrences/${id}/resume`),
  end: (id) => del(`/recurrences/${id}`),
};

export const reportApi = {
  income: (p) => get('/reports/income', p),
  expenses: (p) => get('/reports/expenses', p),
  cashFlow: (p) => get('/reports/cash-flow', p),
  goals: () => get('/reports/goals'),
  cards: (p) => get('/reports/credit-cards', p),
  csv: (p) => api.get('/reports/export/csv', { params: p, responseType: 'blob' }),
};

export const adminApi = {
  stats: () => get('/admin/stats'),
  users: (p) => get('/admin/users', p),
  user: (id) => get(`/admin/users/${id}`),
  setStatus: (id, status) => patch(`/admin/users/${id}/status`, { status }),
  categories: () => get('/admin/categories'),
  createCategory: (b) => post('/admin/categories', b),
  updateCategory: (id, b) => put(`/admin/categories/${id}`, b),
  removeCategory: (id) => del(`/admin/categories/${id}`),
};
