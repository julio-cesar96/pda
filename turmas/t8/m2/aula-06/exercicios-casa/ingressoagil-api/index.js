import 'dotenv/config';
import express from 'express';
import { sequelize } from './config/db.js';
import { registrarPedido } from './middlewares/registrarPedido.js';
import { rotasEventos } from './routes/eventos.js';

const app = express();
const porta = process.env.PORT || 3000;

app.use(express.json());
app.use(registrarPedido);

app.use('/eventos', rotasEventos);

// Cria a tabela "evento" se ela ainda não existir
await sequelize.sync();

app.listen(porta, (erro) => {
  if (erro) {
    console.log('Não consegui abrir a bilheteria:', erro.message);
  } else {
    console.log('Bilheteria do IngressoÁgil aberta em http://localhost:' + porta);
  }
});
