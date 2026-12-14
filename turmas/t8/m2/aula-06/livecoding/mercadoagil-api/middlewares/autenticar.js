import jwt from 'jsonwebtoken';

// O "segurança da porta": confere o crachá (o token JWT) antes de deixar passar.
// O crachá vem no header:  Authorization: Bearer <token>
export function autenticar(req, res, next) {
  const cabecalho = req.headers.authorization;

  if (!cabecalho) {
    return res.status(401).json({ erros: ['Faça login: envie o token no header Authorization'] });
  }

  const [tipo, token] = cabecalho.split(' ');
  if (tipo !== 'Bearer' || !token) {
    return res.status(401).json({ erros: ['Formato inválido: use Authorization: Bearer <token>'] });
  }

  try {
    // Confere o carimbo (a assinatura) e o prazo. Se algo estiver errado, cai no catch.
    const conteudo = jwt.verify(token, process.env.JWT_SECRET);
    req.usuario = { id: conteudo.id, papel: conteudo.papel }; // quem é a pessoa, para as próximas paradas
    next();
  } catch (erro) {
    console.log('🔒 Token recusado:', erro.message);
    if (erro.name === 'TokenExpiredError') {
      return res.status(401).json({ erros: ['Token expirado: faça login de novo'] });
    }
    return res.status(401).json({ erros: ['Token inválido'] });
  }
}
