import express from 'express';
import { listar, criar, remover } from '../controllers/doacoesController.js';

// A seção "Doações" do cardápio
export const rotasDoacoes = express.Router();

rotasDoacoes.get('/', listar);
rotasDoacoes.post('/', criar);
rotasDoacoes.delete('/:id', remover);
