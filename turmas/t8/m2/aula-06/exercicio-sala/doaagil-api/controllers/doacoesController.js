import { Doacao } from '../models/Doacao.js';

// GET /doacoes
export async function listar(req, res) {
  const doacoes = await Doacao.findAll();
  res.json(doacoes);
}

// POST /doacoes
export async function criar(req, res) {
  const { alimento, quantidade } = req.body;

  if (alimento === undefined || quantidade === undefined) {
    return res.status(400).json({ erros: ['Informe o alimento e a quantidade'] });
  }

  const nova = await Doacao.create({ alimento, quantidade });
  res.status(201).json(nova);
}

// DELETE /doacoes/:id (a doação já foi retirada)
export async function remover(req, res) {
  const doacao = await Doacao.findByPk(req.params.id);

  if (!doacao) {
    return res.status(404).json({ erros: ['Doação não encontrada'] });
  }

  await doacao.destroy();
  res.status(204).send();
}
