import { DataTypes } from 'sequelize';
import { sequelize } from '../config/db.js';

// Uma doação de alimento publicada por um mercado ou uma padaria do bairro.
// O "doadorId" guarda QUEM publicou (o id do usuário). Ele só é usado no desafio extra.
export const Doacao = sequelize.define(
  'Doacao',
  {
    alimento: { type: DataTypes.STRING, allowNull: false },
    quantidade: { type: DataTypes.INTEGER, allowNull: false }, // em quilos
    doadorId: { type: DataTypes.INTEGER, allowNull: true },
  },
  { tableName: 'doacao', timestamps: false },
);
