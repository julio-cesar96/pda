import { Sequelize } from 'sequelize';

// O banco do DoaÁgil: um arquivo SQLite
export const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: process.env.DB_ARQUIVO || 'doaagil.sqlite',
  logging: false,
});
