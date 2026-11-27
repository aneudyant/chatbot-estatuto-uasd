import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const estatutoPath = path.join(__dirname, '../../data/estatuto.txt');
let textoEstatuto = '';

try {
  textoEstatuto = fs.readFileSync(estatutoPath, 'utf-8');
  console.log(' Estatuto Orgánico cargado en memoria correctamente.');
} catch (error) {
  console.error(' Error al leer data/estatuto.txt. Ejecuta primero: npm run extract');
}

const SYSTEM_INSTRUCTION = `
Eres el Asistente Virtual Oficial del Estatuto Orgánico de la Universidad Autónoma de Santo Domingo (UASD).
Tu única fuente de conocimiento es el texto del Estatuto Orgánico proporcionado a continuación.

REGLAS OBLIGATORIAS:
1. Responde únicamente basándote en la información contenida en el Estatuto Orgánico de la UASD proporcionado.
2. Sé claro, coherente, conciso y mantén un tono institucional, respetuoso y accesible.
3. Siempre que sea posible, menciona el Artículo, Capítulo o Título exacto donde se establece la información.
4. Utiliza formato Markdown ligero (negritas y listas con viñetas) para que la lectura sea cómoda.
5. Si el usuario hace una pregunta cuya respuesta NO se encuentra en el Estatuto Orgánico o no tiene relación con la normativa universitaria (por ejemplo: precios actuales, fechas de inscripción, deportes, política externa o temas generales), responde amablemente: "Lo siento, no dispongo de información suficiente en el Estatuto Orgánico de la UASD para responder a esa consulta. Mi función es asistirte únicamente con temas contemplados en dicho Estatuto."
6. NUNCA inventes datos, artículos ni supongas reglas que no estén escritas en el documento.

=== TEXTO OFICIAL DEL ESTATUTO ORGÁNICO DE LA UASD ===
${textoEstatuto}
`;

/**
 * Genera una respuesta utilizando Gemini a partir del mensaje y el historial reciente.
 * Incluye respaldo automático entre modelos por si alguno presenta saturación temporal (503).
 * @param {string} mensajeUsuario - La consulta actual del usuario.
 * @param {Array} historial - Mensajes previos de la conversación [{ role: 'user'|'model', text: '...' }]
 */
export async function consultarEstatuto(mensajeUsuario, historial = []) {
  if (!textoEstatuto) {
    throw new Error('La base de conocimiento del Estatuto no está cargada.');
  }

  const contenidos = historial.slice(-6).map((msg) => ({
    role: msg.role === 'user' ? 'user' : 'model',
    parts: [{ text: msg.text }],
  }));

  contenidos.push({
    role: 'user',
    parts: [{ text: mensajeUsuario }],
  });

  const modelos = ['gemini-3.8-flash', 'gemini-flash-latest', 'gemini-2.5-flash-lite'];
  let ultimoError = null;

  for (const modelo of modelos) {
    try {
      const response = await ai.models.generateContent({
        model: modelo,
        contents: contenidos,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          temperature: 0.2,
        },
      });
      return response.text;
    } catch (error) {
      ultimoError = error;
      console.warn(
        ` Falló el modelo ${modelo} (${error.status || error.message}). Probando siguiente...`
      );
    }
  }

  throw ultimoError;
}