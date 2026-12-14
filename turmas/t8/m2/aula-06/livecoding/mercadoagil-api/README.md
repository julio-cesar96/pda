# 🛒 mercadoagil-api (Aula 6)

O servidor do MercadoÁgil **depois** da Aula 6: registro e login com **bcrypt** e **JWT**, rotas de produtos protegidas por **papel** (`cliente`, `vendedor` e `admin`), limite de tentativas no login e a conexão que troca **SQLite** (no seu computador) por **Postgres** (na Render) pelo `.env`.

## Como rodar

```bash
npm install
cp .env.example .env
npm run dev
```

No Windows (PowerShell), troque o `cp` por `copy .env.example .env`, ou crie o `.env` no VS Code. Troque o `JWT_SECRET` do `.env` por um valor seu:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## Os atalhos do `package.json`

| Comando | O que faz |
|---|---|
| `npm run dev` | Liga o servidor com o Nodemon |
| `npm start` | Liga o servidor com o Node (é o que a Render usa) |
| `npm run criar-admin` | Cria o admin com o `ADMIN_EMAIL` e a `ADMIN_SENHA` do `.env` (o registro público nunca cria admin) |
| `npm run ver-usuarios` | Mostra a tabela `usuario` como ela está no banco (a senha aparece como hash) |
| `npm run db:start` | Liga um Postgres local (PGlite) na porta 5544, para testar o caminho de produção |

## As pastas

| Pasta ou arquivo | O que tem |
|---|---|
| `index.js` | Liga o servidor, os middlewares, as seções do cardápio e o `sync` |
| `routes/` | `auth.js` (registro e login), `produtos.js` (com `autenticar` e `autorizar`) e `vendedores.js` |
| `controllers/` | `authController.js` (bcrypt e JWT), `produtosController.js` e `vendedoresController.js` |
| `models/` | `Produto` e `Usuario` |
| `middlewares/` | `registrarPedido` (log), `autenticar` (401), `autorizar` (403), `limitarLogin` (429) e `tratarErros` (Aula 5) |
| `config/db.js` | A conexão: SQLite sem `DATABASE_URL`, Postgres com `DATABASE_URL` |
| `scripts/` | `criar-admin.js` e `ver-usuarios.js` |
| `.env.example` | O modelo do cofre (o `.env` de verdade não vai para o GitHub) |
| `*.json` | Os corpos dos pedidos (`registro-*.json`, `login-*.json`, `produto*.json`) |

## Quem acessa o quê

| Rota | Quem acessa |
|---|---|
| `POST /auth/registro` | Público (cria `cliente` ou `vendedor`, nunca `admin`) |
| `POST /auth/login` | Público (5 tentativas por minuto) |
| `GET /produtos` e `GET /produtos/:id` | Público |
| `POST /produtos`, `PUT /produtos/:id` e `DELETE /produtos/:id` | `vendedor` ou `admin` (`401` sem login, `403` sem permissão) |
| `GET /vendedores` e `GET /vendedores/:id` | Público |

Para publicar na Render, siga o guia de deploy no `README.md` da aula.
