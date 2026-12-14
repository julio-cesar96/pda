import express from 'express';
import { registrar, login } from '../controllers/authController.js';
import { limitarLogin } from '../middlewares/limitarLogin.js';

// A seção "Auth" do cardápio: as duas portas públicas da API
export const rotasAuth = express.Router();

rotasAuth.post('/registro', registrar);
rotasAuth.post('/login', limitarLogin, login); // a catraca vem antes do login
