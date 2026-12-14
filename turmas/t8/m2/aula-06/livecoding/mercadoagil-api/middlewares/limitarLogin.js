import { rateLimit } from 'express-rate-limit';

// A "catraca" do login: no máximo 5 tentativas por minuto, por endereço (IP).
// A 6ª tentativa recebe 429 (Too Many Requests), mesmo com a senha certa.
export const limitarLogin = rateLimit({
  windowMs: 60 * 1000, // a janela: 1 minuto, em milissegundos
  limit: 5, // tentativas por janela
  message: { erros: ['Muitas tentativas de login. Espere 1 minuto e tente de novo.'] },
  standardHeaders: 'draft-8', // manda os headers RateLimit e RateLimit-Policy
  legacyHeaders: false, // não manda os antigos X-RateLimit-*
});
