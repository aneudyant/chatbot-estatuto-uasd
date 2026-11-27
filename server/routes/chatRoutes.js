import express from 'express';
import { consultarEstatuto } from '../services/geminiService.js';

const router = express.Router();

router.post('/chat', async (req, res) => {
  try {
    const { message, history } = req.body;

    if (!message || typeof message !== 'string' || message.trim() === '') {
      return res.status(400).json({
        error: 'Por favor, escribe una pregunta válida.',
      });
    }

    const respuestaIA = await consultarEstatuto(message.trim(), history || []);

    return res.json({
      reply: respuestaIA,
    });
  } catch (error) {
    console.error(' Error en /api/chat:', error);
    return res.status(500).json({
      error: 'Ocurrió un problema al procesar tu consulta con la IA. Verifica tu conexión o API Key.',
    });
  }
});

export default router;