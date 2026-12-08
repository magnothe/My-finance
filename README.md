# MyFinance — Web

Frontend do **MyFinance**, *sua vida financeira organizada em um só lugar*.

> 🌐 **Aplicação:** https://usemyfinance.vercel.app
>
> API: [magnothe/My-financeApi](https://github.com/magnothe/My-financeApi)

**Stack:** React 18 · Vite · React Router · Axios · Recharts · lucide-react · CSS com design tokens

## Destaques

- **Tema claro e escuro** com alternância em qualquer tela (topo, dashboard, menu e Configurações). Segue o tema do sistema na primeira visita e lembra a escolha.
- **Visual roxo inspirado em apps bancários**: cartão de saldo com gradiente, ações rápidas flutuantes, gráfico de barras receitas x despesas, cartões de entrada/saída, comprovante de transferência.
- **Responsivo**: menu lateral no computador; no celular/tablet, barra inferior com botão central **+** para lançar receitas/despesas rapidamente.
- Feedback visual em tudo: toasts, carregamento, estados vazios, validação de formulário e confirmações.

## Marca

Um "M" que vira linha de crescimento e termina numa moeda dourada — minimalista e reconhecível até em 16px. Fonte em [`public/favicon.svg`](public/favicon.svg); o componente `LogoMark` usa o mesmo desenho. Ícones gerados: `favicon.ico`, PNGs para iOS/Android (`apple-touch-icon`, `icon-192/512`, `icon-maskable-512`), `site.webmanifest` e `og-image.png` (prévia ao compartilhar o link).

## Telas

| Área | Telas |
| --- | --- |
| Pública | Página inicial, Login, Cadastro, Recuperar senha, Redefinir senha |
| Usuário | Dashboard, Receitas, Despesas, Histórico, Transferências, Despesas recorrentes, Cartões de crédito (com faturas mês a mês), Faturas, Compras parceladas, Contas, Categorias, Orçamentos, Metas, Relatórios (CSV e PDF), Perfil, Configurações |
| Admin | Painel com indicadores, Usuários (ativar/desativar), Categorias padrão |

## Como rodar

Pré-requisito: a [API](https://github.com/magnothe/My-financeApi) rodando (por padrão em `http://localhost:3333`).

```bash
npm install
cp .env.example .env     # VITE_API_URL=http://localhost:3333/api
npm run dev              # http://localhost:5173
```

Com os seeders da API você pode entrar com `demo@myfinance.com` / `Demo@12345` (dados de exemplo) ou `admin@myfinance.com` / `Admin@12345`.

| Script | Descrição |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Build de produção em `dist/` |
| `npm run preview` | Serve o build localmente |

## Estrutura

```
src/
├── components/   # UI reutilizável (Modal, Field, MonthPicker, TransactionForm...)
├── contexts/     # Auth, Theme, Toast, Period (mês selecionado)
├── hooks/        # useAsync, useChartColors
├── layouts/      # AppLayout (sidebar + barra inferior), Page, AuthLayout
├── pages/        # auth, dashboard, accounts, categories, transactions, transfers, recurrences, credit-cards, goals, budgets, reports, profile, admin
├── routes/       # guards de rota (privada, admin, pública)
├── services/     # axios + endpoints da API
├── styles/       # global.css com tokens de tema claro/escuro
├── utils/        # formatação (R$, datas), ícones
├── App.jsx
└── main.jsx
```

### Tema

Todas as cores são variáveis CSS em `src/styles/global.css` (`:root[data-theme='light']` e `:root[data-theme='dark']`). Os gráficos leem essas variáveis via `useChartColors`, então mudam junto com o tema.

## Deploy (Vercel / Netlify)

1. Importe este repositório.
2. Build: `npm run build` · Diretório: `dist`
3. Variável de ambiente: `VITE_API_URL=https://sua-api.onrender.com/api`
4. Na API, configure `CORS_ORIGIN` e `FRONTEND_URL` com a URL do frontend.

`vercel.json` e `public/_redirects` já fazem o fallback das rotas para o `index.html`.
