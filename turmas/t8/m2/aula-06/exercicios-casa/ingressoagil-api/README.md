# 🎟️ ingressoagil-api (ponto de partida da lista de casa da Aula 6)

A bilheteria do **IngressoÁgil** como ela ficou no **Exercício 4 da Aula 4**: o CRUD de eventos no SQLite, a recepcionista e o `.env`. Use esta pasta se você não tem o seu `casa4`, ou se ele não funciona. Os exercícios estão no `README.md` da aula, seção "Lista de exercícios para casa".

## Como rodar

```bash
npm install
cp .env.example .env
npm run dev
```

A API roda na porta **3001**. Teste com `curl http://localhost:3001/eventos`.

## O que vem a mais que o `casa4`

- O script `npm run ver-usuarios` (funciona depois que você criar o model `Usuario`, no Exercício 1).
- Os arquivos `slam.json`, `batalha.json` e `samba.json`, com os 3 eventos de sempre.
