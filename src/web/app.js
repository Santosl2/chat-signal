// Os formatos trocados com o servidor estão em src/transport/messages.ts.

const joinForm = document.querySelector('#join');
const sendForm = document.querySelector('#send');
const chat = document.querySelector('#chat');
const messages = document.querySelector('#messages');
const status = document.querySelector('#status');

const errors = {
  'invalid-message': 'Dados inválidos. Use só letras, números, _ ou - nos nomes.',
  'name-taken': 'Este nome já está em uso.',
  'already-joined': 'Você já está conectado.',
  'not-joined': 'Conecte-se antes de enviar.',
  'recipient-offline': 'Não entregue: a outra pessoa não está conectada.',
};

let socket;
let peer;

const query = new URLSearchParams(location.search);
joinForm.elements.user.value = query.get('user') ?? '';
joinForm.elements.peer.value = query.get('peer') ?? '';

joinForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const user = joinForm.elements.user.value.trim();
  peer = joinForm.elements.peer.value.trim();

  socket?.close();
  const current = new WebSocket(`ws://${location.host}/ws`);
  socket = current;
  current.addEventListener('open', () => send({ type: 'join', user }));
  current.addEventListener('message', ({ data }) => receive(JSON.parse(data)));
  current.addEventListener('close', () => {
    if (socket !== current) return;
    showChat(false);
    status.textContent = 'Desconectado do servidor.';
  });
});

sendForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const text = sendForm.elements.text.value;
  // Cifrar aqui: o payload passa a ser o texto cifrado em Base64.
  send({ type: 'send', to: peer, payload: text });
  addMessage(text, true);
  sendForm.reset();
});

function receive(message) {
  switch (message.type) {
    case 'joined':
      showChat(true);
      showPeer(message.online.includes(peer));
      break;
    case 'presence':
      if (message.user === peer) showPeer(message.online);
      break;
    case 'message':
      // Decifrar aqui, antes de exibir.
      if (message.from === peer) addMessage(message.payload, false);
      break;
    case 'error':
      status.textContent = errors[message.code];
      break;
  }
}

function send(message) {
  socket.send(JSON.stringify(message));
}

function showChat(connected) {
  chat.hidden = !connected;
  joinForm.hidden = connected;
  if (connected) sendForm.elements.text.focus();
}

function showPeer(online) {
  status.textContent = online ? `${peer} está online.` : `Aguardando ${peer} conectar…`;
}

function addMessage(text, own) {
  const item = document.createElement('li');
  item.textContent = text;
  item.classList.toggle('own', own);
  messages.append(item);
  item.scrollIntoView({ block: 'end' });
}
