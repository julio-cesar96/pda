# 🔐 Protegendo rotas + 🚀 Autorização e deploy

**Módulo 2 · Aula 6 (Semana 14): a API do MercadoÁgil ganha login, crachá, porteiros e um endereço na internet**

Até agora, **qualquer pessoa** podia cadastrar, alterar e apagar produtos do MercadoÁgil: bastava saber o endereço. Hoje isso acaba. A API vai **cadastrar pessoas** com a senha guardada do jeito certo, **entregar um crachá** a quem faz login, **conferir o crachá** na porta e **separar quem pode o quê** (cliente, vendedor e admin). No fim, a API **sai do seu computador** e passa a responder numa URL que qualquer pessoa abre no celular.

> **Regra de ouro (a mesma de sempre):** um passo, roda, confere. Escreva uma linha, salve, teste com o `curl`, olhe o resultado. Se der erro, leia a mensagem **até o fim**: ela é uma pista, não uma bronca. Hoje, muitos "erros" são a API **funcionando**: um `401` ou um `403` no lugar certo é o segurança fazendo o trabalho dele.

---

## 📑 Sumário

1. [Como usar este material](#-como-usar-este-material)
2. [Vocabulário da aula](#-vocabulário-da-aula)
3. [O cenário: a porta está aberta](#-o-cenário-a-porta-está-aberta)
4. [1. A senha no liquidificador: registro e login com bcrypt](#1-a-senha-no-liquidificador-registro-e-login-com-bcrypt)
5. [2. O crachá (JWT) e o segurança da porta](#2-o-crachá-jwt-e-o-segurança-da-porta)
6. [3. Papéis, o admin e a catraca](#3-papéis-o-admin-e-a-catraca)
7. [✂️ Ponto de corte](#️-ponto-de-corte)
8. [4. Deploy: a cozinha sai de casa e abre na rua](#4-deploy-a-cozinha-sai-de-casa-e-abre-na-rua)
9. [🚀 Guia de deploy na Render, passo a passo](#-guia-de-deploy-na-render-passo-a-passo)
10. [Resumo e mapa da API](#-resumo-e-mapa-da-api)
11. [Exercício da aula: o DoaÁgil](#-exercício-da-aula-o-doaágil)
12. [Lista de exercícios para casa](#-lista-de-exercícios-para-casa)
13. [Erros comuns e o que eles significam](#-erros-comuns-e-o-que-eles-significam)

---

## 💻 Como usar este material

1. Você precisa do **Node.js 22** e de **internet** para o `npm install`.
2. O código pronto da aula está em [`livecoding/mercadoagil-api`](livecoding/mercadoagil-api/). Ele evolui o servidor das Aulas 4 e 5. Para rodar:

```bash
cd livecoding/mercadoagil-api
npm install
cp .env.example .env
npm run dev
```

No Windows (PowerShell), troque o `cp` por `copy .env.example .env`.

3. Para testar, use o **curl** num **segundo terminal**, **dentro da pasta do projeto** (é lá que estão os arquivos `.json` dos pedidos). No **Windows (PowerShell)**, escreva sempre `curl.exe` em vez de `curl`.
4. **Digite o código** em vez de copiar e colar. Compare com o da pasta `livecoding` só para conferir.
5. Os pontos de partida do **exercício da aula** e da **lista de casa** estão em [`exercicio-sala/doaagil-api`](exercicio-sala/doaagil-api/) e [`exercicios-casa/ingressoagil-api`](exercicios-casa/ingressoagil-api/).

### O que já vem pronto na pasta

O `mercadoagil-api` de hoje começa com tudo das aulas anteriores: rotas e controllers, CRUD de produtos no **SQLite** com o **Sequelize**, a recepcionista (middleware de log), o cofre (`.env`) e, da Aula 5, o **gerente de plantão** (`middlewares/tratarErros.js`), que responde `500` no formato `{ "erros": [...] }` quando algo quebra na cozinha, e o `400` quando o produto chega sem nome ou sem preço.

Também já estão na pasta os **arquivos de corpo** que vamos usar (crie-os **antes** de ligar o servidor, se for digitar do zero: o Nodemon reinicia quando um `.json` é criado):

| Arquivo | Para quê |
|---|---|
| `registro-cliente.json` | Cadastrar a Lia, cliente |
| `registro-vendedor.json` | Cadastrar o Bruno, vendedor da TechBahia |
| `registro-admin.json` | Tentar se cadastrar como admin (o "ataque" do bloco 3) |
| `login-cliente.json`, `login-vendedor.json` | Fazer login como Lia e como Bruno |
| `login-senha-errada.json` | Errar a senha do Bruno |
| `produto.json`, `produto-editado.json` | Os mesmos da Aula 4 |

### Pedidos com token: guarde o crachá numa variável

A partir do bloco 2, alguns pedidos levam um **token** (uma sequência enorme de letras) no header `Authorization`. Ninguém vai digitar isso: você faz login, **copia o token da resposta** e guarda numa **variável do terminal**.

**No bash (Linux, Mac ou Git Bash):**

```bash
curl -X POST http://localhost:3000/auth/login -H "Content-Type: application/json" -d "@login-vendedor.json"
# copie o valor do token, SEM as aspas, e cole no lugar do texto abaixo:
TOKEN="cole-aqui-o-token"
echo $TOKEN
curl -i -X POST http://localhost:3000/produtos -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" -d "@produto.json"
```

**No PowerShell (Windows):**

```powershell
curl.exe -X POST http://localhost:3000/auth/login -H "Content-Type: application/json" -d "@login-vendedor.json"
# copie o valor do token, SEM as aspas, e cole no lugar do texto abaixo:
$token = "cole-aqui-o-token"
echo $token
curl.exe -i -X POST http://localhost:3000/produtos -H "Content-Type: application/json" -H "Authorization: Bearer $token" -d "@produto.json"
```

| Pedaço | O que significa |
|---|---|
| `TOKEN="..."` / `$token = "..."` | Cria a variável. No bash, **sem espaço** antes e depois do `=` |
| `$TOKEN` / `$token` | Usa o valor guardado |
| `-H "Authorization: Bearer $TOKEN"` | O header com o crachá. Com **aspas duplas**, o terminal troca `$TOKEN` pelo valor. Com aspas simples, **não troca** |

> **⚠️ Três pegadinhas:**
> - A variável vive **só naquele terminal**. Abriu outro terminal? Faça login de novo e guarde de novo.
> - Esqueceu de criar a variável (ou escreveu o nome errado)? O header vai como `Bearer ` sozinho, e a API responde `401` com `Formato inválido: use Authorization: Bearer <token>`.
> - **Nunca cole um token num material, num print ou no GitHub.** Enquanto não vence, ele é a sua identidade na API.

<details>
<summary>⚡ Atalho: guardar o token sem copiar e colar</summary>

O login devolve `{"token":"..."}`. Dá para pedir ao terminal que pegue só o valor do `token`:

```bash
# bash: o node lê a resposta e mostra só o token
TOKEN=$(curl -s -X POST http://localhost:3000/auth/login -H "Content-Type: application/json" -d "@login-vendedor.json" | node -pe "JSON.parse(require('fs').readFileSync(0)).token")
```

```powershell
# PowerShell: o ConvertFrom-Json lê a resposta e o .token pega só o valor
$token = (curl.exe -s -X POST http://localhost:3000/auth/login -H "Content-Type: application/json" -d "@login-vendedor.json" | ConvertFrom-Json).token
```

O atalho do PowerShell foi testado no PowerShell 7. Se ele não funcionar no seu Windows, use o jeito de copiar e colar: ele funciona em qualquer terminal.

</details>

Este material foi testado com **Node.js 22**, **Express 5.3.0**, **Nodemon 3.1.14**, **dotenv 18.0.10**, **Sequelize 6.37.8**, **sqlite3 6.0.1**, **bcrypt 6.0.0**, **jsonwebtoken 9.0.3**, **express-rate-limit 8.7.6** e **pg 8.23.1**. As linhas `Date`, `ETag` e `Content-Length` das respostas e o próprio **token** mudam a cada teste: não precisam bater.

> **O `npm install` do bcrypt deu erro no Windows?** O `bcrypt` tem uma parte escrita em C++. A versão 6 já traz essa parte pronta para Windows, então quase sempre instala sem problema. Se mesmo assim falhar, troque pelo **bcryptjs**, que é JavaScript puro e tem **os mesmos comandos**: `npm install bcryptjs` e, no código, `import bcrypt from 'bcryptjs';`. O resto não muda, e um usa o hash do outro. Avise o professor: no projeto final, o padrão continua sendo o `bcrypt`.

---

## 📖 Vocabulário da aula

| Palavra | Significado simples |
|---|---|
| Autenticação | Descobrir **quem é** a pessoa ("quem é você?") |
| Autorização | Decidir **o que ela pode fazer** ("você pode entrar aqui?") |
| Hash | O resultado de bater a senha no **liquidificador**: dá para conferir, mas não dá para desfazer |
| bcrypt | A biblioteca que faz o hash da senha (o liquidificador) |
| `bcrypt.hash` | "Bata esta senha" (no **registro**) |
| `bcrypt.compare` | "Esta senha dá a mesma vitamina que está guardada?" (no **login**) |
| Token | Um **crachá** que a API entrega no login, para você não mandar a senha a cada pedido |
| JWT | O formato do crachá: 3 partes separadas por ponto (cabeçalho, conteúdo e assinatura) |
| Assinatura | O **carimbo** do crachá. Só quem tem o segredo (`JWT_SECRET`) consegue carimbar |
| `jwt.sign` | "Faça e carimbe um crachá" (no **login**) |
| `jwt.verify` | "Este carimbo é verdadeiro e o crachá ainda vale?" (no **segurança**) |
| `expiresIn` | A **validade** do crachá (`1h` = uma hora) |
| Header `Authorization` | O lugar do pedido onde vai o crachá: `Authorization: Bearer <token>` |
| Bearer | "Portador": quem está com o crachá na mão |
| `req.usuario` | Onde o segurança anota **quem é** a pessoa, para as próximas paradas |
| `401 Unauthorized` | "**Quem é você?**" Sem crachá, crachá falso ou vencido |
| `403 Forbidden` | "**Sei quem você é, mas você não pode.**" |
| Papel (*role*) | O tipo de usuário: `cliente`, `vendedor` ou `admin` |
| Rate limiting | Limitar quantos pedidos alguém faz por minuto (a **catraca**) |
| `429 Too Many Requests` | "Calma: você tentou vezes demais. Espere." |
| Deploy | Publicar a API num servidor da internet (a cozinha **sai de casa e abre na rua**) |
| Render | O serviço de hospedagem que o projeto final usa |
| Postgres | O banco de produção (o **depósito** que não some) |
| LGPD | A Lei Geral de Proteção de Dados: dado pessoal tem que ser **protegido** |

---

## 🛒 O cenário: a porta está aberta

O MercadoÁgil vai abrir o **painel do vendedor** para lojas de verdade. Na reunião, a pessoa de segurança mostrou um teste:

```bash
curl -i -X DELETE http://localhost:3000/produtos/1
```

```
HTTP/1.1 204 No Content
```

**Qualquer pessoa** apagou um produto. Sem login, sem senha, sem nada. Hoje vamos resolver quatro problemas, um por bloco:

| Problema | Solução de hoje |
|---|---|
| Não existe cadastro de pessoas, e senha guardada errado vira vazamento | **Registro e login** com a senha no **bcrypt** |
| A API não sabe **quem** está pedindo | O **crachá (JWT)** e o **segurança** que confere o crachá (**401**) |
| Todo mundo logado pode tudo; e um robô pode chutar senhas sem parar | **Papéis** (**403**), o admin criado por script e a **catraca** (**429**) |
| A API só existe no seu computador | O **deploy** na Render, com **Postgres** |

> **🎨 Em uma frase:** o pedido passa pela recepcionista (log), pela catraca (limite), pelo segurança (crachá) e pelo gerente da área (papel), e só então chega ao cozinheiro.

---

## 1. A senha no liquidificador: registro e login com bcrypt

**Objetivo:** criar `POST /auth/registro` e `POST /auth/login`, guardando a senha **cifrada** e conferindo-a no login.

**Por que usar?** Pense num **liquidificador**. Você coloca morango, leite e açúcar e sai uma vitamina. Duas coisas são verdade:

- **Não dá para desbater a vitamina** e ter o morango de volta;
- mas dá para **conferir**: bata os mesmos ingredientes de novo e compare as duas vitaminas.

O bcrypt faz isso com a senha. No **registro**, ele bate a senha e o banco guarda **só a vitamina** (o *hash*). No **login**, ele bate a senha digitada e **compara**. A API **nunca precisa saber** a senha de verdade.

### Primeiro, o problema: a tabela vazada

Imagine o registro mais simples possível, guardando a senha **como ela veio**:

<!-- node:skip -->
```js
const usuario = await Usuario.create({ nome, email, senha, papel });
res.status(201).json(usuario);
```

Cadastramos a Lia e o Bruno. Agora, faça de conta que o banco **vazou** (um backup esquecido, um notebook roubado, um funcionário mal-intencionado). O script `npm run ver-usuarios` mostra a tabela do jeito que um invasor veria:

```
┌─────────┬────┬───────────────┬───────────────────────┬─────────────┬────────────┐
│ (index) │ id │ nome          │ email                 │ senha       │ papel      │
├─────────┼────┼───────────────┼───────────────────────┼─────────────┼────────────┤
│ 0       │ 1  │ 'Lia Santos'  │ 'lia@email.com'       │ 'lia12345'  │ 'cliente'  │
│ 1       │ 2  │ 'Bruno Costa' │ 'bruno@techbahia.com' │ 'bruno2026' │ 'vendedor' │
└─────────┴────┴───────────────┴───────────────────────┴─────────────┴────────────┘
```

E tem mais: a resposta do registro **devolveu a senha**:

```
HTTP/1.1 201 Created
...
{"id":1,"nome":"Lia Santos","email":"lia@email.com","senha":"lia12345","papel":"cliente"}
```

Muita gente usa **a mesma senha** no e-mail, no banco e nas redes sociais. Com essa tabela, o invasor tenta `lia@email.com` + `lia12345` em todo lugar.

### A solução, passo 1: o model `Usuario`

<!-- node:skip -->
```js
// models/Usuario.js
import { DataTypes } from 'sequelize';
import { sequelize } from '../config/db.js';

// ATENÇÃO: a coluna "senha" guarda o HASH da senha (a vitamina), nunca a senha de verdade.
export const Usuario = sequelize.define(
  'Usuario',
  {
    nome: { type: DataTypes.STRING, allowNull: false },
    email: { type: DataTypes.STRING, allowNull: false, unique: true },
    senha: { type: DataTypes.STRING, allowNull: false },
    papel: { type: DataTypes.STRING, allowNull: false, defaultValue: 'cliente' },
  },
  { tableName: 'usuario', timestamps: false },
);
```

Duas novidades: `unique: true` (o banco **não aceita** dois usuários com o mesmo e-mail) e `defaultValue: 'cliente'` (se o papel não vier, vira `cliente`).

### Passo 2: o registro com o liquidificador

```bash
npm install bcrypt jsonwebtoken
```

(O `jsonwebtoken` é do bloco 2. Já instalamos os dois de uma vez.)

<!-- node:skip -->
```js
// controllers/authController.js
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { Usuario } from '../models/Usuario.js';

// O registro público só cria estes papéis. O admin NUNCA entra por aqui.
const PAPEIS_DO_REGISTRO = ['cliente', 'vendedor'];

// POST /auth/registro
export async function registrar(req, res) {
  const { nome, email, senha, papel = 'cliente' } = req.body;

  if (!nome || !email || !senha) {
    return res.status(400).json({ erros: ['Informe nome, e-mail e senha'] });
  }
  if (senha.length < 6) {
    return res.status(400).json({ erros: ['A senha precisa ter pelo menos 6 caracteres'] });
  }
  if (!PAPEIS_DO_REGISTRO.includes(papel)) {
    return res.status(400).json({ erros: ['Papel inválido: escolha cliente ou vendedor'] });
  }

  const jaExiste = await Usuario.findOne({ where: { email } });
  if (jaExiste) {
    return res.status(409).json({ erros: ['E-mail já cadastrado'] });
  }

  // Bate a senha no liquidificador. O 10 é o "custo": quanto maior, mais lento para quem tenta adivinhar.
  const hash = await bcrypt.hash(senha, 10);
  const usuario = await Usuario.create({ nome, email, senha: hash, papel });

  // A senha (mesmo o hash) NUNCA volta na resposta. O rest separa a senha do resto.
  const { senha: hashDaSenha, ...usuarioSeguro } = usuario.toJSON();
  res.status(201).json(usuarioSeguro);
}
```

Peça por peça:

- **`papel = 'cliente'`** no destructuring: se o corpo não trouxer `papel`, ele vale `'cliente'` (o valor padrão do M1).
- **`Usuario.findOne({ where: { email } })`**: uma novidade do Sequelize. É o `findByPk`, só que buscando por **outra coluna**. Traz **um** usuário com aquele e-mail, ou `null`. O SQL que ele escreve é `SELECT ... FROM usuario WHERE email = '...' LIMIT 1`.
- **`409 Conflict`**: "esse pedido bate de frente com o que já existe". É o status que a rubrica pede para regra de negócio violada.
- **`usuario.toJSON()`**: transforma o resultado do Sequelize numa ficha comum. Aí o **rest** do M1 entra: `{ senha: hashDaSenha, ...usuarioSeguro }` tira a `senha` para uma variável e junta **todo o resto** em `usuarioSeguro`.

**O arquivo de rotas** (`routes/auth.js`) e a linha no `index.js`:

<!-- node:skip -->
```js
// routes/auth.js
import express from 'express';
import { registrar, login } from '../controllers/authController.js';

export const rotasAuth = express.Router();

rotasAuth.post('/registro', registrar);
rotasAuth.post('/login', login); // a função login vem logo abaixo
```

<!-- node:skip -->
```js
// index.js (junto com os outros app.use de rotas)
app.use('/auth', rotasAuth);
```

```bash
curl -i -X POST http://localhost:3000/auth/registro -H "Content-Type: application/json" -d "@registro-cliente.json"
```

```
HTTP/1.1 201 Created
...
{"id":1,"nome":"Lia Santos","email":"lia@email.com","papel":"cliente"}
```

Cadastre também o Bruno (`registro-vendedor.json`) e tente cadastrar a Lia **de novo**:

```
HTTP/1.1 201 Created
...
{"id":2,"nome":"Bruno Costa","email":"bruno@techbahia.com","papel":"vendedor"}
```

```
HTTP/1.1 409 Conflict
...
{"erros":["E-mail já cadastrado"]}
```

Agora, o "vazamento" de novo (`npm run ver-usuarios`):

```
┌─────────┬────┬───────────────┬───────────────────────┬────────────────────────────────────────────────────────────────┬────────────┐
│ (index) │ id │ nome          │ email                 │ senha                                                          │ papel      │
├─────────┼────┼───────────────┼───────────────────────┼────────────────────────────────────────────────────────────────┼────────────┤
│ 0       │ 1  │ 'Lia Santos'  │ 'lia@email.com'       │ '$2b$10$fC4Os6vV/I.C3gZ7WW9vpOXDIoZ6TOiVfqpIKJU3g5axQ3rExN7N6' │ 'cliente'  │
│ 1       │ 2  │ 'Bruno Costa' │ 'bruno@techbahia.com' │ '$2b$10$8gIFxOJ/4tE6dTr3QKN0COQIXH6eohKCtqqslRqYMmtlL7M1n/0Fu' │ 'vendedor' │
└─────────┴────┴───────────────┴───────────────────────┴────────────────────────────────────────────────────────────────┴────────────┘
```

A senha virou vitamina. O seu hash vai ser **diferente** deste, e isso está certo: o bcrypt mistura um "tempero" aleatório (o *salt*) antes de bater. Por isso, **a mesma senha gera um hash diferente a cada registro**. O que se repete é o começo: `$2b$10$` quer dizer "bcrypt, custo 10".

### Passo 3: o login confere a vitamina

<!-- node:skip -->
```js
// POST /auth/login (no mesmo authController.js)
export async function login(req, res) {
  const { email, senha } = req.body;

  if (!email || !senha) {
    return res.status(400).json({ erros: ['Informe e-mail e senha'] });
  }

  const usuario = await Usuario.findOne({ where: { email } });
  if (!usuario) {
    return res.status(401).json({ erros: ['E-mail ou senha incorretos'] });
  }

  // Bate a senha digitada no mesmo liquidificador e compara as vitaminas
  const senhaConfere = await bcrypt.compare(senha, usuario.senha);
  if (!senhaConfere) {
    return res.status(401).json({ erros: ['E-mail ou senha incorretos'] });
  }

  // (bloco 2) aqui o login vai entregar o crachá
}
```

O `bcrypt.compare` **não dá erro** quando a senha está errada: ele devolve `false`. Com a senha certa, devolve `true`. Quem decide o que fazer com isso é o seu `if`.

```bash
curl -i -X POST http://localhost:3000/auth/login -H "Content-Type: application/json" -d "@login-senha-errada.json"
```

```
HTTP/1.1 401 Unauthorized
...
{"erros":["E-mail ou senha incorretos"]}
```

**Por que a mesma mensagem** para "e-mail não existe" e "senha errada"? Se a API dissesse "esse e-mail não existe", um invasor descobriria **quais e-mails têm conta** no MercadoÁgil, e saberia em quem mirar.

> **🎨 Em uma frase:** a senha entra no liquidificador e não volta; no login, a gente bate de novo e compara as vitaminas.

**💬 E daí?** Vazamento de banco acontece até em empresa grande. Com a senha em texto puro, o vazamento do MercadoÁgil vira o vazamento do **e-mail e do banco** dos clientes, porque muita gente repete senha. A **LGPD** obriga quem guarda dado pessoal a protegê-lo, com multa e dano à reputação quando não protege. Com o bcrypt, o que vaza é vitamina. E a rubrica é clara: **senha em texto puro é critério eliminatório** do projeto final.

**✅ Checkpoint:** um colega sugere: "e se a gente guardar a senha cifrada e, no login, **desfizer** o hash para comparar?". O que você responde?

<details>
<summary>💡 Ver resposta</summary>

Não dá para desfazer: hash é um caminho de **mão única** (a vitamina não volta a ser morango). E nem precisa: o `bcrypt.compare` bate a senha digitada e compara os resultados. Se desse para desfazer, quem roubasse o banco também conseguiria, e o hash não protegeria nada.

</details>

---

## 2. O crachá (JWT) e o segurança da porta

**Objetivo:** fazer o login devolver um **token JWT** e criar um middleware que **confere o token** antes das rotas protegidas.

**Por que usar?** Num show, você mostra o documento **uma vez**, na entrada, e ganha uma **pulseira** ou um **crachá**. Depois disso, a cada porta, o segurança só olha o crachá. Sem o crachá, você teria que mostrar o documento em toda porta.

Na API é igual. Sem token, o app teria que mandar **e-mail e senha em todo pedido**. Com token, a senha viaja **uma vez** (no login) e o app guarda o crachá.

O crachá do evento tem duas características importantes:

- **qualquer pessoa consegue ler** o que está escrito nele (o nome, a área);
- mas **só a organização consegue carimbar**. Um crachá feito em casa não tem o carimbo certo.

### Passo 1: o login entrega o crachá

No `.env`, acrescente o **segredo do carimbo** e a validade:

```
JWT_SECRET=troque-por-um-segredo-longo-e-aleatorio
JWT_EXPIRA=1h
```

Para gerar um segredo de verdade (longo e aleatório):

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

E no fim do `login`, no lugar do comentário do bloco 1:

<!-- node:skip -->
```js
  // O crachá: no conteúdo, só o id e o papel. Nada de senha, CPF ou e-mail.
  const token = jwt.sign(
    { id: usuario.id, papel: usuario.papel },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRA || '1h' },
  );

  res.json({ token });
```

O `jwt.sign` recebe **três** coisas: o **conteúdo** do crachá, o **segredo** do carimbo e as **opções** (aqui, a validade).

```bash
curl -i -X POST http://localhost:3000/auth/login -H "Content-Type: application/json" -d "@login-vendedor.json"
```

```
HTTP/1.1 200 OK
...
{"token":"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MiwicGFwZWwiOiJ2ZW5kZWRvciIsImlhdCI6...(continua)"}
```

O seu token vai ser **diferente**, mas vai começar igual, com `eyJ`. Guarde o token do Bruno na variável `TOKEN` e o da Lia na variável `TOKEN_LIA` (no PowerShell, `$token` e `$tokenLia`), como em [Pedidos com token](#pedidos-com-token-guarde-o-crachá-numa-variável).

### Passo 2: qualquer pessoa lê o crachá

O token tem **três partes** separadas por ponto: `cabeçalho.conteúdo.assinatura`. As duas primeiras são só texto **codificado** (em *base64url*), e não **cifrado**. Veja (este token de exemplo tem uma assinatura falsa, só para a leitura):

```js
// ler-token.js
const token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MiwicGFwZWwiOiJ2ZW5kZWRvciIsImlhdCI6MTc5NzI3NDE2NCwiZXhwIjoxNzk3Mjc3NzY0fQ.ASSINATURA-DE-EXEMPLO';
const [cabecalho, conteudo, assinatura] = token.split('.');

console.log(Buffer.from(cabecalho, 'base64url').toString());
console.log(Buffer.from(conteudo, 'base64url').toString());
```

```
{"alg":"HS256","typ":"JWT"}
{"id":2,"papel":"vendedor","iat":1797274164,"exp":1797277764}
```

Troque o token de exemplo pelo seu e rode de novo. O `iat` é **quando** o crachá foi feito e o `exp` é **quando ele vence** (em segundos). Faça a conta `exp - iat`: dá `3600`, ou seja, uma hora.

O site [jwt.io](https://jwt.io) mostra a mesma coisa, de um jeito mais bonito. Mas **não cole lá um token de produção**: um token válido é a identidade de alguém.

> **⚠️ O conteúdo do token NÃO é segredo.** Qualquer pessoa que pegar o token lê o que está dentro. Por isso, **nunca** coloque senha, CPF, endereço ou qualquer dado pessoal no conteúdo. É a LGPD de novo: o mínimo de dado pessoal, e só onde ele é necessário. O `id` e o `papel` bastam para a API decidir.

### Passo 3: o segurança da porta

<!-- node:skip -->
```js
// middlewares/autenticar.js
import jwt from 'jsonwebtoken';

// O "segurança da porta": confere o crachá (o token JWT) antes de deixar passar.
// O crachá vem no header:  Authorization: Bearer <token>
export function autenticar(req, res, next) {
  const cabecalho = req.headers.authorization;

  if (!cabecalho) {
    return res.status(401).json({ erros: ['Faça login: envie o token no header Authorization'] });
  }

  const [tipo, token] = cabecalho.split(' ');
  if (tipo !== 'Bearer' || !token) {
    return res.status(401).json({ erros: ['Formato inválido: use Authorization: Bearer <token>'] });
  }

  try {
    // Confere o carimbo (a assinatura) e o prazo. Se algo estiver errado, cai no catch.
    const conteudo = jwt.verify(token, process.env.JWT_SECRET);
    req.usuario = { id: conteudo.id, papel: conteudo.papel }; // quem é a pessoa, para as próximas paradas
    next();
  } catch (erro) {
    console.log('🔒 Token recusado:', erro.message);
    if (erro.name === 'TokenExpiredError') {
      return res.status(401).json({ erros: ['Token expirado: faça login de novo'] });
    }
    return res.status(401).json({ erros: ['Token inválido'] });
  }
}
```

É o mesmo molde da recepcionista: `(req, res, next)`. A diferença é que o segurança **pode barrar**: responde `401` e **não chama** o `next()`.

- **`req.headers.authorization`**: o Express guarda os headers do pedido em `req.headers`, com o nome em letra minúscula.
- **`split(' ')`**: separa `"Bearer eyJ..."` em `['Bearer', 'eyJ...']`, e o destructuring de array pega as duas partes.
- **`try` / `catch`**: o `jwt.verify` **lança um erro** quando o carimbo é falso ou o crachá venceu. O `catch` pega o erro e responde `401`, em vez de derrubar o pedido.
- **`req.usuario`**: o segurança anota **quem é** a pessoa. Quem vem depois (no bloco 3) usa essa anotação.

**Use o segurança só nas rotas que mudam algo.** A vitrine continua pública:

<!-- node:skip -->
```js
// routes/produtos.js
import { autenticar } from '../middlewares/autenticar.js';

rotasProdutos.get('/', listar);
rotasProdutos.get('/:id', buscarPorId);
rotasProdutos.post('/', autenticar, criar);
rotasProdutos.put('/:id', autenticar, atualizar);
rotasProdutos.delete('/:id', autenticar, remover);
```

Repare: **um middleware pode entrar numa rota só**, entre o caminho e o controller. O Express chama um depois do outro, da esquerda para a direita.

Sem token, com o token do Bruno, e com o token da Lia (nesta ordem, com o banco começando sem produtos):

```bash
curl -i -X POST http://localhost:3000/produtos -H "Content-Type: application/json" -d "@produto.json"
curl -i -X POST http://localhost:3000/produtos -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" -d "@produto.json"
curl -i -X POST http://localhost:3000/produtos -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN_LIA" -d "@produto.json"
```

```
HTTP/1.1 401 Unauthorized
...
{"erros":["Faça login: envie o token no header Authorization"]}
```

```
HTTP/1.1 201 Created
...
{"id":1,"nome":"Monitor","preco":1600}
```

```
HTTP/1.1 201 Created
...
{"id":2,"nome":"Monitor","preco":1600}
```

O segurança funciona: sem crachá, ninguém entra. Mas repare no último: **a Lia, que é cliente, cadastrou um produto**. Guarde esse problema: o bloco 3 resolve.

### E se alguém falsificar o crachá?

O conteúdo é só texto codificado. Então um "espertinho" pega o token do Bruno, troca `"papel":"vendedor"` por `"papel":"admin"`, codifica de novo e manda. O que acontece?

```
HTTP/1.1 401 Unauthorized
...
{"erros":["Token inválido"]}
```

No terminal do servidor:

```
🔒 Token recusado: invalid signature
```

**Assinatura inválida.** O carimbo foi feito para o conteúdo **original**. Mudou uma letra do conteúdo, o carimbo não confere mais, e só quem tem o `JWT_SECRET` consegue carimbar de novo. É por isso que o `JWT_SECRET` **mora no cofre** e nunca vai para o GitHub.

As mensagens que o `jwt.verify` mostra no terminal do servidor (no `🔒 Token recusado:`):

| O que mandaram | Mensagem no terminal do servidor | Resposta da API |
|---|---|---|
| Conteúdo alterado, ou token assinado com outro segredo | `invalid signature` | `401` `Token inválido` |
| Um texto que nem parece token (`abc123`) | `jwt malformed` | `401` `Token inválido` |
| Uma letra trocada no cabeçalho | `invalid token` | `401` `Token inválido` |
| Um token vencido | `jwt expired` | `401` `Token expirado: faça login de novo` |

> **Por que a API não conta o motivo exato?** Para não ensinar o invasor. "Assinatura inválida" diria a ele que o formato está certo e só falta o carimbo. O motivo fica **no terminal do servidor**, para quem cuida da API.

> **🎨 Em uma frase:** o crachá tem três partes; qualquer um lê o conteúdo, mas só quem tem o segredo carimba, e o segurança confere o carimbo e a validade em toda porta.

**💬 E daí?** É assim que o app do MercadoÁgil vai funcionar: a pessoa faz login **uma vez**, o app guarda o token e o envia em cada pedido. A senha não fica viajando. E como o crachá **vence**, um token roubado tem prazo para parar de funcionar.

**✅ Checkpoint:** o time do app pergunta: "posso guardar o CPF do cliente dentro do token, para não precisar buscar no banco?". O que você responde, e por quê?

<details>
<summary>💡 Ver resposta</summary>

Não. O conteúdo do token é **legível por qualquer pessoa** que tiver o token (basta o `Buffer.from(..., 'base64url')`). O token viaja em todo pedido e pode ficar guardado no celular, em logs e em prints. CPF é dado pessoal protegido pela LGPD: ele fica no banco, e a API busca quando precisar. No token, só o mínimo: o `id` e o `papel`.

</details>

---

## 3. Papéis, o admin e a catraca

**Objetivo:** deixar cada papel abrir só as portas dele (`403`), criar o admin **fora** do registro público e limitar as tentativas de login (`429`).

### 3.1 Papéis: ter crachá não abre todas as portas

**Por que usar?** Num evento, todo mundo tem crachá. Mas o crachá do **público** não abre a **área VIP**, a **cozinha** nem o **caixa**. Na porta de cada área, um segundo segurança confere **o tipo** do crachá.

No MercadoÁgil, o bloco 2 deixou a **Lia, que é cliente**, cadastrar produto. Falta esse segundo segurança: o que confere o **papel**.

#### A fábrica de seguranças

Queremos escrever nas rotas algo como `autorizar('vendedor', 'admin')`: "só vendedor ou admin passa". Mas o Express precisa de uma função `(req, res, next)`. A solução é uma **função que fabrica o middleware**:

<!-- node:skip -->
```js
// middlewares/autorizar.js
// A "fábrica de seguranças": autorizar('vendedor', 'admin') devolve um segurança
// que só deixa passar quem tem um desses papéis.
// Ele vem DEPOIS do autenticar, porque precisa saber quem é a pessoa (req.usuario).
export function autorizar(...papeisPermitidos) {
  return (req, res, next) => {
    if (!papeisPermitidos.includes(req.usuario.papel)) {
      return res.status(403).json({ erros: ['Você não tem permissão para fazer isso'] });
    }
    next();
  };
}
```

- **`...papeisPermitidos`**: é o **rest** do M1, agora nos parâmetros. Junta todos os papéis que você passar num array: `autorizar('vendedor', 'admin')` vira `['vendedor', 'admin']`.
- **`return (req, res, next) => { ... }`**: a fábrica **devolve uma função**. É essa função que o Express usa como middleware. Cada vez que você escreve `autorizar(...)`, sai um segurança novo, com a lista de papéis dele.
- **`req.usuario.papel`**: quem anotou isso foi o `autenticar`. Por isso a ordem importa: **primeiro** `autenticar`, **depois** `autorizar`.

<!-- node:skip -->
```js
// routes/produtos.js
import { autenticar } from '../middlewares/autenticar.js';
import { autorizar } from '../middlewares/autorizar.js';

// A vitrine é pública: qualquer pessoa vê
rotasProdutos.get('/', listar);
rotasProdutos.get('/:id', buscarPorId);

// O painel do vendedor: primeiro o segurança confere o crachá (401),
// depois confere se o papel abre esta porta (403). Só então o cozinheiro trabalha.
rotasProdutos.post('/', autenticar, autorizar('vendedor', 'admin'), criar);
rotasProdutos.put('/:id', autenticar, autorizar('vendedor', 'admin'), atualizar);
rotasProdutos.delete('/:id', autenticar, autorizar('vendedor', 'admin'), remover);
```

#### O "E daí?" da aula: o mesmo pedido, três respostas

O **mesmo** `POST /produtos`, com o **mesmo** `produto.json`. Só muda o crachá:

```bash
curl -i -X POST http://localhost:3000/produtos -H "Content-Type: application/json" -d "@produto.json"
curl -i -X POST http://localhost:3000/produtos -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN_LIA" -d "@produto.json"
curl -i -X POST http://localhost:3000/produtos -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" -d "@produto.json"
```

```
HTTP/1.1 401 Unauthorized
...
{"erros":["Faça login: envie o token no header Authorization"]}
```

```
HTTP/1.1 403 Forbidden
...
{"erros":["Você não tem permissão para fazer isso"]}
```

```
HTTP/1.1 201 Created
...
{"id":3,"nome":"Monitor","preco":1600}
```

(O id é `3` porque os produtos `1` e `2` foram criados no bloco 2.)

| Status | A pergunta do segurança | Quando |
|---|---|---|
| `401 Unauthorized` | "**Quem é você?**" | Sem token, token falso, token vencido |
| `403 Forbidden` | "**Sei quem você é, mas você não pode.**" | Token válido, papel errado |
| `201 Created` | "Pode passar." | Token válido, papel certo |

> Apesar do nome em inglês (*Unauthorized*), o `401` é sobre **autenticação** ("não sei quem você é"). O `403` é que é sobre **autorização**. Pegadinha clássica de entrevista.

Agora, o Bruno apaga o produto `2` (o que a Lia criou quando a porta estava aberta):

```bash
curl -i -X DELETE http://localhost:3000/produtos/2 -H "Authorization: Bearer $TOKEN"
```

```
HTTP/1.1 204 No Content
```

Funcionou, mas repare: **o Bruno apagou um produto que não era dele**. Hoje a regra é "vendedor pode mexer em produtos". No projeto final, a regra é mais fina: **vendedor só altera os próprios produtos**. Isso fica com o SQUAD de vocês (veja a seção "Segurança" da rubrica).

### 3.2 O registro público nunca cria admin

O "espertinho" tenta se cadastrar como admin (`registro-admin.json`):

```bash
curl -i -X POST http://localhost:3000/auth/registro -H "Content-Type: application/json" -d "@registro-admin.json"
```

```
HTTP/1.1 400 Bad Request
...
{"erros":["Papel inválido: escolha cliente ou vendedor"]}
```

Quem barrou foi a lista `PAPEIS_DO_REGISTRO`, lá no bloco 1. Então **como nasce o admin?** Por um **script**, que só quem tem acesso ao servidor consegue rodar. O e-mail e a senha dele vêm do cofre:

```
ADMIN_EMAIL=admin@mercadoagil.com
ADMIN_SENHA=troque-esta-senha
```

<!-- node:skip -->
```js
// scripts/criar-admin.js
// Cria o usuário admin, FORA do registro público. Rode com:  npm run criar-admin
import 'dotenv/config';
import bcrypt from 'bcrypt';
import { sequelize } from '../config/db.js';
import { Usuario } from '../models/Usuario.js';

const email = process.env.ADMIN_EMAIL;
const senha = process.env.ADMIN_SENHA;

if (!email || !senha) {
  console.log('Faltou ADMIN_EMAIL ou ADMIN_SENHA no .env');
  process.exit(1);
}

await sequelize.sync(); // garante que a tabela "usuario" existe

const jaExiste = await Usuario.findOne({ where: { email } });
if (jaExiste) {
  console.log('O admin já existe:', email);
} else {
  const hash = await bcrypt.hash(senha, 10);
  await Usuario.create({ nome: 'Admin do MercadoÁgil', email, senha: hash, papel: 'admin' });
  console.log('Admin criado:', email);
}

await sequelize.close();
```

No `package.json`, o atalho: `"criar-admin": "node scripts/criar-admin.js"`. Rodando duas vezes:

```bash
npm run criar-admin
npm run criar-admin
```

```
Admin criado: admin@mercadoagil.com
O admin já existe: admin@mercadoagil.com
```

O script **não cria dois admins**: na segunda vez, ele vê que o e-mail já existe e para. No projeto final, quem cria o admin é o **seeder** (a mesma ideia, com o `sequelize-cli`).

### 3.3 A catraca: 5 tentativas por minuto

**Por que usar?** Sem limite, um robô tenta **milhares de senhas por minuto** no login do Bruno, até acertar. A solução é uma **catraca**: só deixa passar 5 por minuto, por endereço (IP).

```bash
npm install express-rate-limit
```

<!-- node:skip -->
```js
// middlewares/limitarLogin.js
import { rateLimit } from 'express-rate-limit';

// A "catraca" do login: no máximo 5 tentativas por minuto, por endereço (IP).
// A 6ª tentativa recebe 429 (Too Many Requests), mesmo com a senha certa.
export const limitarLogin = rateLimit({
  windowMs: 60 * 1000, // a janela: 1 minuto, em milissegundos
  limit: 5, // tentativas por janela
  message: { erros: ['Muitas tentativas de login. Espere 1 minuto e tente de novo.'] },
  standardHeaders: 'draft-8', // manda os headers RateLimit e RateLimit-Policy
  legacyHeaders: false, // não manda os antigos X-RateLimit-*
});
```

Aqui o `rateLimit(...)` já **é** uma fábrica, como o nosso `autorizar`: você passa as regras e recebe o middleware pronto. Ele entra **só no login**:

<!-- node:skip -->
```js
// routes/auth.js
import { limitarLogin } from '../middlewares/limitarLogin.js';

rotasAuth.post('/registro', registrar);
rotasAuth.post('/login', limitarLogin, login); // a catraca vem antes do login
```

Cinco tentativas com a senha errada e, na sexta, a senha **certa**:

```bash
curl -i -X POST http://localhost:3000/auth/login -H "Content-Type: application/json" -d "@login-senha-errada.json"
```

As 5 primeiras:

```
HTTP/1.1 401 Unauthorized
...
{"erros":["E-mail ou senha incorretos"]}
```

A 6ª, com o `login-vendedor.json` (a senha certa):

```
HTTP/1.1 429 Too Many Requests
X-Powered-By: Express
RateLimit: "5-in-1min"; r=0; t=60
RateLimit-Policy: "5-in-1min"; q=5; w=60; pk=:MTJjYTE3YjQ5YWYy:
Retry-After: 60
Content-Type: application/json; charset=utf-8
...
{"erros":["Muitas tentativas de login. Espere 1 minuto e tente de novo."]}
```

Os headers contam tudo: `r=0` (sobraram **0** tentativas), `t=60` e `Retry-After: 60` (tente de novo daqui a **60 segundos**). Nas respostas anteriores, o `r` foi caindo: 4, 3, 2, 1, 0. O `pk` muda de computador para computador.

> **A catraca conta TODOS os logins**, certos e errados. Se você fez logins há menos de 1 minuto, o `429` pode chegar antes da 6ª tentativa. Espere 1 minuto e recomece. Reiniciar o servidor também zera a contagem (ela mora na memória).

> **🎨 Em uma frase:** o pedido passa pela catraca (429), pelo segurança do crachá (401) e pelo segurança da área (403), nessa ordem, e só então chega ao cozinheiro.

**💬 E daí?** Num marketplace, um vendedor com a conta invadida pode ter o preço dos produtos trocado ou a loja apagada, e um cliente pode ver pedidos que não são dele. Papéis e catraca são o que separa um "app de faculdade" de uma API em que uma empresa confia. E na entrevista técnica, "qual a diferença entre 401 e 403?" é pergunta certa.

**✅ Checkpoint:** a Lia (cliente) tenta `DELETE /produtos/3` com o token dela. E alguém **sem token** tenta o mesmo. Que status cada um recebe, e por quê?

<details>
<summary>💡 Ver resposta</summary>

A Lia recebe **`403`**: o crachá dela é válido (o segurança sabe quem ela é), mas o papel `cliente` não abre a porta do `DELETE`. Quem está sem token recebe **`401`**: o primeiro segurança nem sabe quem é a pessoa. O `autorizar` nem chega a rodar, porque o `autenticar` barra antes.

</details>

---

## ✂️ Ponto de corte

Se a aula de hoje terminar aqui, o **bloco 4 (deploy)** continua na **próxima aula** (cerca de 22 minutos, com a retomada). O exercício de hoje (o DoaÁgil) precisa **só** do que vimos até aqui. O exercício de casa que acompanha o deploy é o **Exercício 4** (a bilheteria na internet): faça os passos 1 a 3 dele antes da próxima aula, porque eles não dependem da Render.

---

## 4. Deploy: a cozinha sai de casa e abre na rua

**Objetivo:** preparar a API para rodar num servidor da internet, com **Postgres** em produção e **SQLite** no seu computador, mudando **só a conexão**.

**Por que usar?** Até hoje, o MercadoÁgil é uma cozinha **na sua casa**: só funciona com o seu computador ligado, e só você come. Fazer o **deploy** é abrir o restaurante **na rua**: um endereço fixo, aberto para qualquer pessoa, mesmo com o seu computador desligado. O serviço que vamos usar é a **Render**, o mesmo do projeto final.

### Primeiro, o problema: o SQLite na Render some

O SQLite é um **arquivo** na pasta do projeto. Na Render, a pasta do projeto é **descartável**: o plano gratuito tem um disco *efêmero*, e a documentação da Render avisa que as mudanças nos arquivos (inclusive um banco SQLite) **se perdem a cada deploy, reinício ou quando o serviço dorme**. E o serviço gratuito **dorme** depois de 15 minutos sem pedidos.

Na prática, a história seria esta:

1. Você publica a API com SQLite. O Bruno se cadastra e faz login. Tudo funciona. 🎉
2. Ninguém usa a API por 15 minutos. O serviço dorme e o arquivo `mercadoagil.sqlite` **é apagado**.
3. O Bruno volta e faz login:

```
HTTP/1.1 401 Unauthorized
{"erros":["E-mail ou senha incorretos"]}
```

O Bruno **não existe mais**. Nem os produtos dele. Por isso, **em produção, o banco é o Postgres**: um serviço separado, que guarda os dados num lugar que não some. É como trocar a **geladeira de casa** por um **depósito** com contrato.

### A solução: a conexão escolhida pelo cofre

No seu computador, continuamos com o SQLite (é rápido e não precisa instalar nada). Na Render, o Postgres. Quem decide é o `.env`: **se existe `DATABASE_URL`, é Postgres; se não existe, é SQLite.**

```bash
npm install pg
```

<!-- node:skip -->
```js
// config/db.js
import { Sequelize } from 'sequelize';

// A conexão com o banco, escolhida pelo cofre (.env):
// - SEM DATABASE_URL (o seu computador): SQLite, um arquivo na pasta do projeto;
// - COM DATABASE_URL (a Render, ou o PGlite): PostgreSQL.
// Os models, os controllers e as rotas NÃO mudam: muda só esta conexão.
const urlDoBanco = process.env.DATABASE_URL;

let sequelize;

if (urlDoBanco) {
  sequelize = new Sequelize(urlDoBanco, {
    dialect: 'postgres',
    logging: false,
    // O PGlite (Postgres de desenvolvimento) aceita só 1 conexão
    pool: { max: process.env.DB_LOCAL === 'pglite' ? 1 : 5 },
    // SSL (conexão cifrada) só quando o .env pedir: DB_SSL=true
    dialectOptions: process.env.DB_SSL === 'true' ? { ssl: { require: true, rejectUnauthorized: false } } : {},
  });
} else {
  sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: process.env.DB_ARQUIVO || 'mercadoagil.sqlite',
    logging: false, // troque para console.log para ver o SQL que o Sequelize escreve
  });
}

export { sequelize };
```

É a mesma lição da Aula 4: **trocar o cozinheiro sem mexer no cardápio**. Hoje trocamos o **depósito** sem mexer em model, controller ou rota.

| | No meu computador (desenvolvimento) | Na Render (produção) |
|---|---|---|
| Banco | SQLite (o arquivo `mercadoagil.sqlite`) | Postgres da Render |
| Quem diz | O `.env` **sem** `DATABASE_URL` | A variável `DATABASE_URL` **no painel** da Render |
| `JWT_SECRET` | No `.env` | No painel da Render (**outro valor**) |
| Porta | `PORT=3000` no `.env` | A Render escolhe (o padrão dela é `10000`) |
| Reiniciou | Os dados continuam | Os dados continuam (estão no Postgres) |

### A porta: quem escolhe é a Render

Desde a Aula 4, o `index.js` tem `const porta = process.env.PORT || 3000;`. Hoje esse `||` mostra para que serve. A Render diz a porta pela variável `PORT`, e a documentação dela pede que o servidor **use essa variável**. Um servidor com a porta **escrita no código** ignora o que a Render pediu.

O teste no seu computador, fingindo ser a Render (`PORT=10000`), com um `index.js` que tem `const porta = 3000;`:

```
Servidor do MercadoÁgil rodando em http://localhost:3000
```

```bash
curl -i http://localhost:10000/produtos
```

```
curl: (7) Failed to connect to localhost port 10000 after 1 ms: Couldn't connect to server
```

Ninguém atende na porta que foi pedida. Com o `process.env.PORT || 3000`, o mesmo teste liga em `http://localhost:10000` e responde. Na Render, quando o serviço não abre a porta esperada, o log do deploy mostra mensagens como `No open ports detected, continuing to scan...`, e o deploy pode falhar.

> No PowerShell, para fingir a porta da Render: `$env:PORT="10000"; npm start`. No bash: `PORT=10000 npm start`.

### Os "porteiros" da Render e a catraca

Na Render, o pedido não chega direto na sua API: ele passa antes por **porteiros** da Render (os *proxies*). Para a catraca do login, isso é um problema: ela enxergaria o **IP do porteiro**, e não o de quem pediu. Resultado: **todo mundo dividiria as mesmas 5 tentativas**, e o log se encheria deste aviso do `express-rate-limit`:

```
ValidationError: The 'X-Forwarded-For' header is set but the Express 'trust proxy' setting is false (default). This could indicate a misconfiguration which would prevent express-rate-limit from accurately identifying users.
```

A solução é dizer ao Express **quantos porteiros** confiar. Isso só vale na Render, então vem de uma variável que você coloca **só no painel**:

<!-- node:skip -->
```js
// index.js, logo depois do const porta
// Na Render, todo pedido passa por "porteiros" (proxies) antes de chegar aqui.
// O TRUST_PROXY (só no painel da Render) diz quantos são, para a catraca do login
// enxergar o IP de verdade de quem pediu. No seu computador, deixe sem.
if (process.env.TRUST_PROXY) {
  app.set('trust proxy', Number(process.env.TRUST_PROXY));
}
```

**Por que não ligar sempre?** Porque, no seu computador, não existe porteiro: com o `trust proxy` ligado, qualquer pessoa mandaria um header `X-Forwarded-For` inventado e ganharia **5 tentativas novas a cada pedido**, furando a catraca.

### A versão do Node

No `package.json`, diga à Render qual Node usar (o mesmo da aula):

```json
"engines": { "node": "22.x" }
```

Sem isso, a Render usa a versão padrão dela, que pode ser outra.

### A prova, antes de publicar: Postgres no seu computador

Dá para testar o caminho do Postgres **sem a Render**, com o **PGlite** (o mesmo da rubrica do projeto final). No `livecoding`, ele já está instalado (`npm i -D @electric-sql/pglite @electric-sql/pglite-socket`) e tem o atalho `npm run db:start`.

Num terminal, ligue o banco e **deixe aberto**:

```bash
npm run db:start
```

```
PGlite database initialized
PGLiteSocketServer listening on {"port":5544,"host":"127.0.0.1"}
```

No `.env`, acrescente:

```
DATABASE_URL=postgres://postgres:postgres@127.0.0.1:5544/postgres
DB_LOCAL=pglite
```

Ligue a API, cadastre o Bruno, faça login, crie um produto, **reinicie a API** e liste:

```
HTTP/1.1 201 Created
{"id":1,"nome":"Bruno Costa","email":"bruno@techbahia.com","papel":"vendedor"}
HTTP/1.1 201 Created
{"id":1,"nome":"Monitor","preco":1600}
[{"id":1,"nome":"Monitor","preco":1600}]
```

O mesmo código, agora num **Postgres**. Para voltar ao SQLite, comente as duas linhas no `.env`.

> **⚠️ O PGlite aceita só 1 conexão.** Com a API ligada, o `npm run criar-admin` falha com `Connection terminated unexpectedly`. Desligue a API, rode o script e ligue de novo. (Na Render, o Postgres aceita várias conexões.)

> **🎨 Em uma frase:** no meu computador, SQLite e `.env`; na Render, Postgres e as variáveis no painel. O código é o mesmo, só o cofre muda.

**💬 E daí?** Uma API que só roda no seu computador não serve para ninguém: o time do app não consegue usar, e o recrutador não consegue testar. Com o deploy, o link vai no **README** e no **LinkedIn**, e qualquer pessoa abre no celular. É também um requisito do projeto final: **API publicada na Render, com Postgres que guarda os dados**.

**✅ Checkpoint:** um colega publicou a API com SQLite e diz: "funcionou! testei agora". Que pergunta você faz para ele, e o que deve acontecer amanhã de manhã?

<details>
<summary>💡 Ver resposta</summary>

"E depois de 15 minutos sem uso, ou depois do próximo deploy?" No plano gratuito da Render, o disco é apagado quando o serviço dorme, reinicia ou recebe um deploy novo. Amanhã de manhã, o arquivo SQLite terá sumido: os usuários não existem mais e o login responde `401`. A solução é um Postgres da Render, ligado pela `DATABASE_URL`.

</details>

---

## 🚀 Guia de deploy na Render, passo a passo

Este guia segue a documentação oficial da Render (links no fim). **O painel da Render muda de vez em quando:** se um botão estiver com outro nome, procure pela ideia (por exemplo, "New" e "Web Service") e confira na documentação.

> **⚠️ O que este guia NÃO testou:** os passos 2 a 7 acontecem no painel da Render e não foram executados na preparação deste material. Os passos 1 e 8 (do seu computador) foram testados. Se algo for diferente na tela, confie na documentação e avise o professor.

**Passo 1: teste do zero no seu computador.** Num terminal novo, numa cópia do projeto **sem** a `node_modules` e **sem** o `.env` (é assim que a Render recebe o código):

```bash
npm ci
PORT=10000 JWT_SECRET=um-segredo-qualquer npm start
```

```
Servidor do MercadoÁgil rodando em http://localhost:10000
```

O `npm ci` instala **exatamente** as versões do `package-lock.json` (por isso o `package-lock.json` vai para o GitHub). Se este passo falhar no seu computador, vai falhar na Render.

**Passo 2: o código no GitHub.** A Render publica a partir de um repositório do GitHub. Confira com `git status` que **não aparecem** `node_modules`, `.env` nem `*.sqlite` (o `.gitignore` cuida disso). Adicione os arquivos **pelo nome**, nunca com `git add .`:

```bash
git status
git add index.js package.json package-lock.json .gitignore .env.example config controllers middlewares models routes scripts
git commit -m "feat: login com JWT, papéis e configuração para deploy"
git push
```

**Passo 3: o banco. Crie um Postgres na Render.** No painel, **New > Postgres**. Dê um nome (`mercadoagil-db`), escolha a **região** (guarde qual foi: o serviço da API precisa estar na **mesma**) e o plano **Free**. Quando ele ficar pronto, copie a **Internal Database URL**.

> O Postgres gratuito da Render **expira 30 dias depois de criado**. Para o projeto final, crie o de vocês perto da entrega, não agora.

**Passo 4: a API. Crie um Web Service.** No painel, **New > Web Service** e conecte o seu repositório. Preencha:

| Campo | Valor |
|---|---|
| Language (ou Runtime) | `Node` |
| Region | A **mesma** do Postgres |
| Root Directory | Vazio, se o `package.json` está na raiz do repositório. Se o projeto está numa subpasta, o caminho dela (ex.: `livecoding/mercadoagil-api`) |
| Build Command | `npm ci` |
| Start Command | `npm start` |
| Instance Type | `Free` |

**Passo 5: o cofre da Render (as variáveis de ambiente).** Na seção de variáveis de ambiente (*Environment Variables*), cadastre:

| Variável | Valor |
|---|---|
| `DATABASE_URL` | A **Internal Database URL** do passo 3 |
| `JWT_SECRET` | Um segredo **novo**, gerado com `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. **Não** use o mesmo do seu `.env` |
| `TRUST_PROXY` | `1` |

**Não** cadastre `PORT` (a Render define sozinha), `DB_LOCAL` (é só do PGlite) nem `DB_SSL` (a URL interna não precisa de SSL).

**Passo 6: o deploy.** Clique para criar o serviço. A Render baixa o código, roda o `npm ci` e depois o `npm start`. Acompanhe os **Logs**: o sinal de sucesso é a sua mensagem, `Servidor do MercadoÁgil rodando em http://localhost:10000` (o texto diz "localhost" porque é a sua mensagem; quem atende de fora é a Render). O primeiro deploy pode levar alguns minutos.

**Passo 7: o teste na internet.** A Render mostra a URL do serviço, no formato `https://nome-do-servico.onrender.com`. Abra no **celular**: `https://nome-do-servico.onrender.com/produtos`. Depois, do seu terminal, repita o "E daí?" do bloco 3, trocando `http://localhost:3000` pela URL da Render:

```bash
curl -i -X POST https://nome-do-servico.onrender.com/auth/registro -H "Content-Type: application/json" -d "@registro-vendedor.json"
```

O resultado esperado é o mesmo do seu computador: `201` no registro, `200` no login, e `401`, `403` e `201` no `POST /produtos`, conforme o token.

> **Demorou quase um minuto para responder?** O serviço gratuito **dorme** depois de 15 minutos sem pedidos e leva cerca de um minuto para acordar. É normal. Os dados **não somem**, porque estão no Postgres.

**Passo 8 (🔵 extra): o admin em produção.** O script `criar-admin` roda no **seu computador**, conectado ao Postgres da Render pela **External Database URL** (a interna só funciona dentro da Render). Conexões de fora da Render exigem SSL, por isso entra o `DB_SSL=true`:

```bash
DATABASE_URL="cole-aqui-a-external-database-url" DB_SSL=true ADMIN_EMAIL="admin@mercadoagil.com" ADMIN_SENHA="uma-senha-forte" npm run criar-admin
```

```powershell
$env:DATABASE_URL="cole-aqui-a-external-database-url"; $env:DB_SSL="true"; $env:ADMIN_EMAIL="admin@mercadoagil.com"; $env:ADMIN_SENHA="uma-senha-forte"; npm run criar-admin
```

No PowerShell, essas variáveis ficam valendo até você fechar o terminal: feche-o depois, para não usar o banco de produção sem querer. Este passo **não foi testado contra a Render**: o que foi testado é que, com `DB_SSL=true`, a conexão **pede** SSL. Se aparecer um aviso `SECURITY WARNING: The SSL modes 'prefer', 'require'...`, é só um aviso do `pg` sobre o `?sslmode=require` que vem no fim da URL externa.

**Documentação oficial usada neste guia:**

- Planos gratuitos (disco efêmero, serviço que dorme, Postgres que expira): https://render.com/docs/free
- Web Services e a porta (`PORT`, `0.0.0.0`): https://render.com/docs/web-services
- Variáveis de ambiente: https://render.com/docs/configure-environment-variables
- Variáveis que a Render define sozinha: https://render.com/docs/environment-variables
- Criar e conectar ao Postgres (URL interna e externa): https://render.com/docs/postgresql-creating-connecting
- Versão do Node: https://render.com/docs/node-version
- Projeto numa subpasta (Root Directory): https://render.com/docs/monorepo-support
- Deploy de uma app Express: https://render.com/docs/deploy-node-express-app

---

## 🧠 Resumo e mapa da API

| Quero... | Uso |
|---|---|
| Guardar a senha com segurança | `const hash = await bcrypt.hash(senha, 10);` e salvar o `hash` |
| Conferir a senha no login | `await bcrypt.compare(senhaDigitada, usuario.senha)` (devolve `true` ou `false`) |
| Buscar por outra coluna | `await Usuario.findOne({ where: { email } })` |
| Nunca devolver a senha | `const { senha: hashDaSenha, ...usuarioSeguro } = usuario.toJSON();` |
| Entregar o crachá | `jwt.sign({ id, papel }, process.env.JWT_SECRET, { expiresIn: '1h' })` |
| Conferir o crachá | `jwt.verify(token, process.env.JWT_SECRET)` dentro de `try` / `catch` |
| Ler o header do crachá | `req.headers.authorization` e `split(' ')` |
| Proteger uma rota | `rotas.post('/', autenticar, criar)` |
| Proteger por papel | `rotas.post('/', autenticar, autorizar('vendedor', 'admin'), criar)` |
| Criar o admin | Um script (`npm run criar-admin`), nunca o registro público |
| Limitar o login | `rateLimit({ windowMs: 60 * 1000, limit: 5, message: { erros: [...] } })` |
| Trocar SQLite por Postgres | `DATABASE_URL` no cofre e o `config/db.js` que escolhe |
| Usar a porta da hospedagem | `process.env.PORT \|\| 3000` |

| Status | Quer dizer | Quando usamos hoje |
|---|---|---|
| `200 OK` | Deu certo, aqui está | Login (devolve o token) |
| `201 Created` | Criei | Registro, produto criado por vendedor |
| `400 Bad Request` | O pedido veio com problema | Faltou nome, e-mail ou senha; papel `admin` no registro |
| `401 Unauthorized` | **Quem é você?** | Senha errada; sem token; token falso ou vencido |
| `403 Forbidden` | **Sei quem você é, mas você não pode** | Cliente tentando cadastrar produto |
| `409 Conflict` | Bate de frente com o que já existe | E-mail já cadastrado |
| `429 Too Many Requests` | Tentou vezes demais | 6ª tentativa de login em 1 minuto |
| `500 Internal Server Error` | A cozinha errou | Faltou o `JWT_SECRET` no `.env` |

### O mapa da API do MercadoÁgil (agora com "quem acessa")

| Método | Caminho | O que faz | Quem acessa | Sem permissão | Quando |
|---|---|---|---|---|---|
| `GET` | `/` | Boas-vindas | Público | | ✅ Aula 3 |
| `POST` | `/auth/registro` | Cria um usuário `cliente` ou `vendedor` | Público | `400` se pedir `admin` | ✅ Hoje |
| `POST` | `/auth/login` | Confere e-mail e senha e devolve o token | Público (5 por minuto) | `401` senha errada, `429` | ✅ Hoje |
| `GET` | `/produtos` e `/produtos/:id` | Lista e mostra produtos | Público | | ✅ Aulas 3 e 4 |
| `POST` | `/produtos` | Cadastra um produto | Vendedor ou admin | `401` sem login, `403` cliente | ✅ Hoje |
| `PUT` | `/produtos/:id` | Altera um produto | Vendedor ou admin | `401`, `403` | ✅ Hoje |
| `DELETE` | `/produtos/:id` | Tira um produto do ar | Vendedor ou admin | `401`, `403` | ✅ Hoje |
| `GET` | `/vendedores` e `/vendedores/:id` | Lista e mostra vendedores | Público | | ✅ Aula 4 |
| vários | `/pedidos`, `/cupons`, `/relatorios`... | O resto do marketplace, e a regra "vendedor só altera o **próprio** produto" | Veja a rubrica | | ⏳ Projeto final |

> **🎨 O caminho do pedido, em uma frase:** recepcionista (log) → catraca (429, só no login) → segurança do crachá (401) → segurança da área (403) → cozinheiro (controller).

---

## 👥 Exercício da aula: o DoaÁgil

**Tempo:** até 45 minutos (estimativa: 42 min). **Em dupla:** a **pilota** digita e a **navegadora** lê o enunciado, confere o resultado esperado e **propõe outra forma** quando discordar. **Troquem de papel a cada passo.**

### 🎯 O cenário

> O **DoaÁgil** liga **mercados e padarias do bairro**, que têm alimentos em bom estado sobrando no fim do dia, a **ONGs e cozinhas comunitárias**, que transformam esses alimentos em refeições. Os **doadores** publicam as doações; as **ONGs** consultam e vão buscar.
>
> A API já lista e recebe doações, mas **qualquer pessoa** consegue publicar uma doação falsa, e uma ONG pode atravessar a cidade à toa. Vocês vão colocar **cadastro, login, crachá e papel** nessa API.

### 🧭 Como a dupla trabalha (High Agency na prática)

- **Bias to Action:** **um passo, roda, confere.** Não escrevam o login inteiro para só depois testar.
- **Clear Thinking:** antes de cada passo, digam em voz alta: **"quem é prejudicado se essa porta ficar aberta: a padaria, a ONG ou as famílias que recebem a comida?"**
- **Discordância Positiva:** em pelo menos **2 passos**, a navegadora propõe **outra forma** (outra mensagem, outro status, outro nome). A dupla testa ou discute as duas e decide **por argumento**.

### 🪜 Os passos

O ponto de partida está em [`exercicio-sala/doaagil-api`](exercicio-sala/doaagil-api/). Ele já tem o CRUD de doações no SQLite, a recepcionista, os arquivos `.json` de corpo e o script `npm run ver-usuarios`. A API roda na porta **3002**.

**Passo 1 (4 min): Ligar o ponto de partida.** Copiem a pasta para **fora** da pasta do material (para não misturar com o original). Dentro dela, um comando de cada vez:

```bash
npm install
npm install bcrypt jsonwebtoken
cp .env.example .env
npm run dev
```

No `.env`, troquem o `JWT_SECRET` por um valor de vocês. No outro terminal: `curl http://localhost:3002/doacoes`.
> Resultado esperado:
> ```
> [{"id":1,"alimento":"Pão francês","quantidade":8,"doadorId":null},{"id":2,"alimento":"Feijão carioca","quantidade":10,"doadorId":null}]
> ```
> O `doadorId` vazio (`null`) **está certo**: ele só é usado no desafio extra.

**Passo 2 (4 min): A ficha de quem usa.** Criem `models/Usuario.js` com `nome`, `email` (único), `senha` e `papel` (padrão `'ong'`), com `tableName: 'usuario'` e `timestamps: false`. No `index.js`, importem o model junto com o `Doacao` (importar o model é o que faz o `sync` criar a tabela). Salvem e rodem `npm run ver-usuarios`.
> Resultado esperado (uma tabela vazia, ainda sem ninguém cadastrado):
> ```
> ┌─────────┐
> │ (index) │
> ├─────────┤
> └─────────┘
> ```

**Passo 3 (6 min): O cadastro com a senha no liquidificador.** Criem `controllers/authController.js` com o `registrar`: `400` se faltar nome, e-mail ou senha; `400` com `Papel inválido: escolha doador ou ong` se o papel não for um desses dois; `409` se o e-mail já existir; a senha com `bcrypt.hash`; e a resposta `201` **sem a senha**. Criem `routes/auth.js` com `POST /registro` e liguem em `/auth` no `index.js`. Cadastrem a padaria e a ONG:

```bash
curl -i -X POST http://localhost:3002/auth/registro -H "Content-Type: application/json" -d "@registro-padaria.json"
curl -i -X POST http://localhost:3002/auth/registro -H "Content-Type: application/json" -d "@registro-ong.json"
```

> Resultado esperado (primeira e última linha de cada `curl -i`), e depois o `npm run ver-usuarios`:
> ```
> HTTP/1.1 201 Created
> {"id":1,"nome":"Padaria Pão da Vila","email":"contato@paodavila.com","papel":"doador"}
> HTTP/1.1 201 Created
> {"id":2,"nome":"Cozinha Solidária Esperança","email":"cozinha@esperanca.org","papel":"ong"}
> ```
> Na tabela do `ver-usuarios`, a coluna `senha` começa com `$2b$10$` nas duas linhas. O resto do hash muda a cada cadastro: **está certo**.

**Passo 4 (6 min): O login entrega o crachá.** No mesmo controller, criem o `login`: `401` com `E-mail ou senha incorretos` se o e-mail não existir **ou** se o `bcrypt.compare` der `false`; se der certo, `jwt.sign` com `{ id, papel }`, o `JWT_SECRET` e o `expiresIn` vindo do `JWT_EXPIRA`. Rota `POST /login`. Testem com o `login-errado.json` e depois com o `login-padaria.json`.
> Resultado esperado:
> ```
> HTTP/1.1 401 Unauthorized
> {"erros":["E-mail ou senha incorretos"]}
> HTTP/1.1 200 OK
> {"token":"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwic...(continua)"}
> ```
> Guardem o token da padaria numa variável (`TOKEN`, ou `$token` no PowerShell). Façam login também com o `login-ong.json` e guardem em `TOKEN_ONG` (ou `$tokenOng`).

**Passo 5 (6 min): O segurança da porta.** Criem `middlewares/autenticar.js` (o segurança: `401` sem header, `401` sem `Bearer`, `401` com token inválido ou vencido, e `req.usuario` com `id` e `papel`). Coloquem o `autenticar` **só** no `POST /doacoes`. Testem o `doacao.json` **sem token** e depois **com o token da ONG**.
> Resultado esperado:
> ```
> HTTP/1.1 401 Unauthorized
> {"erros":["Faça login: envie o token no header Authorization"]}
> HTTP/1.1 201 Created
> {"id":3,"alimento":"Arroz integral","quantidade":20}
> ```
> Opa: **a ONG publicou uma doação**. O segurança só confere se a pessoa tem crachá. Falta conferir o papel.

**Passo 6 (5 min): Só doador publica.** Criem `middlewares/autorizar.js` (a fábrica `autorizar(...papeisPermitidos)`, com `403`) e usem `autorizar('doador')` no `POST /doacoes`, **depois** do `autenticar`. Testem com o token da ONG e com o da padaria.
> Resultado esperado:
> ```
> HTTP/1.1 403 Forbidden
> {"erros":["Você não tem permissão para fazer isso"]}
> HTTP/1.1 201 Created
> {"id":4,"alimento":"Arroz integral","quantidade":20}
> ```
> **Discordância Positiva:** a navegadora pergunta: "e se, em vez de `403`, a API respondesse `401` para a ONG?". A dupla decide com um argumento (anotem num comentário no `autorizar.js`).

**Passo 7 (8 min): 🕵️ Ataquem a própria API.** Agora vocês são o invasor. Para cada ataque, anotem num comentário no **topo do `index.js`**: **o que fizeram**, **o status e a mensagem** que a API respondeu e, com as palavras de vocês, **por que ela respondeu isso**.

1. **Crachá adulterado:** copiem o token da padaria, troquem **uma letra no meio da segunda parte** (entre o primeiro e o segundo ponto) e usem no `POST /doacoes`.
2. **Crachá vencido:** no `.env`, troquem para `JWT_EXPIRA=10s` e reiniciem o servidor (o Nodemon não vigia o `.env`: digitem `rs` + `Enter`). Façam login com a padaria, guardem o token, **esperem 15 segundos** e tentem publicar. Depois voltem para `JWT_EXPIRA=1h` e reiniciem.
3. **Promoção na marra:** tentem se cadastrar como admin com o `registro-admin.json`.
4. **O robô de senhas:** façam **6 logins seguidos** com o `login-errado.json`.

> Resultado esperado:
> ```
> 1. HTTP/1.1 401 Unauthorized   {"erros":["Token inválido"]}
> 2. HTTP/1.1 401 Unauthorized   {"erros":["Token expirado: faça login de novo"]}
> 3. HTTP/1.1 400 Bad Request    {"erros":["Papel inválido: escolha doador ou ong"]}
> 4. 401 nas 6 tentativas        {"erros":["E-mail ou senha incorretos"]}
> ```
> No ataque 1, o terminal do servidor mostra o motivo depois de `🔒 Token recusado:`. Ele muda conforme a letra que vocês trocaram (`invalid signature`, `invalid token` ou um erro de JSON): o que importa é o `401`. No ataque 4, o `401` nas 6 vezes **está certo**: esta API ainda não tem a catraca. Escrevam no comentário o que um robô faria com isso.

**Passo 8 (3 min): A pergunta da dupla.** Num comentário no **topo** do `routes/doacoes.js`, respondam: o `GET /doacoes` continua **público**. Isso é um problema? Escrevam **uma frase pensando na ONG** e **uma pensando na padaria** (dica: a lista mostra o endereço de alguém? e se mostrasse?).

**🚀 Desafio extra (para quem terminar antes):**

1. **O dono da doação:** no `criar`, guardem `doadorId: req.usuario.id`. Protejam o `DELETE /doacoes/:id` com `autenticar` e `autorizar('doador')` e, no `remover`, respondam `403` com `Só quem publicou pode apagar esta doação` quando o `doadorId` da doação for diferente do `req.usuario.id`. Testem com um **segundo doador**: criem `registro-mercado.json` e `login-mercado.json` com os dados do "Mercadinho Boa Vista".
2. **A catraca:** coloquem o `express-rate-limit` no login e refaçam o ataque 4. O que muda na 6ª tentativa?

> Resultado esperado do desafio 1 (a padaria cria a doação `5`; o mercadinho tenta apagar; depois a padaria apaga):
> ```
> HTTP/1.1 201 Created
> {"id":5,"alimento":"Arroz integral","quantidade":20,"doadorId":1}
> HTTP/1.1 403 Forbidden
> {"erros":["Só quem publicou pode apagar esta doação"]}
> HTTP/1.1 204 No Content
> ```

### 🐞 Se algo não bater

| O que aparece | O que provavelmente aconteceu | Como resolver |
|---|---|---|
| `Cannot find package 'bcrypt'` (ou `'jsonwebtoken'`) | Faltou instalar na pasta **do DoaÁgil** | `npm install bcrypt jsonwebtoken` dentro da pasta |
| `no such table: usuario` no `ver-usuarios` | O model não foi importado no `index.js`, ou o servidor não reiniciou | Confira o `import` e salve o `index.js` |
| `500` no login, e no servidor `secretOrPrivateKey must have a value` | Falta o `JWT_SECRET` no `.env` (ou o `.env` não existe) | Crie o `.env` a partir do `.env.example` e reinicie |
| `401` com `Formato inválido: use Authorization: Bearer <token>` | A variável do token está vazia, ou faltou o `Bearer ` | `echo $TOKEN`; confira o header |
| `401` `Token inválido` com o token certo | O servidor reiniciou com **outro** `JWT_SECRET` | Faça login de novo e guarde o token novo |
| `TypeError: Cannot read properties of undefined (reading 'papel')` | O `autorizar` veio **antes** do `autenticar` na rota | Troque a ordem: primeiro `autenticar` |
| A ONG continua publicando | Faltou o `autorizar('doador')` no `POST`, ou o servidor não reiniciou | Confira o `routes/doacoes.js` |
| O token de 10 segundos não vence | O Nodemon não vigia o `.env` | Digite `rs` + `Enter` no terminal do servidor |

### ✅ Antes de entregar

- [ ] O passo 3 mostra a senha como `$2b$10$...` no `ver-usuarios`, e **nenhuma resposta** da API tem a senha?
- [ ] O mesmo `POST /doacoes` responde `401` (sem token), `403` (ONG) e `201` (padaria)?
- [ ] Os 4 ataques estão anotados no topo do `index.js`, com o **porquê** de cada resposta?
- [ ] A pasta entregue está **sem** a `node_modules` e **sem** o `.env`?
- [ ] A dupla trocou de papel a cada passo e decidiu **por argumento** em pelo menos 2 passos?
- [ ] Cada pessoa consegue explicar, **com as próprias palavras**, a diferença entre `401` e `403`?
- [ ] Anotamos **onde travamos e o que tentamos** (vale para a retrospectiva).

---

## 📝 Lista de exercícios para casa

Os 4 exercícios usam o **IngressoÁgil**, a bilheteria de eventos culturais das Aulas 3 e 4. Hoje, **qualquer pessoa** consegue cadastrar, alterar e cancelar eventos da bilheteria. A produtora pediu: "só a gente mexe na programação; o público só olha e compra".

**Ponto de partida:** a pasta do seu **Exercício 4 da Aula 4** (`casa4`). Se você não tem, ou ela não funciona, use a pasta [`exercicios-casa/ingressoagil-api`](exercicios-casa/ingressoagil-api/), que é exatamente esse exercício resolvido, mais o script `npm run ver-usuarios` e os arquivos `slam.json`, `batalha.json` e `samba.json`. Cada exercício **continua o anterior**: copie a pasta do exercício anterior (**sem** a `node_modules`), renomeie e rode `npm install`. A API roda na porta **3001**.

**Um passo de cada vez:** escreva, salve, teste com o `curl`, confira. As dicas estão escondidas: clique em **"💡 Ver dicas"** só depois de tentar.

| Exercício | Tema | Dificuldade |
|---|---|---|
| 1. O cadastro do público | Model `Usuario`, `POST /auth/registro`, bcrypt, `409` e o rest para tirar a senha | 🟢 Fácil |
| 2. A pulseira da bilheteria | `POST /auth/login`, JWT, ler o token e o middleware `autenticar` | 🟡 Médio |
| 3. A portaria: leitura de erros | `autorizar`, a catraca e 8 respostas da API para explicar | 🟢 Fácil |
| 4. A bilheteria na internet | Tudo junto: Postgres, `.env` x painel e o deploy na Render | 🔴 Difícil |

---

### Exercício 1: O cadastro do público 🟢 Fácil

A bilheteria precisa de contas: o **público** (papel `cliente`) e as **produtoras** (papel `produtora`). E a produtora já avisou: "vi no jornal um site que vazou as senhas de todo mundo. Aqui não!".

**O que fazer:**

1. Crie a pasta `casa1` a partir do ponto de partida, rode `npm install` e depois `npm install bcrypt`. **Apague** o arquivo `ingressoagil.sqlite`, se ele existir (para os ids baterem). **Antes de ligar o servidor**, crie estes 3 arquivos na pasta:

`registro-ana.json`:

```json
{ "nome": "Ana Ribeiro", "email": "ana@email.com", "senha": "ana12345" }
```

`registro-produtora.json`:

```json
{ "nome": "Coletivo Quebrada Viva", "email": "contato@quebradaviva.org", "senha": "quebrada2026", "papel": "produtora" }
```

`registro-sem-senha.json`:

```json
{ "nome": "Caio Lima", "email": "caio@email.com" }
```

2. Crie `models/Usuario.js`: `nome`, `email` (com `unique: true`), `senha` e `papel` (padrão `'cliente'`), todos obrigatórios, com `tableName: 'usuario'` e `timestamps: false`.
3. Crie `controllers/authController.js` com a função `registrar`, **ainda sem o bcrypt** (guardando a senha como veio), `routes/auth.js` com `POST /registro`, e ligue em `/auth` no `index.js`. Cadastre a Ana e rode `npm run ver-usuarios`. Olhe a coluna `senha`.
4. Agora, o conserto. Desligue o servidor, **apague o `ingressoagil.sqlite`** e mude o `registrar`:
   - `400` com `Informe nome, e-mail e senha` se faltar um dos três;
   - `400` com `Papel inválido: escolha cliente ou produtora` se o papel não for um desses dois;
   - `409` com `E-mail já cadastrado` se o e-mail já existir;
   - a senha passa pelo `bcrypt.hash` antes do `create`;
   - a resposta `201` **não tem a senha** (use o rest).
5. Ligue o servidor e cadastre, nesta ordem: a Ana, o Coletivo, a Ana **de novo** e o Caio (sem senha). Rode `npm run ver-usuarios`.
6. Escreva um comentário no topo do `authController.js`: se o banco da bilheteria vazar amanhã, **o que o invasor consegue fazer** com a tabela do passo 3, e o que ele consegue com a do passo 5? Pense na Ana, que usa a mesma senha no e-mail.

**Resultado esperado:**

No passo 3, a coluna `senha` do `ver-usuarios` mostra `'ana12345'`: é o problema.

No passo 5 (primeira e última linha de cada `curl -i`):

```
HTTP/1.1 201 Created
{"id":1,"nome":"Ana Ribeiro","email":"ana@email.com","papel":"cliente"}
HTTP/1.1 201 Created
{"id":2,"nome":"Coletivo Quebrada Viva","email":"contato@quebradaviva.org","papel":"produtora"}
HTTP/1.1 409 Conflict
{"erros":["E-mail já cadastrado"]}
HTTP/1.1 400 Bad Request
{"erros":["Informe nome, e-mail e senha"]}
```

No `ver-usuarios` do passo 5, a coluna `senha` das duas linhas começa com `$2b$10$`. O resto muda a cada cadastro: **está certo**.

<details>
<summary>💡 Ver dicas</summary>

- Reveja o bloco 1 deste material: o model, o `findOne` e o `registrar`.
- Valor padrão no destructuring: `const { nome, email, senha, papel = 'cliente' } = req.body;`
- "Este papel está na lista?": `['cliente', 'produtora'].includes(papel)`.
- O bcrypt é assíncrono: `const hash = await bcrypt.hash(senha, 10);` (sem o `await`, você guarda uma Promise, e não o hash).
- Para tirar a senha da resposta: `const { senha: hashDaSenha, ...usuarioSeguro } = usuario.toJSON();` e responda com `usuarioSeguro`.
- Se o `409` não aparece e o servidor mostra `SequelizeUniqueConstraintError`, o `findOne` não está antes do `create`, ou faltou o `return` no `if (jaExiste)`.
- Se o `ver-usuarios` mostra `no such table: usuario`, ligue o servidor uma vez antes (é o `sync` que cria a tabela).

</details>

---

### Exercício 2: A pulseira da bilheteria 🟡 Médio

Na entrada do show, o público troca o ingresso por uma **pulseira**. Na API, o login troca o e-mail e a senha por um **token**. E só quem tem pulseira pode mexer na programação.

**O que fazer:**

1. Copie o `casa1` para `casa2` (sem a `node_modules`), rode `npm install` e depois `npm install jsonwebtoken`. Acrescente no `.env` (e no `.env.example`, sem o valor de verdade) as linhas `JWT_SECRET=...` (com um segredo seu) e `JWT_EXPIRA=1h`. **Antes de ligar o servidor**, crie:

`login-ana.json`:

```json
{ "email": "ana@email.com", "senha": "ana12345" }
```

`login-errado.json`:

```json
{ "email": "ana@email.com", "senha": "chute999" }
```

2. No `authController.js`, crie o `login`: `401` com `E-mail ou senha incorretos` se o e-mail não existir **ou** se a senha não conferir; se der certo, responda `{ token }`, com o `jwt.sign` guardando **só** o `id` e o `papel`. Rota `POST /login`. Teste com o `login-errado.json` e com o `login-ana.json`.
3. Guarde o token da Ana numa variável (`TOKEN`, ou `$token` no PowerShell).
4. Crie `ler-token.js`, que recebe o token pelo terminal e mostra as duas primeiras partes, decodificadas:

<!-- node:skip -->
```js
// Rode com:  node ler-token.js COLE_O_TOKEN_AQUI   (ou: node ler-token.js $TOKEN)
const token = process.argv[2];
const [cabecalho, conteudo] = token.split('.');
```

Complete com dois `console.log` usando `Buffer.from(..., 'base64url').toString()`. Rode e calcule `exp - iat`.
5. Crie `middlewares/autenticar.js` (o segurança da portaria) e coloque nas rotas `POST`, `PUT` e `DELETE` de `/eventos`. Os `GET` continuam públicos.
6. Teste `POST /eventos` com o `slam.json`: primeiro **sem token**, depois **com o token da Ana**. Liste os eventos.
7. Escreva dois comentários no topo do `autenticar.js`:
   - **Clear Thinking:** a produtora quer colocar o **CPF** da pessoa no token "para a portaria conferir o documento". Responda **para ela**, em uma frase, por que não, pensando na LGPD.
   - **Olhe o passo 6 com atenção:** a Ana é do **público**. Ela deveria conseguir criar um evento? O que falta?

**Resultado esperado** (primeira e última linha de cada `curl -i`; a lista é sem `-i`):

```
HTTP/1.1 401 Unauthorized
{"erros":["E-mail ou senha incorretos"]}
HTTP/1.1 200 OK
{"token":"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwicGFwZWwiOiJjbGllbnRlIiwiaWF0Ijo...(continua)"}
HTTP/1.1 401 Unauthorized
{"erros":["Faça login: envie o token no header Authorization"]}
HTTP/1.1 201 Created
{"id":1,"nome":"Slam das Minas","data":"2026-12-05","preco":20}
[{"id":1,"nome":"Slam das Minas","data":"2026-12-05","preco":20}]
```

O `ler-token.js` (os números `iat` e `exp` do seu vão ser outros):

```
{"alg":"HS256","typ":"JWT"}
{"id":1,"papel":"cliente","iat":1797274509,"exp":1797278109}
```

E a conta `exp - iat` dá `3600` (uma hora, em segundos).

<details>
<summary>💡 Ver dicas</summary>

- **Não tente fazer tudo de uma vez.** Primeiro o login (teste), depois o `ler-token.js` (teste), depois o segurança (teste).
- Reveja o bloco 2: o `jwt.sign` recebe o conteúdo, o segredo e as opções `{ expiresIn: ... }`.
- O `bcrypt.compare(senha, usuario.senha)` devolve `true` ou `false`, e precisa de `await`.
- No segurança: `req.headers.authorization`, depois `split(' ')`, depois `jwt.verify` dentro de `try` / `catch`.
- Um middleware numa rota só: `rotasEventos.post('/', autenticar, criar);`
- Login respondeu `500` e o servidor mostra `secretOrPrivateKey must have a value`? O `JWT_SECRET` não está no `.env`, ou o servidor não reiniciou depois que você o criou (o Nodemon não vigia o `.env`: digite `rs`).
- O `ler-token.js` mostrou `TypeError: Cannot read properties of undefined (reading 'split')`? Você rodou sem colar o token depois do nome do arquivo.

</details>

---

### Exercício 3: A portaria: leitura de erros 🟢 Fácil

No Exercício 2, a Ana (público) criou um evento. Hoje você conserta isso e depois faz o papel de **invasor**: vai provocar 8 situações e **explicar cada resposta da API**. Ler a resposta de um erro e entender o que ela diz é o que mais se faz no trabalho com APIs.

**O que fazer:**

1. Copie o `casa2` para `casa3` (sem a `node_modules`), rode `npm install` e `npm install express-rate-limit`. **Apague o `ingressoagil.sqlite`**. **Antes de ligar o servidor**, crie:

`login-produtora.json`:

```json
{ "email": "contato@quebradaviva.org", "senha": "quebrada2026" }
```

`registro-admin.json`:

```json
{ "nome": "Espertinho", "email": "espertinho@email.com", "senha": "123456", "papel": "admin" }
```

2. Crie `middlewares/autorizar.js` (a fábrica, com `403`) e use `autorizar('produtora', 'admin')` nas rotas `POST`, `PUT` e `DELETE` de `/eventos`, **depois** do `autenticar`.
3. Crie `middlewares/limitarLogin.js` (5 tentativas por minuto, com a mensagem `Muitas tentativas de login. Espere 1 minuto e tente de novo.`) e coloque **só** no `POST /auth/login`.
4. Ligue o servidor. Cadastre a Ana e o Coletivo de novo, faça login com os dois e guarde os tokens (`TOKEN_ANA` e `TOKEN_PRODUTORA`; no PowerShell, `$tokenAna` e `$tokenProdutora`).
5. Provoque as 8 situações, **nesta ordem**, sempre com o `POST /eventos` e o `slam.json` (menos a f e a h):
   - **a.** sem token nenhum;
   - **b.** com o header `Authorization` **sem** a palavra `Bearer` (só o token da produtora);
   - **c.** com o token da produtora com **uma letra trocada no meio** da segunda parte;
   - **d.** com o token da Ana;
   - **e.** com o token da produtora;
   - **f.** o cadastro do `registro-admin.json`;
   - **g.** com um token **vencido**: troque para `JWT_EXPIRA=10s` no `.env`, reinicie (`rs`), faça login com a produtora, espere 15 segundos e use o token novo. Depois volte para `1h` e reinicie;
   - **h.** **6 logins seguidos** com o `login-errado.json` (antes, espere 1 minuto ou reinicie o servidor, para a catraca começar do zero).
6. Monte uma tabela num comentário no topo do `index.js`, com uma linha por situação: **situação | status | mensagem | quem barrou (a catraca, o segurança do crachá, o segurança da área ou o controller) | por quê, com as suas palavras**.

**Resultado esperado** (primeira e última linha de cada `curl -i`):

```
a. HTTP/1.1 401 Unauthorized
   {"erros":["Faça login: envie o token no header Authorization"]}
b. HTTP/1.1 401 Unauthorized
   {"erros":["Formato inválido: use Authorization: Bearer <token>"]}
c. HTTP/1.1 401 Unauthorized
   {"erros":["Token inválido"]}
d. HTTP/1.1 403 Forbidden
   {"erros":["Você não tem permissão para fazer isso"]}
e. HTTP/1.1 201 Created
   {"id":1,"nome":"Slam das Minas","data":"2026-12-05","preco":20}
f. HTTP/1.1 400 Bad Request
   {"erros":["Papel inválido: escolha cliente ou produtora"]}
g. HTTP/1.1 401 Unauthorized
   {"erros":["Token expirado: faça login de novo"]}
h. 5 vezes: HTTP/1.1 401 Unauthorized
            {"erros":["E-mail ou senha incorretos"]}
   na 6ª:   HTTP/1.1 429 Too Many Requests
            {"erros":["Muitas tentativas de login. Espere 1 minuto e tente de novo."]}
```

No terminal do servidor, as situações **c** e **g** mostram o motivo depois de `🔒 Token recusado:`. Na **g**, é `jwt expired`. Na **c**, ele depende da letra que você trocou (`invalid signature`, `invalid token` ou um erro de JSON).

<details>
<summary>💡 Ver dicas</summary>

- Reveja o bloco 3: o `autorizar` usa o rest (`...papeisPermitidos`) e **devolve uma função** `(req, res, next)`.
- A ordem importa: `rotasEventos.post('/', autenticar, autorizar('produtora', 'admin'), criar);`
- A catraca: `import { rateLimit } from 'express-rate-limit';` e `rateLimit({ windowMs: 60 * 1000, limit: 5, message: { erros: [...] } })`.
- Na situação b, o header fica assim: `-H "Authorization: $TOKEN_PRODUTORA"`.
- Para trocar a letra da situação c, copie o token num editor, ache o **primeiro** e o **segundo** ponto e mude uma letra entre eles.
- Para saber **quem barrou**: se a resposta é `429`, a pessoa nem chegou ao login; se é `401`, parou no primeiro segurança; se é `403`, passou pelo primeiro e parou no segundo; se é `400`, chegou ao controller.
- O `429` chegou antes da 6ª tentativa? A catraca conta **todos** os logins do último minuto, inclusive os do passo 4.

</details>

---

### Exercício 4: A bilheteria na internet 🔴 Difícil

A produtora quer divulgar a programação no Instagram, com um link que **qualquer pessoa abre no celular**. E quer que as produtoras cadastradas **não sumam** de um dia para o outro. Este exercício junta tudo: você vai preparar a API para o **Postgres**, provar no seu computador e publicar na **Render**.

**O que fazer:**

1. Copie o `casa3` para `casa4` (sem a `node_modules`) e rode `npm install`, `npm install pg` e `npm install -D @electric-sql/pglite @electric-sql/pglite-socket`. No `package.json`, crie o atalho `"db:start": "pglite-server --db=./pgdata --port=5544"` e confira que existe `"engines": { "node": "22.x" }`. No `.gitignore`, acrescente a linha `pgdata/`.
2. Reescreva o `config/db.js` para escolher o banco pelo cofre: **com** `DATABASE_URL`, Postgres (com `pool` de 1 conexão quando `DB_LOCAL=pglite`); **sem** `DATABASE_URL`, o SQLite de sempre. No `index.js`, acrescente o `trust proxy` vindo do `TRUST_PROXY`, como no bloco 4.
3. **A prova no seu computador:** num terminal, `npm run db:start` (deixe aberto). No `.env`, acrescente `DATABASE_URL=postgres://postgres:postgres@127.0.0.1:5544/postgres` e `DB_LOCAL=pglite`. Ligue a API, cadastre a Ana e o Coletivo, faça login com os dois e repita as situações **a**, **d** e **e** do Exercício 3. Depois **reinicie a API** e liste os eventos.
4. Publique o código num repositório **seu** no GitHub, adicionando os arquivos **pelo nome** (nunca `git add .`). Confira com `git status` que `node_modules`, `.env`, `*.sqlite` e `pgdata` **não** aparecem.
5. Siga o [Guia de deploy](#-guia-de-deploy-na-render-passo-a-passo), passos 3 a 7: um Postgres na Render, um Web Service, as variáveis `DATABASE_URL`, `JWT_SECRET` (um segredo **novo**) e `TRUST_PROXY`, e o deploy.
6. **A prova na internet:** abra `https://SEU-SERVICO.onrender.com/eventos` no **celular**. Depois, do terminal, com a URL da Render, cadastre a Ana e o Coletivo, faça login e repita as situações **a**, **d** e **e**. Por fim, no painel da Render, faça um **novo deploy** (*Manual Deploy*) e, quando ele terminar, liste os eventos de novo.
7. No `README.md` do `casa4`, coloque o **link** da API e escreva **três comentários**:
   - **Clear Thinking:** se você tivesse publicado com SQLite, **quem** perderia **o quê** no dia seguinte? (Pense na produtora, no público e no espaço cultural.)
   - **Discordância Positiva:** um colega diz: "para que Postgres? No meu computador o SQLite funciona perfeitamente". Responda com **um argumento** tirado da documentação da Render.
   - **O cofre:** o `JWT_SECRET` da Render é diferente do seu `.env`. Por que isso é bom? O que aconteceria se alguém descobrisse o segredo de produção?

**Resultado esperado:**

No passo 3, com o PGlite (primeira e última linha de cada `curl -i`):

```
HTTP/1.1 401 Unauthorized
{"erros":["Faça login: envie o token no header Authorization"]}
HTTP/1.1 403 Forbidden
{"erros":["Você não tem permissão para fazer isso"]}
HTTP/1.1 201 Created
{"id":1,"nome":"Slam das Minas","data":"2026-12-05","preco":20}
```

E depois do reinício:

```
[{"id":1,"nome":"Slam das Minas","data":"2026-12-05","preco":20}]
```

No passo 6, as mesmas três respostas (`401`, `403` e `201`), agora vindas da URL da Render. E depois do novo deploy, **o Slam das Minas continua na lista**. Se o celular demorar quase um minuto na primeira vez, o serviço estava dormindo: **está certo**.

<details>
<summary>💡 Ver dicas</summary>

- **Não tente publicar antes do passo 3 funcionar.** Se não funciona no seu computador, não vai funcionar na Render.
- Reveja o bloco 4: o `config/db.js` usa `let sequelize;`, um `if (urlDoBanco)` e `export { sequelize };` no fim.
- `ECONNREFUSED 127.0.0.1:5544`? O `npm run db:start` não está rodando.
- `Connection terminated unexpectedly`? Faltou o `pool: { max: 1 }` (o `DB_LOCAL=pglite` no `.env`), ou outro programa está usando a única conexão do PGlite.
- Para voltar ao SQLite no seu computador, comente a `DATABASE_URL` e o `DB_LOCAL` no `.env`.
- Na Render, o deploy falhou? Leia o **log** de cima para baixo, como você lê um erro no terminal. `Cannot find module`: faltou o arquivo no GitHub (ou o `.js` no import). `secretOrPrivateKey must have a value` no login: faltou o `JWT_SECRET` no painel.
- A `DATABASE_URL` da Render é a **Internal Database URL**, e o Postgres precisa estar na **mesma região** do Web Service.
- Postou o link no LinkedIn? Ótimo. Nunca poste um token nem o `JWT_SECRET`.

</details>

---

### ✅ Antes de entregar a lista

- [ ] Em nenhuma resposta da API aparece a senha (nem o hash)?
- [ ] O `.env` **não** está no GitHub, e o `.env.example` está, **sem** o segredo de verdade?
- [ ] Consigo explicar, com as minhas palavras, a diferença entre `401`, `403` e `429`?
- [ ] O link da Render abre no celular e os dados continuam lá depois de um novo deploy?
- [ ] Anotei **onde travei e o que tentei** em cada exercício (vale para a próxima aula).

**🌱 Desafio bônus:** escolha um negócio que você conhece (a barbearia do bairro, a quadra de futebol, o brechó) e responda: **quais papéis** existem nele, e **qual porta** cada papel abre? Monte o mapa da API com a coluna "quem acessa". Se quiser, implemente a rota mais importante, com `autenticar` e `autorizar`.

---

## 🐞 Erros comuns e o que eles significam

| O que aparece | O que provavelmente aconteceu | Como resolver |
|---|---|---|
| `401` `Faça login: envie o token no header Authorization` | O pedido foi **sem** o header `Authorization` | Acrescente `-H "Authorization: Bearer $TOKEN"` |
| `401` `Formato inválido: use Authorization: Bearer <token>` | Faltou a palavra `Bearer `, ou a variável do token está **vazia** | `echo $TOKEN`; no PowerShell, `echo $token` |
| `401` `Token inválido` | Token alterado, cortado na cópia, ou assinado com **outro** `JWT_SECRET` (o servidor reiniciou com outro segredo, ou é o token do seu computador na Render) | Faça login de novo **naquele** servidor e guarde o token novo |
| `401` `Token expirado: faça login de novo` | O crachá venceu (`JWT_EXPIRA`) | Faça login de novo |
| `401` `E-mail ou senha incorretos` | A senha não confere, ou o usuário não existe **neste banco** (no Postgres, por exemplo, a conta do SQLite não existe) | Confira o arquivo de login; cadastre-se no banco certo |
| `403` `Você não tem permissão para fazer isso` | O crachá é válido, mas o papel não abre essa porta | Está certo! Use o token de quem tem o papel |
| `429` `Muitas tentativas de login...` | Mais de 5 logins no último minuto, vindos do mesmo IP | Espere 1 minuto (ou reinicie o servidor local) |
| `409` `E-mail já cadastrado` | O usuário já existe no banco | Está certo! Faça login com ele |
| `500`, e no servidor `secretOrPrivateKey must have a value` | Falta o `JWT_SECRET` no `.env` (ou no painel da Render) | Crie a variável e reinicie (`rs`) |
| `TypeError: Cannot read properties of undefined (reading 'papel')` | O `autorizar` veio **antes** do `autenticar` na rota | Primeiro `autenticar`, depois `autorizar` |
| `Cannot find package 'bcrypt'` (ou `'jsonwebtoken'`, `'express-rate-limit'`, `'pg'`) | O pacote não foi instalado **nesta** pasta | `npm install` do pacote, dentro da pasta do projeto |
| `npm install bcrypt` falha no Windows | O bcrypt tem uma parte nativa (C++) | Use o `bcryptjs` (`import bcrypt from 'bcryptjs';`), com os mesmos comandos |
| `curl: (7) Failed to connect to localhost port 10000` | O servidor ignorou a `PORT` (porta escrita no código) | Use `process.env.PORT \|\| 3000` |
| `ECONNREFUSED 127.0.0.1:5544` | O PGlite (`npm run db:start`) não está rodando | Ligue o PGlite num terminal e deixe aberto |
| `Connection terminated unexpectedly` | O PGlite aceita **uma** conexão só | Confira o `DB_LOCAL=pglite`; desligue a API antes de rodar um script |
| `The server does not support SSL connections` | `DB_SSL=true` com um banco sem SSL (o PGlite) | Tire o `DB_SSL` do `.env` |
| `ValidationError: The 'X-Forwarded-For' header is set but the Express 'trust proxy' setting is false` (no log da Render) | Faltou o `TRUST_PROXY` no painel | Cadastre `TRUST_PROXY=1` e faça um novo deploy |
| Os usuários **sumiram** na Render | A API está usando SQLite lá (faltou a `DATABASE_URL` no painel) | Cadastre a `DATABASE_URL` (Internal) do Postgres |
| A primeira resposta da Render demora quase um minuto | O serviço gratuito dormiu (15 minutos sem pedidos) | Normal. Os dados estão no Postgres |