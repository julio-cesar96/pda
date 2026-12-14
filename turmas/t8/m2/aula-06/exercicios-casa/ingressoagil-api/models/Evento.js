import { DataTypes } from 'sequelize';
import { sequelize } from '../config/db.js';

// O model Evento espelha a tabela "evento" do projeto de modelagem da Aula 3
export const Evento = sequelize.define(
  'Evento',
  {
    nome: { type: DataTypes.STRING, allowNull: false },
    data: { type: DataTypes.DATEONLY, allowNull: false },
    preco: { type: DataTypes.INTEGER, allowNull: false },
  },
  { tableName: 'evento', timestamps: false },
);
