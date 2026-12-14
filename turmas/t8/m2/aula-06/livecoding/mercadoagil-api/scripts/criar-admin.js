// Cria o usuário admin, FORA do registro público.
// Rode com:  npm run criar-admin
// O e-mail e a senha do admin vêm do cofre (.env): ADMIN_EMAIL e ADMIN_SENHA.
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
