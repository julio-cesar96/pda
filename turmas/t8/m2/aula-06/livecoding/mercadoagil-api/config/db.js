import { Sequelize } from 'sequelize';

// A conexão com o banco, escolhida pelo cofre (.env):
// - SEM DATABASE_URL (o seu computador): SQLite, um arquivo na pasta do projeto;
// - COM DATABASE_URL (a Render, ou o PGlite): PostgreSQL.
// Os models, os controllers e as rotas NÃO mudam: muda só esta conexão.
const urlDoBanco = process.env.DATABASE_URL;

let sequelize;

if (urlDoBanco) {
  sequelize = new Sequelize(urlDoBanco, {
    dialect: 'postgres',
    logging: false,
    // O PGlite (Postgres de desenvolvimento) aceita só 1 conexão
    pool: { max: process.env.DB_LOCAL === 'pglite' ? 1 : 5 },
    // SSL (conexão cifrada) só quando o .env pedir: DB_SSL=true
    dialectOptions: process.env.DB_SSL === 'true' ? { ssl: { require: true, rejectUnauthorized: false } } : {},
  });
} else {
  sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: process.env.DB_ARQUIVO || 'mercadoagil.sqlite',
    logging: false, // troque para console.log para ver o SQL que o Sequelize escreve
  });
}

export { sequelize };
