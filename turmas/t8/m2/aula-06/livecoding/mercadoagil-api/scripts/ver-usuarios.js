// Mostra a tabela "usuario" do jeito que ela está no banco.
// É o que um invasor veria se o banco VAZASSE. Rode com:  npm run ver-usuarios
import 'dotenv/config';
import { sequelize } from '../config/db.js';
import { Usuario } from '../models/Usuario.js';

const usuarios = await Usuario.findAll({ raw: true }); // raw: só os dados, sem os extras do Sequelize
console.table(usuarios);

await sequelize.close();
