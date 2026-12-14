// Mostra a tabela "usuario" do jeito que ela está no banco (o que um invasor veria num vazamento).
// Só funciona depois que o model Usuario existir (Exercício 1). Rode com:  npm run ver-usuarios
import 'dotenv/config';
import { sequelize } from '../config/db.js';
import { Usuario } from '../models/Usuario.js';

const usuarios = await Usuario.findAll({ raw: true });
console.table(usuarios);

await sequelize.close();
