import 'dotenv/config';
import express from 'express';
import { sequelize } from './config/db.js';
import { Doacao } from './models/Doacao.js';
import { registrarPedido } from './middlewares/registrarPedido.js';
import { rotasDoacoes } from './routes/doacoes.js';

const app = express();
const porta = process.env.PORT || 3000;

app.use(express.json());
app.use(registrarPedido);

app.use('/doacoes', rotasDoacoes);

await sequelize.sync();

// Dados de exemplo: se a tabela estiver vazia, cria duas doações
if ((await Doacao.count()) === 0) {
  await Doacao.bulkCreate([
    { alimento: 'Pão francês', quantidade: 8 },
    { alimento: 'Feijão carioca', quantidade: 10 },
  ]);
}

app.listen(porta, (erro) => {
  if (erro) {
    console.log('Não consegui ligar o DoaÁgil:', erro.message);
  } else {
    console.log('DoaÁgil no ar em http://localhost:' + porta);
  }
});
