import axios from 'axios';

export const TOKEN_KEY = 'myfinance:token';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3333/api',
  timeout: 20000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };

api.interceptors.response.use(
  (res) => res,
  (error) => {
    const isAuthRoute = error.config?.url?.startsWith('/auth/login') || error.config?.url?.startsWith('/auth/register');
    if (error.response?.status === 401 && !isAuthRoute) onUnauthorized();
    return Promise.reject(error);
  },
);

/** Extrai mensagem e erros por campo da resposta da API. */
export function parseError(error) {
  const data = error?.response?.data;
  if (!error?.response) return { message: 'Não foi possível conectar ao servidor.', fields: {} };
  const fields = {};
  (data?.details || []).forEach((d) => { if (d?.field) fields[d.field] = d.message; });
  return { message: data?.error || 'Erro inesperado.', fields };
}

export default api;
