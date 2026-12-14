// A recepcionista da bilheteria: anota cada pedido antes de passar para a cozinha
export function registrarPedido(req, res, next) {
  console.log('🎟️', req.method, req.url);
  next();
}
