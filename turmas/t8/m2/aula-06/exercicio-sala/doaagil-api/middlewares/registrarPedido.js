// A recepcionista do DoaÁgil: anota cada pedido
export function registrarPedido(req, res, next) {
  console.log('🥖', req.method, req.url);
  next();
}
