import { PREGUNTAS_SUGERIDAS } from './suggestions.js';

const chatMessages = document.getElementById('chatMessages');
const chatForm = document.getElementById('chatForm');
const userInput = document.getElementById('userInput');
const sendBtn = document.getElementById('sendBtn');
const suggestionsContainer = document.getElementById('suggestionsContainer');
const clearChatBtn = document.getElementById('clearChatBtn');
const menuToggle = document.getElementById('menuToggle');
const sidebar = document.getElementById('sidebar');

const STORAGE_KEY = 'uasd_chat_history';
let conversationHistory = [];

document.addEventListener('DOMContentLoaded', () => {
  renderizarPreguntasSugeridas();
  cargarHistorial();
});

function renderizarPreguntasSugeridas() {
  PREGUNTAS_SUGERIDAS.forEach((grupo) => {
    const categoryDiv = document.createElement('div');
    categoryDiv.className = 'category-group';

    const title = document.createElement('div');
    title.className = 'category-title';
    title.textContent = grupo.categoria;
    categoryDiv.appendChild(title);

    grupo.preguntas.forEach((pregunta) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'suggestion-btn';
      btn.textContent = pregunta;

      btn.addEventListener('click', () => {

        sidebar.classList.remove('open');
        enviarPregunta(pregunta);
      });

      categoryDiv.appendChild(btn);
    });

    suggestionsContainer.appendChild(categoryDiv);
  });
}

function cargarHistorial() {
  const guardado = localStorage.getItem(STORAGE_KEY);
  if (guardado) {
    conversationHistory = JSON.parse(guardado);
    conversationHistory.forEach((msg) => {
      agregarBurbujaMensaje(msg.text, msg.role === 'user' ? 'user' : 'bot', false);
    });
  } else {
    mostrarBienvenida();
  }
}

function mostrarBienvenida() {
  const saludo =
    '¡Hola! Soy el **Asistente Virtual del Estatuto Orgánico de la UASD**. Puedes escribir tu consulta abajo o seleccionar cualquiera de las preguntas sugeridas en el panel izquierdo.';
  agregarBurbujaMensaje(saludo, 'bot', false);
}

chatForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const texto = userInput.value.trim();
  if (!texto) return;
  enviarPregunta(texto);
});

async function enviarPregunta(texto) {

  agregarBurbujaMensaje(texto, 'user', true);
  userInput.value = '';
  setEstadoCargando(true);

  const typingEl = mostrarIndicadorEscribiendo();

  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: texto,
        history: conversationHistory.slice(0, -1), 
      }),
    });

    const data = await response.json();
    typingEl.remove();

    if (!response.ok) {
      throw new Error(data.error || 'Error en la respuesta del servidor.');
    }

    agregarBurbujaMensaje(data.reply, 'bot', true);
  } catch (error) {
    typingEl.remove();
    agregarBurbujaMensaje(` ${error.message}`, 'error', false);
  } finally {
    setEstadoCargando(false);
    userInput.focus();
  }
}

function agregarBurbujaMensaje(texto, tipo, guardar = true) {
  const msgDiv = document.createElement('div');
  msgDiv.className = `message ${tipo}`;

  if (tipo === 'bot') {
    msgDiv.innerHTML = formatearMarkdownBasico(texto);
  } else {
    msgDiv.textContent = texto;
  }

  chatMessages.appendChild(msgDiv);
  chatMessages.scrollTop = chatMessages.scrollHeight;

  if (guardar && (tipo === 'user' || tipo === 'bot')) {
    conversationHistory.push({
      role: tipo === 'user' ? 'user' : 'model',
      text: texto,
    });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(conversationHistory));
  }
}

function formatearMarkdownBasico(texto) {
  let html = texto
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/^\s*[\*\-]\s+(.*)$/gm, '<li>$1</li>');

  html = html.replace(/(<li>.*<\/li>)/gs, '<ul>$1</ul>');

  html = html.replace(/\n/g, '<br>');
  return html;
}

function mostrarIndicadorEscribiendo() {
  const div = document.createElement('div');
  div.className = 'message bot typing-indicator';
  div.textContent = 'Consultando el Estatuto Orgánico...';
  chatMessages.appendChild(div);
  chatMessages.scrollTop = chatMessages.scrollHeight;
  return div;
}

function setEstadoCargando(cargando) {
  userInput.disabled = cargando;
  sendBtn.disabled = cargando;
  sendBtn.textContent = cargando ? '...' : 'Enviar';
}

clearChatBtn.addEventListener('click', () => {
  localStorage.removeItem(STORAGE_KEY);
  conversationHistory = [];
  chatMessages.innerHTML = '';
  mostrarBienvenida();
});

menuToggle.addEventListener('click', () => {
  sidebar.classList.toggle('open');
});