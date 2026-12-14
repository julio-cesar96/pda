// (Aula 5) O "gerente de plantão": recebe qualquer erro que escapou de uma rota.
// Um middleware de erro tem QUATRO ingredientes: (erro, req, res, next).
export function tratarErros(erro, req, res, next) {
  // JSON quebrado no corpo do pedido: a culpa é do cliente (400)
  if (erro.type === 'entity.parse.failed') {
    return res.status(400).json({ erros: ['O corpo do pedido não é um JSON válido'] });
  }

  // Qualquer outro erro: a culpa é da cozinha (500). O detalhe fica só no terminal.
  console.log('💥 Erro no servidor:', erro.message);
  res.status(500).json({ erros: ['Erro interno no servidor'] });
}
