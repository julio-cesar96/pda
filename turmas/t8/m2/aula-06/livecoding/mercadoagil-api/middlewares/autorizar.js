// A "fábrica de seguranças": autorizar('vendedor', 'admin') devolve um segurança
// que só deixa passar quem tem um desses papéis.
// Ele vem DEPOIS do autenticar, porque precisa saber quem é a pessoa (req.usuario).
export function autorizar(...papeisPermitidos) {
  return (req, res, next) => {
    if (!papeisPermitidos.includes(req.usuario.papel)) {
      return res.status(403).json({ erros: ['Você não tem permissão para fazer isso'] });
    }
    next();
  };
}
