import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { Usuario } from '../models/Usuario.js';

// O registro público só cria estes papéis. O admin NUNCA entra por aqui:
// ele é criado pelo script "npm run criar-admin".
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

  // Bate a senha digitada no mesmo liquidificador e compara as vitaminas
  const senhaConfere = await bcrypt.compare(senha, usuario.senha);
  if (!senhaConfere) {
    return res.status(401).json({ erros: ['E-mail ou senha incorretos'] });
  }

  // O crachá: no conteúdo, só o id e o papel. Nada de senha, CPF ou e-mail.
  const token = jwt.sign(
    { id: usuario.id, papel: usuario.papel },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRA || '1h' },
  );

  res.json({ token });
}
