# 🥖 doaagil-api (ponto de partida do exercício da Aula 6)

A API do **DoaÁgil**: mercados e padarias do bairro publicam doações de alimentos, e ONGs vão buscar. Hoje ela lista e recebe doações, mas **sem login**: qualquer pessoa publica. O exercício está no `README.md` da aula, seção "Exercício da aula: o DoaÁgil".

## Como rodar

```bash
npm install
cp .env.example .env
npm run dev
```

A API roda na porta **3002**. Teste com `curl http://localhost:3002/doacoes`.

## O que já vem pronto

- O CRUD de doações no SQLite (`GET /doacoes`, `POST /doacoes` e `DELETE /doacoes/:id`), com duas doações de exemplo.
- A recepcionista (`middlewares/registrarPedido.js`).
- O script `npm run ver-usuarios` (funciona depois que vocês criarem o model `Usuario`, no passo 2).
- Os arquivos de corpo: `registro-padaria.json`, `registro-ong.json`, `registro-admin.json`, `login-padaria.json`, `login-ong.json`, `login-errado.json` e `doacao.json`.
