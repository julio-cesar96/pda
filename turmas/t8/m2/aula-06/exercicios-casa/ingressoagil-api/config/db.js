import { Sequelize } from 'sequelize';

// O banco do IngressoÁgil: um arquivo SQLite, com o nome vindo do .env
export const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: process.env.DB_ARQUIVO || 'ingressoagil.sqlite',
  logging: false,
});
