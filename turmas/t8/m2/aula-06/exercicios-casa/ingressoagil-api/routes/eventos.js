import express from 'express';
import { listar, buscarPorId, criar, atualizar, remover } from '../controllers/eventosController.js';

// A seção "Eventos" do cardápio da bilheteria
export const rotasEventos = express.Router();

rotasEventos.get('/', listar);
rotasEventos.get('/:id', buscarPorId);
rotasEventos.post('/', criar);
rotasEventos.put('/:id', atualizar);
rotasEventos.delete('/:id', remover);
