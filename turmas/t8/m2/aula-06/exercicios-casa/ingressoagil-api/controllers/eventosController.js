import { Evento } from '../models/Evento.js';

// O mesmo cozinheiro, agora buscando no banco. As rotas não mudaram.

// GET /eventos
export async function listar(req, res) {
  const eventos = await Evento.findAll();
  res.json(eventos);
}

// GET /eventos/:id
export async function buscarPorId(req, res) {
  const evento = await Evento.findByPk(req.params.id);

  if (!evento) {
    return res.status(404).json({ erros: ['Evento não encontrado'] });
  }
  res.json(evento);
}

// POST /eventos
export async function criar(req, res) {
  const { nome, data, preco } = req.body;

  if (nome === undefined || preco === undefined) {
    return res.status(400).json({ erros: ['Informe o nome e o preço do evento'] });
  }

  const novo = await Evento.create({ nome, data, preco });
  res.status(201).json(novo);
}

// PUT /eventos/:id
export async function atualizar(req, res) {
  const evento = await Evento.findByPk(req.params.id);

  if (!evento) {
    return res.status(404).json({ erros: ['Evento não encontrado'] });
  }

  const { nome, data, preco } = req.body;
  await evento.update({ nome, data, preco });
  res.json(evento);
}

// DELETE /eventos/:id
export async function remover(req, res) {
  const evento = await Evento.findByPk(req.params.id);

  if (!evento) {
    return res.status(404).json({ erros: ['Evento não encontrado'] });
  }

  await evento.destroy();
  res.status(204).send();
}
