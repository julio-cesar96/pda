# ✅ Gabarito comentado

**Módulo 2 · Aula 6: Protegendo rotas + Autorização e deploy**

Este arquivo tem as respostas do **exercício da aula** (o DoaÁgil) e da **lista de exercícios para casa** (o IngressoÁgil).

> **Como usar o gabarito:** ele não serve para copiar. Serve para **comparar**. Primeiro tente resolver. Depois compare o seu código com o daqui. Se o resultado no `curl` for igual ao esperado (status e corpo), **o seu código também está certo**, mesmo que escrito de outro jeito.
>
> Se deu diferente, não apague tudo. Compare **arquivo por arquivo**, começando pelo que a mensagem de erro aponta. Esse é o momento em que você mais aprende.

As linhas `Date`, `ETag` e `Content-Length` das respostas foram omitidas: elas mudam a cada teste. Os **tokens** e os **hashes** também mudam a cada teste: aqui eles aparecem cortados (`...`). Nenhum token deste arquivo é válido.

---

## 📑 Sumário

1. [Exercício da aula: o DoaÁgil](#-exercício-da-aula-o-doaágil)
2. [Exercício 1: O cadastro do público 🟢](#exercício-1-o-cadastro-do-público-)
3. [Exercício 2: A pulseira da bilheteria 🟡](#exercício-2-a-pulseira-da-bilheteria-)
4. [Exercício 3: A portaria: leitura de erros 🟢](#exercício-3-a-portaria-leitura-de-erros-)
5. [Exercício 4: A bilheteria na internet 🔴](#exercício-4-a-bilheteria-na-internet-)
6. [Dúvidas que costumam aparecer](#-dúvidas-que-costumam-aparecer)

---

## 👥 Exercício da aula: o DoaÁgil

### Os arquivos novos e alterados

**`models/Usuario.js`** (passo 2):

<!-- node:skip -->
```js
import { DataTypes } from 'sequelize';
import { sequelize } from '../config/db.js';

// Quem usa o DoaÁgil: doadores (mercados e padarias) e ONGs.
// A coluna "senha" guarda o HASH, nunca a senha.
export const Usuario = sequelize.define(
  'Usuario',
  {
    nome: { type: DataTypes.STRING, allowNull: false },
    email: { type: DataTypes.STRING, allowNull: false, unique: true },
    senha: { type: DataTypes.STRING, allowNull: false },
    papel: { type: DataTypes.STRING, allowNull: false, defaultValue: 'ong' },
  },
  { tableName: 'usuario', timestamps: false },
);
```

**`index.js`** (passos 2 e 3, com os comentários do passo 7; qualquer resposta com a mesma ideia vale):

<!-- node:skip -->
```js
// ATAQUES (passo 7)
// 1. Troquei uma letra no meio do token da padaria -> 401 {"erros":["Token inválido"]}.
//    O carimbo (assinatura) foi feito para o conteúdo original. Mudou uma letra, o carimbo
//    não confere, e eu não tenho o JWT_SECRET para carimbar de novo.
// 2. Token com JWT_EXPIRA=10s, usado depois de 15 segundos -> 401 {"erros":["Token expirado: faça login de novo"]}.
//    O jwt.verify confere o "exp" do crachá. Venceu, não entra, mesmo com o carimbo certo.
// 3. Cadastro com "papel": "admin" -> 400 {"erros":["Papel inválido: escolha doador ou ong"]}.
//    O registro público só aceita doador e ong. Admin é criado por fora, por quem cuida do servidor.
// 4. 6 logins com a senha errada -> 401 nas 6 vezes.
//    A API não tem catraca: um robô poderia tentar milhares de senhas por minuto até acertar
//    a da padaria e publicar doações falsas no nome dela.
import 'dotenv/config';
import express from 'express';
import { sequelize } from './config/db.js';
import { Doacao } from './models/Doacao.js';
import { Usuario } from './models/Usuario.js';
import { registrarPedido } from './middlewares/registrarPedido.js';
import { rotasAuth } from './routes/auth.js';
import { rotasDoacoes } from './routes/doacoes.js';

const app = express();
const porta = process.env.PORT || 3000;

app.use(express.json());
app.use(registrarPedido);

app.use('/auth', rotasAuth);
app.use('/doacoes', rotasDoacoes);

await sequelize.sync();

// Dados de exemplo: se a tabela estiver vazia, cria duas doações
if ((await Doacao.count()) === 0) {
  await Doacao.bulkCreate([
    { alimento: 'Pão francês', quantidade: 8 },
    { alimento: 'Feijão carioca', quantidade: 10 },
  ]);
}

app.listen(porta, (erro) => {
  if (erro) {
    console.log('Não consegui ligar o DoaÁgil:', erro.message);
  } else {
    console.log('DoaÁgil no ar em http://localhost:' + porta);
  }
});
```

**`controllers/authController.js`** (passos 3 e 4):

<!-- node:skip -->
```js
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { Usuario } from '../models/Usuario.js';

// O registro público só cria doadores e ONGs. Admin, nunca.
const PAPEIS_DO_REGISTRO = ['doador', 'ong'];

// POST /auth/registro
export async function registrar(req, res) {
  const { nome, email, senha, papel = 'ong' } = req.body;

  if (!nome || !email || !senha) {
    return res.status(400).json({ erros: ['Informe nome, e-mail e senha'] });
  }
  if (!PAPEIS_DO_REGISTRO.includes(papel)) {
    return res.status(400).json({ erros: ['Papel inválido: escolha doador ou ong'] });
  }

  const jaExiste = await Usuario.findOne({ where: { email } });
  if (jaExiste) {
    return res.status(409).json({ erros: ['E-mail já cadastrado'] });
  }

  const hash = await bcrypt.hash(senha, 10); // o liquidificador
  const usuario = await Usuario.create({ nome, email, senha: hash, papel });

  const { senha: hashDaSenha, ...usuarioSeguro } = usuario.toJSON(); // a senha não volta
  res.status(201).json(usuarioSeguro);
}

// POST /auth/login
export async function login(req, res) {
  const { email, senha } = req.body;

  const usuario = await Usuario.findOne({ where: { email } });
  if (!usuario) {
    return res.status(401).json({ erros: ['E-mail ou senha incorretos'] });
  }

  const senhaConfere = await bcrypt.compare(senha, usuario.senha);
  if (!senhaConfere) {
    return res.status(401).json({ erros: ['E-mail ou senha incorretos'] });
  }

  // O crachá: só o id e o papel
  const token = jwt.sign(
    { id: usuario.id, papel: usuario.papel },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRA || '1h' },
  );
  res.json({ token });
}
```

**`routes/auth.js`** (passos 3 e 4):

<!-- node:skip -->
```js
import express from 'express';
import { registrar, login } from '../controllers/authController.js';

export const rotasAuth = express.Router();

rotasAuth.post('/registro', registrar);
rotasAuth.post('/login', login);
```

**`middlewares/autenticar.js`** (passo 5):

<!-- node:skip -->
```js
import jwt from 'jsonwebtoken';

// O segurança da porta: confere o crachá antes de deixar passar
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
    const conteudo = jwt.verify(token, process.env.JWT_SECRET);
    req.usuario = { id: conteudo.id, papel: conteudo.papel };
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

**`middlewares/autorizar.js`** (passo 6, com o comentário da Discordância Positiva):

<!-- node:skip -->
```js
// Discordância Positiva: 401 quer dizer "não sei quem você é". Mas a API SABE quem é a ONG:
// o crachá dela é válido. O problema é o papel, então o certo é 403. Com 401, o app mandaria
// a ONG fazer login de novo, e ela ficaria num ciclo sem fim, sem entender o que aconteceu.
// A fábrica de seguranças: autorizar('doador') só deixa passar quem tem esse papel
export function autorizar(...papeisPermitidos) {
  return (req, res, next) => {
    if (!papeisPermitidos.includes(req.usuario.papel)) {
      return res.status(403).json({ erros: ['Você não tem permissão para fazer isso'] });
    }
    next();
  };
}
```

**`routes/doacoes.js`** (passos 5, 6 e 8, sem o desafio extra):

<!-- node:skip -->
```js
// Pergunta da dupla (passo 8):
// Para a ONG: a lista pública ajuda, porque ela vê o que tem disponível sem precisar de conta.
// Para a padaria: hoje a lista só mostra alimento e quantidade, então não expõe ninguém. Se um dia
// mostrar o endereço ou o telefone da padaria, aí o GET precisa de login (e de papel "ong").
import express from 'express';
import { listar, criar, remover } from '../controllers/doacoesController.js';
import { autenticar } from '../middlewares/autenticar.js';
import { autorizar } from '../middlewares/autorizar.js';

// A seção "Doações" do cardápio
export const rotasDoacoes = express.Router();

rotasDoacoes.get('/', listar);
rotasDoacoes.post('/', autenticar, autorizar('doador'), criar);
rotasDoacoes.delete('/:id', remover);
```

### Resultado no terminal

```
# Passo 1: GET /doacoes
[{"id":1,"alimento":"Pão francês","quantidade":8,"doadorId":null},{"id":2,"alimento":"Feijão carioca","quantidade":10,"doadorId":null}]

# Passo 2: npm run ver-usuarios
┌─────────┐
│ (index) │
├─────────┤
└─────────┘

# Passo 3: POST /auth/registro (padaria e ONG)
HTTP/1.1 201 Created
{"id":1,"nome":"Padaria Pão da Vila","email":"contato@paodavila.com","papel":"doador"}
HTTP/1.1 201 Created
{"id":2,"nome":"Cozinha Solidária Esperança","email":"cozinha@esperanca.org","papel":"ong"}

# Passo 3: npm run ver-usuarios (os hashes do seu são outros)
┌─────────┬────┬───────────────────────────────┬─────────────────────────┬────────────────────────────────────────────────────────────────┬──────────┐
│ (index) │ id │ nome                          │ email                   │ senha                                                          │ papel    │
├─────────┼────┼───────────────────────────────┼─────────────────────────┼────────────────────────────────────────────────────────────────┼──────────┤
│ 0       │ 1  │ 'Padaria Pão da Vila'         │ 'contato@paodavila.com' │ '$2b$10$UQGNPAWBI8ukaVE0Zjxy3en8gfkPVDtg7YLVeDgDPwb1gemUFPit2' │ 'doador' │
│ 1       │ 2  │ 'Cozinha Solidária Esperança' │ 'cozinha@esperanca.org' │ '$2b$10$gzQ5JAqsY2eK0gZf4R8BFOTeo1q6I7pMdzmEnUUhF2GEJbIGWNERG' │ 'ong'    │
└─────────┴────┴───────────────────────────────┴─────────────────────────┴────────────────────────────────────────────────────────────────┴──────────┘

# Passo 4: POST /auth/login (senha errada e padaria)
HTTP/1.1 401 Unauthorized
{"erros":["E-mail ou senha incorretos"]}
HTTP/1.1 200 OK
{"token":"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwic..."}

# Passo 5: POST /doacoes (sem token e com o token da ONG)
HTTP/1.1 401 Unauthorized
{"erros":["Faça login: envie o token no header Authorization"]}
HTTP/1.1 201 Created
{"id":3,"alimento":"Arroz integral","quantidade":20}

# Passo 6: POST /doacoes (ONG e padaria)
HTTP/1.1 403 Forbidden
{"erros":["Você não tem permissão para fazer isso"]}
HTTP/1.1 201 Created
{"id":4,"alimento":"Arroz integral","quantidade":20}

# Passo 7: os ataques
HTTP/1.1 401 Unauthorized
{"erros":["Token inválido"]}
HTTP/1.1 401 Unauthorized
{"erros":["Token expirado: faça login de novo"]}
HTTP/1.1 400 Bad Request
{"erros":["Papel inválido: escolha doador ou ong"]}
401 401 401 401 401 401
```

### Por que funciona, passo a passo

- **Passo 2:** o `sync()` só cria as tabelas dos models que foram **importados** em algum lugar. Por isso o `import { Usuario }` no `index.js`: sem ele, o `ver-usuarios` mostra `no such table: usuario`. (No passo 3, o `routes/auth.js` também importa o model, pelo controller.)
- **Passo 3:** o `bcrypt.hash` mistura um tempero aleatório (o *salt*) e bate a senha 2¹⁰ vezes (o custo `10`). O banco guarda só o resultado. O rest `{ senha: hashDaSenha, ...usuarioSeguro }` separa a senha do resto, e só o resto vai na resposta.
- **Passo 4:** a mesma mensagem para "e-mail não existe" e "senha errada" não entrega a um invasor **quais e-mails têm conta**. O `jwt.sign` guarda só o `id` e o `papel`: é o mínimo que a API precisa para decidir, e o conteúdo do token é legível por qualquer um.
- **Passo 5:** o `autenticar` entra **só** no `POST`. O `GET` continua público. Se o `jwt.verify` aceitar o token, ele anota `req.usuario` e chama o `next()`; se não, responde `401` e o pedido **para ali**.
- **Passo 6:** o `autorizar('doador')` é uma **fábrica**: ele roda **uma vez**, quando o arquivo de rotas é lido, e devolve o middleware de verdade. Esse middleware roda a cada pedido e confere o `req.usuario.papel`, que o `autenticar` anotou. Por isso a ordem: primeiro quem descobre **quem é**, depois quem decide **o que pode**.
- **Passo 7:** cada ataque bateu num segurança diferente. O token adulterado e o vencido pararam no `autenticar`. O admin parou no controller (a lista `PAPEIS_DO_REGISTRO`). O robô de senhas **não parou em ninguém**: é o furo que a catraca fecha.

**Outra forma que também está certa:** colocar o papel padrão `'ong'` só no controller (`papel = 'ong'` no destructuring) e não no model. Funciona igual, mas o `defaultValue` no model também protege quem criar usuários por outro caminho (um script, por exemplo).

### 🚀 Desafio extra: o dono da doação

**`controllers/doacoesController.js`** (só o `criar` e o `remover` mudam):

<!-- node:skip -->
```js
import { Doacao } from '../models/Doacao.js';

// GET /doacoes
export async function listar(req, res) {
  const doacoes = await Doacao.findAll();
  res.json(doacoes);
}

// POST /doacoes
export async function criar(req, res) {
  const { alimento, quantidade } = req.body;

  if (alimento === undefined || quantidade === undefined) {
    return res.status(400).json({ erros: ['Informe o alimento e a quantidade'] });
  }

  // Desafio: guarda QUEM publicou (o id que veio no crachá)
  const nova = await Doacao.create({ alimento, quantidade, doadorId: req.usuario.id });
  res.status(201).json(nova);
}

// DELETE /doacoes/:id (a doação já foi retirada)
export async function remover(req, res) {
  const doacao = await Doacao.findByPk(req.params.id);

  if (!doacao) {
    return res.status(404).json({ erros: ['Doação não encontrada'] });
  }

  // Desafio: só quem publicou pode apagar (a regra do "dono do recurso")
  if (doacao.doadorId !== req.usuario.id) {
    return res.status(403).json({ erros: ['Só quem publicou pode apagar esta doação'] });
  }

  await doacao.destroy();
  res.status(204).send();
}
```

**`routes/doacoes.js`** (a linha do `DELETE`):

<!-- node:skip -->
```js
rotasDoacoes.delete('/:id', autenticar, autorizar('doador'), remover);
```

**`registro-mercado.json`** e **`login-mercado.json`**:

```json
{ "nome": "Mercadinho Boa Vista", "email": "contato@boavista.com", "senha": "boavista1", "papel": "doador" }
```

```json
{ "email": "contato@boavista.com", "senha": "boavista1" }
```

**Resultado no terminal** (a padaria cria; o mercadinho tenta apagar; a padaria apaga; a padaria tenta apagar a doação `1`, que veio dos dados de exemplo, sem dono):

```
HTTP/1.1 201 Created
{"id":5,"alimento":"Arroz integral","quantidade":20,"doadorId":1}
HTTP/1.1 403 Forbidden
{"erros":["Só quem publicou pode apagar esta doação"]}
HTTP/1.1 204 No Content
HTTP/1.1 403 Forbidden
{"erros":["Só quem publicou pode apagar esta doação"]}
```

**Por que funciona:** o `doadorId` vem do **crachá** (`req.usuario.id`), e não do corpo do pedido. Se viesse do corpo, o mercadinho mandaria `"doadorId": 1` e publicaria no nome da padaria. A doação `1` não tem dono (`null`), e `null !== 1`: ninguém apaga. Numa API de verdade, quem apagaria essa doação seria um admin.

**Desafio 2 (a catraca):** com o `limitarLogin` no `POST /auth/login`, o ataque 4 responde `401` cinco vezes e `429` na sexta, com `{"erros":["Muitas tentativas de login. Espere 1 minuto e tente de novo."]}`. O código é o mesmo do bloco 3 do README.

---

## Exercício 1: O cadastro do público 🟢

**`models/Usuario.js`:**

<!-- node:skip -->
```js
import { DataTypes } from 'sequelize';
import { sequelize } from '../config/db.js';

// A ficha-modelo da tabela "usuario". A coluna "senha" guarda o HASH, nunca a senha.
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

**`controllers/authController.js`** (a versão do passo 4), com o comentário do passo 6 (exemplo de resposta; qualquer resposta com a mesma ideia vale):

<!-- node:skip -->
```js
// Com a tabela do passo 3, o invasor tem o e-mail e a senha da Ana. Como ela usa a mesma
// senha no e-mail, ele entra no e-mail dela, pede "esqueci a senha" em outros sites e toma
// as outras contas também. Com a tabela do passo 5, ele tem só o hash: não dá para desfazer,
// e testar senha por senha no bcrypt é lento de propósito.
import bcrypt from 'bcrypt';
import { Usuario } from '../models/Usuario.js';

// O registro público cria só o público (cliente) e as produtoras. Admin, nunca.
const PAPEIS_DO_REGISTRO = ['cliente', 'produtora'];

// POST /auth/registro
export async function registrar(req, res) {
  const { nome, email, senha, papel = 'cliente' } = req.body;

  if (!nome || !email || !senha) {
    return res.status(400).json({ erros: ['Informe nome, e-mail e senha'] });
  }
  if (!PAPEIS_DO_REGISTRO.includes(papel)) {
    return res.status(400).json({ erros: ['Papel inválido: escolha cliente ou produtora'] });
  }

  const jaExiste = await Usuario.findOne({ where: { email } });
  if (jaExiste) {
    return res.status(409).json({ erros: ['E-mail já cadastrado'] });
  }

  // A senha vai para o liquidificador antes de ir para o banco
  const hash = await bcrypt.hash(senha, 10);
  const usuario = await Usuario.create({ nome, email, senha: hash, papel });

  // O rest separa a senha do resto: só o resto volta na resposta
  const { senha: hashDaSenha, ...usuarioSeguro } = usuario.toJSON();
  res.status(201).json(usuarioSeguro);
}
```

A versão do **passo 3** (o problema) era a mesma função, sem as validações, sem o bcrypt e sem o rest: `const usuario = await Usuario.create({ nome, email, senha, papel });` e `res.status(201).json(usuario);`.

**`routes/auth.js`:**

<!-- node:skip -->
```js
import express from 'express';
import { registrar } from '../controllers/authController.js';

// A seção "Auth" do cardápio da bilheteria
export const rotasAuth = express.Router();

rotasAuth.post('/registro', registrar);
```

**`index.js`** (só as duas linhas novas):

<!-- node:skip -->
```js
import { rotasAuth } from './routes/auth.js';
// ...
app.use('/auth', rotasAuth);
```

**Resultado no terminal:**

```
# Passo 3: npm run ver-usuarios (a senha à mostra)
... │ 'Ana Ribeiro' │ 'ana@email.com' │ 'ana12345' │ 'cliente' │

# Passo 5
HTTP/1.1 201 Created
{"id":1,"nome":"Ana Ribeiro","email":"ana@email.com","papel":"cliente"}
HTTP/1.1 201 Created
{"id":2,"nome":"Coletivo Quebrada Viva","email":"contato@quebradaviva.org","papel":"produtora"}
HTTP/1.1 409 Conflict
{"erros":["E-mail já cadastrado"]}
HTTP/1.1 400 Bad Request
{"erros":["Informe nome, e-mail e senha"]}
```

```
┌─────────┬────┬──────────────────────────┬────────────────────────────┬────────────────────────────────────────────────────────────────┬─────────────┐
│ (index) │ id │ nome                     │ email                      │ senha                                                          │ papel       │
├─────────┼────┼──────────────────────────┼────────────────────────────┼────────────────────────────────────────────────────────────────┼─────────────┤
│ 0       │ 1  │ 'Ana Ribeiro'            │ 'ana@email.com'            │ '$2b$10$dazKMDncVDOP.JfX0b1Ziunv1DqLD/c4t/AjGlOA8hszAKBOnNb4i' │ 'cliente'   │
│ 1       │ 2  │ 'Coletivo Quebrada Viva' │ 'contato@quebradaviva.org' │ '$2b$10$v7SWSV.Z5Za963VxvHN.ke4khM4fUNX1bkQhaKVLRhYHQkvuj342u' │ 'produtora' │
└─────────┴────┴──────────────────────────┴────────────────────────────┴────────────────────────────────────────────────────────────────┴─────────────┘
```

**Por que funciona, passo a passo:**

- **Passo 2:** o `unique: true` faz o **banco** recusar e-mails repetidos. Mesmo que o controller esqueça de conferir, o dado não fica duplicado.
- **Passo 4:** as validações vêm **antes** do banco, na ordem do mais barato para o mais caro: primeiro conferir o corpo (rápido), depois o `findOne` (vai ao banco), e só então o `bcrypt.hash` (lento de propósito). O `409` vem do `findOne`: assim a API responde com uma mensagem clara, em vez do `500` do `SequelizeUniqueConstraintError`.
- **Passo 5:** a Ana não mandou `papel`, então o destructuring usou o padrão `'cliente'`. O Caio não mandou senha e parou no primeiro `if`.

**Outra forma que também está certa:** `delete` na ficha antes de responder: `const ficha = usuario.toJSON(); delete ficha.senha; res.status(201).json(ficha);`. O rest é o que a rubrica pede ("o rest para tirar o `cpf` e a `senha` antes de responder"), e não altera a ficha original.

---

## Exercício 2: A pulseira da bilheteria 🟡

**`.env.example`:**

```
# Copie para .env e preencha
PORT=3001
DB_ARQUIVO=ingressoagil.sqlite
# O segredo que carimba as pulseiras (tokens). Troque por um valor longo e aleatório.
JWT_SECRET=troque-por-um-segredo-longo-e-aleatorio
JWT_EXPIRA=1h
```

**`controllers/authController.js`** (o import novo e a função `login`, no fim do arquivo):

<!-- node:skip -->
```js
import jwt from 'jsonwebtoken';
// ... (o registrar do Exercício 1 continua igual)

// POST /auth/login
export async function login(req, res) {
  const { email, senha } = req.body;

  if (!email || !senha) {
    return res.status(400).json({ erros: ['Informe e-mail e senha'] });
  }

  const usuario = await Usuario.findOne({ where: { email } });
  if (!usuario) {
    return res.status(401).json({ erros: ['E-mail ou senha incorretos'] });
  }

  const senhaConfere = await bcrypt.compare(senha, usuario.senha);
  if (!senhaConfere) {
    return res.status(401).json({ erros: ['E-mail ou senha incorretos'] });
  }

  // A pulseira: só o id e o papel. Nada de senha, e-mail ou CPF.
  const token = jwt.sign(
    { id: usuario.id, papel: usuario.papel },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRA || '1h' },
  );

  res.json({ token });
}
```

**`routes/auth.js`:**

<!-- node:skip -->
```js
import express from 'express';
import { registrar, login } from '../controllers/authController.js';

// A seção "Auth" do cardápio da bilheteria
export const rotasAuth = express.Router();

rotasAuth.post('/registro', registrar);
rotasAuth.post('/login', login);
```

**`middlewares/autenticar.js`**, com os comentários do passo 7:

<!-- node:skip -->
```js
// Clear Thinking: o token é lido por qualquer pessoa que o pegar (basta decodificar), e ele fica
// guardado no celular e passa por vários lugares. CPF é dado pessoal protegido pela LGPD: ele fica
// no banco, e a portaria confere o documento na hora, sem ele viajar no token.
//
// Passo 6: não! A Ana é do público e criou um evento. O segurança só confere SE a pessoa tem
// pulseira, não QUAL pulseira. Falta conferir o papel: só a produtora mexe na programação.
import jwt from 'jsonwebtoken';

// O segurança da portaria: confere a pulseira (o token) de quem quer entrar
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
    const conteudo = jwt.verify(token, process.env.JWT_SECRET);
    req.usuario = { id: conteudo.id, papel: conteudo.papel };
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

**`routes/eventos.js`:**

<!-- node:skip -->
```js
import express from 'express';
import { listar, buscarPorId, criar, atualizar, remover } from '../controllers/eventosController.js';
import { autenticar } from '../middlewares/autenticar.js';

// A seção "Eventos" do cardápio da bilheteria
export const rotasEventos = express.Router();

rotasEventos.get('/', listar);
rotasEventos.get('/:id', buscarPorId);
// Mexer na programação exige pulseira (login)
rotasEventos.post('/', autenticar, criar);
rotasEventos.put('/:id', autenticar, atualizar);
rotasEventos.delete('/:id', autenticar, remover);
```

**`ler-token.js`:**

```js
// Rode com:  node ler-token.js COLE_O_TOKEN_AQUI   (ou: node ler-token.js $TOKEN)
const token = process.argv[2] || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwicGFwZWwiOiJjbGllbnRlIiwiaWF0IjoxNzk3Mjc0NTA5LCJleHAiOjE3OTcyNzgxMDl9.ASSINATURA-DE-EXEMPLO';
const [cabecalho, conteudo] = token.split('.');

console.log(Buffer.from(cabecalho, 'base64url').toString());
console.log(Buffer.from(conteudo, 'base64url').toString());
```

(O `|| '...'` usa um token de exemplo, com assinatura falsa, quando você roda sem colar nada. No enunciado, ele não era pedido.)

**Resultado no terminal:**

```
# Passo 2: login errado e login da Ana
HTTP/1.1 401 Unauthorized
{"erros":["E-mail ou senha incorretos"]}
HTTP/1.1 200 OK
{"token":"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwicGFwZWwiOiJjbGllbnRlIiwiaWF0Ijo..."}

# Passo 4: node ler-token.js $TOKEN
{"alg":"HS256","typ":"JWT"}
{"id":1,"papel":"cliente","iat":1797274509,"exp":1797278109}

# Passo 6: POST /eventos sem token, com o token da Ana, e a lista
HTTP/1.1 401 Unauthorized
{"erros":["Faça login: envie o token no header Authorization"]}
HTTP/1.1 201 Created
{"id":1,"nome":"Slam das Minas","data":"2026-12-05","preco":20}
[{"id":1,"nome":"Slam das Minas","data":"2026-12-05","preco":20}]
```

E `1797278109 - 1797274509 = 3600`: o `expiresIn: '1h'` virou 3600 segundos.

**Por que funciona, passo a passo:**

- **Passo 2:** o `login` não guarda nada no banco: ele só **confere** a senha e **assina** um crachá. Quem guarda o crachá é o app (aqui, a sua variável do terminal).
- **Passo 4:** as duas primeiras partes do token são JSON em *base64url*, um jeito de escrever texto só com letras, números, `-` e `_`. Decodificar não precisa de segredo. O segredo só entra na **terceira** parte, a assinatura.
- **Passo 5:** o `jwt.verify` faz duas conferências: o carimbo (a assinatura bate com o conteúdo e o `JWT_SECRET`?) e a validade (o `exp` já passou?). Qualquer problema vira um erro, que o `catch` transforma em `401`.
- **Passo 6:** os `GET` não têm o `autenticar`, então a vitrine de eventos continua aberta para o público.

**Outra forma que também está certa:** guardar mais um dado **não sensível** no token, como o `nome`, para o app mostrar "Olá, Ana" sem ir ao banco. O cuidado é o mesmo: nada que não possa aparecer num print.

---

## Exercício 3: A portaria: leitura de erros 🟢

**`middlewares/autorizar.js`:**

<!-- node:skip -->
```js
// A fábrica de seguranças: autorizar('produtora', 'admin') devolve um segurança
// que só deixa passar quem tem um desses papéis. Vem DEPOIS do autenticar.
export function autorizar(...papeisPermitidos) {
  return (req, res, next) => {
    if (!papeisPermitidos.includes(req.usuario.papel)) {
      return res.status(403).json({ erros: ['Você não tem permissão para fazer isso'] });
    }
    next();
  };
}
```

**`middlewares/limitarLogin.js`:**

<!-- node:skip -->
```js
import { rateLimit } from 'express-rate-limit';

// A catraca da bilheteria: 5 tentativas de login por minuto
export const limitarLogin = rateLimit({
  windowMs: 60 * 1000,
  limit: 5,
  message: { erros: ['Muitas tentativas de login. Espere 1 minuto e tente de novo.'] },
  standardHeaders: 'draft-8',
  legacyHeaders: false,
});
```

**`routes/eventos.js`:**

<!-- node:skip -->
```js
import express from 'express';
import { listar, buscarPorId, criar, atualizar, remover } from '../controllers/eventosController.js';
import { autenticar } from '../middlewares/autenticar.js';
import { autorizar } from '../middlewares/autorizar.js';

// A seção "Eventos" do cardápio da bilheteria
export const rotasEventos = express.Router();

rotasEventos.get('/', listar);
rotasEventos.get('/:id', buscarPorId);
// Mexer na programação: pulseira (401) E papel de produtora ou admin (403)
rotasEventos.post('/', autenticar, autorizar('produtora', 'admin'), criar);
rotasEventos.put('/:id', autenticar, autorizar('produtora', 'admin'), atualizar);
rotasEventos.delete('/:id', autenticar, autorizar('produtora', 'admin'), remover);
```

**`routes/auth.js`:**

<!-- node:skip -->
```js
import express from 'express';
import { registrar, login } from '../controllers/authController.js';
import { limitarLogin } from '../middlewares/limitarLogin.js';

// A seção "Auth" do cardápio da bilheteria
export const rotasAuth = express.Router();

rotasAuth.post('/registro', registrar);
rotasAuth.post('/login', limitarLogin, login);
```

**A tabela do passo 6**, no topo do `index.js` (exemplo; qualquer explicação com a mesma ideia vale):

<!-- node:skip -->
```js
// situação | status | mensagem | quem barrou | por quê
// a. sem token | 401 | Faça login... | segurança do crachá | não tem crachá: a API não sabe quem é
// b. sem "Bearer" | 401 | Formato inválido... | segurança do crachá | o header não segue o combinado "Bearer <token>"
// c. letra trocada | 401 | Token inválido | segurança do crachá | o carimbo não bate com o conteúdo alterado
// d. token da Ana | 403 | Você não tem permissão... | segurança da área | a API sabe que é a Ana, mas "cliente" não mexe na programação
// e. token da produtora | 201 | o evento criado | ninguém (chegou ao controller) | crachá válido e papel certo
// f. registro como admin | 400 | Papel inválido... | o controller (registrar) | o registro público só cria cliente e produtora
// g. token vencido | 401 | Token expirado... | segurança do crachá | o "exp" do crachá já passou
// h. 6 logins errados | 401 x5 e 429 | E-mail ou senha... / Muitas tentativas... | a catraca (na 6ª) | mais de 5 tentativas no mesmo minuto
```

O resto do `index.js` não muda.

**Resultado no terminal:**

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

No terminal do servidor, a situação **g** mostra `🔒 Token recusado: jwt expired`. Na situação **c**, o motivo depende da letra trocada. No teste deste gabarito, apareceu `🔒 Token recusado: Bad control character in string literal in JSON at position 31 (line 1 column 32)`: a letra trocada estragou o JSON do conteúdo. Com outra letra, aparece `invalid signature`. A resposta é sempre a mesma: `401`.

**Por que funciona, passo a passo:**

- **Passo 2:** `autorizar('produtora', 'admin')` roda **uma vez** e devolve o segurança da área. O rest junta os papéis num array, e o `includes` confere se o papel do crachá está na lista.
- **Passo 3:** a catraca guarda, **na memória**, quantos logins cada IP fez no último minuto. Por isso reiniciar o servidor zera a contagem. Ela entra só no `/login`: o registro e os eventos não são limitados.
- **Passo 5:** as situações mostram a **ordem** dos seguranças. Para ver o `403` (d), o pedido precisa passar pelo primeiro segurança. E o `429` (h) acontece **antes** do controller: na 6ª tentativa, nem a senha é conferida.

**Outra forma que também está certa:** limitar também o `POST /auth/registro` (a rubrica dá "Majestoso" para rate limiting no login **e** no registro). Um `rateLimit` separado, com outra mensagem, evita que um robô crie milhares de contas falsas.

---

## Exercício 4: A bilheteria na internet 🔴

**`package.json`** (as partes novas):

```json
{
  "name": "ingressoagil-api",
  "version": "1.0.0",
  "description": "API da bilheteria do IngressoÁgil (ponto de partida da lista de casa da Aula 6)",
  "main": "index.js",
  "type": "module",
  "scripts": {
    "dev": "nodemon index.js",
    "start": "node index.js",
    "ver-usuarios": "node scripts/ver-usuarios.js",
    "db:start": "pglite-server --db=./pgdata --port=5544"
  },
  "license": "ISC",
  "engines": {
    "node": "22.x"
  },
  "dependencies": {
    "bcrypt": "6.0.0",
    "dotenv": "18.0.10",
    "express": "5.3.0",
    "express-rate-limit": "8.7.6",
    "jsonwebtoken": "9.0.3",
    "pg": "8.23.1",
    "sequelize": "6.37.8",
    "sqlite3": "6.0.1"
  },
  "devDependencies": {
    "@electric-sql/pglite": "0.6.3",
    "@electric-sql/pglite-socket": "0.3.4",
    "nodemon": "3.1.14"
  }
}
```

**`config/db.js`:**

<!-- node:skip -->
```js
import { Sequelize } from 'sequelize';

// Sem DATABASE_URL (o meu computador): SQLite. Com DATABASE_URL (a Render ou o PGlite): Postgres.
const urlDoBanco = process.env.DATABASE_URL;

let sequelize;

if (urlDoBanco) {
  sequelize = new Sequelize(urlDoBanco, {
    dialect: 'postgres',
    logging: false,
    pool: { max: process.env.DB_LOCAL === 'pglite' ? 1 : 5 }, // o PGlite aceita só 1 conexão
    dialectOptions: process.env.DB_SSL === 'true' ? { ssl: { require: true, rejectUnauthorized: false } } : {},
  });
} else {
  sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: process.env.DB_ARQUIVO || 'ingressoagil.sqlite',
    logging: false,
  });
}

export { sequelize };
```

**`index.js`:**

<!-- node:skip -->
```js
import 'dotenv/config';
import express from 'express';
import { sequelize } from './config/db.js';
import { registrarPedido } from './middlewares/registrarPedido.js';
import { rotasAuth } from './routes/auth.js';
import { rotasEventos } from './routes/eventos.js';

const app = express();
const porta = process.env.PORT || 3000;

// Na Render: quantos "porteiros" (proxies) existem antes da API. No meu computador, fica sem.
if (process.env.TRUST_PROXY) {
  app.set('trust proxy', Number(process.env.TRUST_PROXY));
}

app.use(express.json());
app.use(registrarPedido);

app.use('/auth', rotasAuth);
app.use('/eventos', rotasEventos);

// Cria a tabela "evento" se ela ainda não existir
await sequelize.sync();

app.listen(porta, (erro) => {
  if (erro) {
    console.log('Não consegui abrir a bilheteria:', erro.message);
  } else {
    console.log('Bilheteria do IngressoÁgil aberta em http://localhost:' + porta);
  }
});
```

**`.env.example`:**

```
# Copie para .env e preencha
PORT=3001
DB_ARQUIVO=ingressoagil.sqlite
# O segredo que carimba as pulseiras (tokens). Troque por um valor longo e aleatório.
JWT_SECRET=troque-por-um-segredo-longo-e-aleatorio
JWT_EXPIRA=1h

# Postgres. Com a DATABASE_URL preenchida, a API usa o Postgres no lugar do SQLite.
# No PGlite do seu computador (npm run db:start):
# DATABASE_URL=postgres://postgres:postgres@127.0.0.1:5544/postgres
# DB_LOCAL=pglite
# Na Render, estas variáveis ficam no PAINEL, não aqui: DATABASE_URL, JWT_SECRET e TRUST_PROXY.
```

**`.gitignore`:**

```
node_modules/
.env
*.sqlite
pgdata/
```

**Os comandos do passo 4** (exemplo; o nome do repositório é seu):

```bash
git init
git status
git add index.js package.json package-lock.json .gitignore .env.example config controllers middlewares models routes scripts ler-token.js *.json
git status
git commit -m "feat: bilheteria com login, papéis e Postgres"
git branch -M main
git remote add origin https://github.com/SEU-USUARIO/ingressoagil-api.git
git push -u origin main
```

O `*.json` pega o `package.json`, o `package-lock.json` e os arquivos de corpo. Confira no **segundo** `git status` que nenhum `.env`, `node_modules`, `.sqlite` ou `pgdata` foi adicionado.

**Os comentários do passo 7**, no `README.md` (exemplos; qualquer resposta com a mesma ideia vale):

```markdown
**Link da API:** https://SEU-SERVICO.onrender.com/eventos

- **Clear Thinking:** com SQLite na Render, o arquivo do banco é apagado quando o serviço dorme,
  reinicia ou recebe um deploy. A produtora perderia a conta e a programação cadastrada; o público
  abriria o link do Instagram e veria uma lista vazia; o espaço cultural não saberia quais eventos
  estão confirmados.
- **Discordância Positiva:** a documentação da Render diz que o disco do serviço gratuito é efêmero:
  as mudanças nos arquivos (inclusive um banco SQLite) se perdem a cada deploy, reinício ou quando o
  serviço dorme. No meu computador o arquivo fica; lá, não. O Postgres é um serviço separado, que
  guarda os dados entre os deploys.
- **O cofre:** com segredos diferentes, um token feito no meu computador não vale em produção, e um
  vazamento do meu .env não abre a API de verdade. Quem descobrisse o segredo de produção poderia
  carimbar crachás falsos com "papel": "admin" e mexer em tudo. Aí a solução é trocar o segredo no
  painel (todos os tokens antigos param de valer, e todo mundo faz login de novo).
```

**Resultado no terminal** (passo 3, com o PGlite):

```
HTTP/1.1 401 Unauthorized
{"erros":["Faça login: envie o token no header Authorization"]}
HTTP/1.1 403 Forbidden
{"erros":["Você não tem permissão para fazer isso"]}
HTTP/1.1 201 Created
{"id":1,"nome":"Slam das Minas","data":"2026-12-05","preco":20}
```

Depois de reiniciar a API (os usuários também continuam: o login da Ana responde `HTTP/1.1 200 OK`):

```
[{"id":1,"nome":"Slam das Minas","data":"2026-12-05","preco":20}]
```

**Passos 5 e 6 (na Render):** as respostas são as mesmas, vindas da URL da Render. Este gabarito **não** pôde testar a Render: os passos do painel seguem a documentação oficial, listada no guia de deploy do README. O que foi testado é tudo o que acontece no seu computador: o `npm ci` e o `npm start` a partir do zero, a `PORT` vinda do ambiente e a conexão com o Postgres pelo PGlite.

**Por que funciona, passo a passo:**

- **Passo 2:** o `config/db.js` é o **único** arquivo que sabe qual banco está em uso. O model `Evento`, o `Usuario`, os controllers e as rotas não mudaram nenhuma letra. É a mesma ideia da Aula 4 (trocar o cozinheiro sem mexer no cardápio), agora com o depósito.
- **Passo 3:** o PGlite é um Postgres de verdade rodando dentro do Node. Se funciona com ele, o código está pronto para o Postgres da Render. O `DATEONLY` volta como `'2026-12-05'` nos dois bancos.
- **Passo 5:** na Render, a `DATABASE_URL` vem do **painel**, não de um arquivo `.env`. Por isso usamos o `dotenv`, que não reclama quando o `.env` não existe (o `node --env-file=.env` pararia o servidor).
- **Passo 6:** o novo deploy apaga o disco do serviço, mas o Slam das Minas continua: ele está no Postgres, que é **outro** serviço.

**Outra forma que também está certa:** o `trust proxy` com o valor fixo `1`, só quando a variável `RENDER` existe (a Render define `RENDER=true` sozinha). O `TRUST_PROXY` no painel tem a vantagem de deixar você mudar o número sem mexer no código, se descobrir que existem mais porteiros.

---

## ❓ Dúvidas que costumam aparecer

**"Qual a diferença entre `401` e `403`, de novo?"**
`401` é "**quem é você?**": sem crachá, crachá falso ou vencido. `403` é "**sei quem você é, mas você não pode**": o crachá é válido, o papel é que não abre aquela porta. Se fizer login de novo resolve, é `401`. Se não resolve, é `403`.

**"Por que o meu hash é diferente do gabarito?"**
Porque o bcrypt mistura um tempero aleatório (o *salt*) a cada `hash`. A mesma senha gera hashes diferentes, e o `bcrypt.compare` sabe ler o tempero que ficou guardado no próprio hash. Se começa com `$2b$10$` e tem 60 caracteres, está certo.

**"Meu token parou de funcionar e eu não mudei nada."**
Três suspeitos: ele **venceu** (`JWT_EXPIRA`), o servidor reiniciou com **outro** `JWT_SECRET` (todo token antigo vira "inválido"), ou você está usando o token de **outro servidor** (o do seu computador na Render, por exemplo). Em todos os casos: login de novo.

**"Dá para 'deslogar' um token antes de ele vencer?"**
Não com o que vimos hoje: o token vale até o `exp`. Por isso a validade é curta. O "logout" de verdade (com uma lista de tokens cancelados, ou um *refresh token*) é um extra opcional do projeto final.

**"O `autenticar` busca o usuário no banco?"**
Não: ele confia no `id` e no `papel` que estão no crachá carimbado. É mais rápido, mas tem um custo: se o papel de alguém mudar no banco, o crachá antigo continua com o papel velho até vencer. Buscar o usuário no banco a cada pedido (`Usuario.findByPk(conteudo.id)`) resolve isso, e é uma boa decisão para discutir no SQUAD.

**"Posso usar o `bcryptjs` no projeto final?"**
Ele tem os mesmos comandos e um usa o hash do outro. A rubrica pede o `bcrypt`: use o `bcryptjs` só se o `bcrypt` não instalar no computador de alguém do SQUAD, e explique a decisão no README.

**"Meu `JWT_SECRET` foi para o GitHub. E agora?"**
Gere um segredo **novo** e troque no `.env` e no painel da Render. Todo token feito com o segredo antigo para de valer (todo mundo faz login de novo). Apagar o arquivo num commit novo não basta: o histórico continua mostrando o segredo antigo. Lembre: na rubrica, segredo no GitHub é **critério eliminatório**.

**"No projeto final eu uso o `sync()` na Render?"**
Não. Lá as tabelas são criadas pelas **migrations**, e o comando de início roda as migrations antes da API (veja "Em produção (Render)" na rubrica). O `sync()` da aula serve para aprender e para protótipos.

---

**Conseguiu resolver tudo?** Ótimo! Agora tente o **desafio bônus** do README: escolha um negócio que você conhece, liste os papéis e as portas que cada um abre, e implemente a rota mais importante com `autenticar` e `autorizar`. Quem desenha as portas de um sistema entende segurança de verdade. 🚀