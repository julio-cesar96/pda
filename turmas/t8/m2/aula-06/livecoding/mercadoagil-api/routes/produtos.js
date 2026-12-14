import express from 'express';
import { listar, buscarPorId, criar, atualizar, remover } from '../controllers/produtosController.js';
import { autenticar } from '../middlewares/autenticar.js';
import { autorizar } from '../middlewares/autorizar.js';

// A seção "Produtos" do cardápio. O caminho "/" aqui quer dizer "/produtos".
export const rotasProdutos = express.Router();

// A vitrine é pública: qualquer pessoa vê
rotasProdutos.get('/', listar);
rotasProdutos.get('/:id', buscarPorId);

// O painel do vendedor: primeiro o segurança confere o crachá (401),
// depois confere se o papel abre esta porta (403). Só então o cozinheiro trabalha.
rotasProdutos.post('/', autenticar, autorizar('vendedor', 'admin'), criar);
rotasProdutos.put('/:id', autenticar, autorizar('vendedor', 'admin'), atualizar);
rotasProdutos.delete('/:id', autenticar, autorizar('vendedor', 'admin'), remover);
