import { DataTypes } from 'sequelize';
import { sequelize } from '../config/db.js';

// A ficha-modelo da tabela "usuario".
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
