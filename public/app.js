const chatWindow = document.getElementById('chat-window');
const chatForm = document.getElementById('chat-form');
const chatInput = document.getElementById('chat-input');
const sidebar = document.getElementById('sidebar');
const hamburger = document.getElementById('hamburger');
const closeSidebar = document.getElementById('closeSidebar');
const newChatBtn = document.getElementById('newChatBtn');
const voiceBtn = document.getElementById('voiceBtn');
const fileBtn = document.getElementById('fileBtn');
const fileInput = document.getElementById('fileInput');
const chatHistoryList = document.getElementById('chatHistory');
const voiceModal = document.getElementById('voiceModal');
const voiceClose = document.getElementById('voiceClose');
const voiceStopBtn = document.getElementById('voiceStopBtn');
const voiceStatus = document.getElementById('voiceStatus');

let currentChatId = null;
let messages = [
  { role: 'system', content: 'You are a helpful assistant.' }
];
let isRecording = false;
let recognition = null;

// Chat history management
function generateChatId() {
  return Date.now().toString();
}

function getChatHistory() {
  const history = localStorage.getItem('chatHistory');
  return history ? JSON.parse(history) : [];
}

function saveChatHistory(chatId, messages) {
  const history = getChatHistory();
  const chatIndex = history.findIndex(c => c.id === chatId);
  const title = messages.find(m => m.role === 'user')?.content?.substring(0, 30) || 'Untitled Chat';
  
  if (chatIndex >= 0) {
    history[chatIndex] = { id: chatId, title, timestamp: Date.now(), messages };
  } else {
    history.unshift({ id: chatId, title, timestamp: Date.now(), messages });
  }
  
  localStorage.setItem('chatHistory', JSON.stringify(history));
  renderChatHistory();
}

function renderChatHistory() {
  const history = getChatHistory();
  chatHistoryList.innerHTML = '';
  
  history.forEach(chat => {
    const item = document.createElement('button');
    item.className = `history-item ${chat.id === currentChatId ? 'active' : ''}`;
    item.textContent = chat.title;
    item.onclick = () => loadChat(chat.id, chat.messages);
    chatHistoryList.appendChild(item);
  });
}

function loadChat(chatId, savedMessages) {
  currentChatId = chatId;
  messages = savedMessages;
  chatWindow.innerHTML = '';
  
  messages.forEach(msg => {
    if (msg.role !== 'system') {
      appendMessage(msg.role, msg.content);
    }
  });
  
  renderChatHistory();
}

function startNewChat() {
  currentChatId = generateChatId();
  messages = [
    { role: 'system', content: 'You are a helpful assistant.' }
  ];
  chatWindow.innerHTML = '';
  chatInput.value = '';
  appendMessage('assistant', 'Welcome! I\'m SparkAI. How can I help you today?');
  renderChatHistory();
}

// Hamburger menu
hamburger.addEventListener('click', () => {
  sidebar.classList.add('active');
});

closeSidebar.addEventListener('click', () => {
  sidebar.classList.remove('active');
});

document.addEventListener('click', (e) => {
  if (!sidebar.contains(e.target) && !hamburger.contains(e.target)) {
    sidebar.classList.remove('active');
  }
});

// New chat button
newChatBtn.addEventListener('click', startNewChat);

// File upload
fileBtn.addEventListener('click', () => {
  fileInput.click();
});

fileInput.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (file) {
    appendMessage('user', `📎 Uploaded: ${file.name} (${(file.size / 1024).toFixed(2)} KB)`);
    messages.push({ role: 'user', content: `📎 Uploaded: ${file.name}` });
  }
});

// Voice chat
voiceBtn.addEventListener('click', async () => {
  if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
    appendMessage('error', 'Voice chat not supported in your browser. Try Chrome or Edge.');
    return;
  }

  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  recognition = new SpeechRecognition();
  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.language = 'en-US';

  let finalTranscript = '';

  voiceModal.classList.add('active');
  isRecording = true;
  voiceBtn.classList.add('active');

  recognition.start();

  recognition.onstart = () => {
    voiceStatus.textContent = 'Listening...';
    finalTranscript = '';
  };

  recognition.onresult = (event) => {
    let interimTranscript = '';
    
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const transcript = event.results[i][0].transcript;
      
      if (event.results[i].isFinal) {
        finalTranscript += transcript + ' ';
      } else {
        interimTranscript += transcript;
      }
    }
    
    if (finalTranscript || interimTranscript) {
      voiceStatus.textContent = `"${(finalTranscript || interimTranscript).trim()}"`;
    }
  };

  recognition.onerror = (event) => {
    voiceStatus.textContent = `Error: ${event.error}`;
  };

  recognition.onend = () => {
    isRecording = false;
    voiceBtn.classList.remove('active');
    
    if (finalTranscript.trim()) {
      chatInput.value = finalTranscript.trim();
      // Auto-submit after a short delay
      setTimeout(() => {
        chatForm.dispatchEvent(new Event('submit'));
        voiceModal.classList.remove('active');
      }, 300);
    } else {
      voiceModal.classList.remove('active');
    }
  };
});

voiceClose.addEventListener('click', () => {
  if (recognition) {
    recognition.abort();
  }
  voiceModal.classList.remove('active');
  isRecording = false;
  voiceBtn.classList.remove('active');
});

voiceStopBtn.addEventListener('click', () => {
  if (recognition) {
    recognition.stop();
  }
});

function appendMessage(role, text) {
  const messageElement = document.createElement('div');
  messageElement.className = `chat-message ${role}`;
  messageElement.innerHTML = `<p>${text}</p>`;
  chatWindow.appendChild(messageElement);
  chatWindow.scrollTop = chatWindow.scrollHeight;
}

function setLoading(isLoading) {
  const button = chatForm.querySelector('button');
  button.disabled = isLoading;
  chatInput.disabled = isLoading;
}

chatInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    chatForm.dispatchEvent(new Event('submit'));
  }
});

chatForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const text = chatInput.value.trim();
  if (!text) return;

  if (!currentChatId) {
    startNewChat();
  }

  messages.push({ role: 'user', content: text });
  appendMessage('user', text);
  chatInput.value = '';
  setLoading(true);

  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages })
    });

    const payload = await response.json();
    if (!response.ok) {
      let errorMessage = payload.error || 'Something went wrong.';
      if (typeof errorMessage === 'object') {
        errorMessage = JSON.stringify(errorMessage);
      }
      appendMessage('error', errorMessage);
      return;
    }

    const reply = payload.reply;
    messages.push({ role: 'assistant', content: reply });
    appendMessage('assistant', reply);
  } catch (error) {
    appendMessage('error', 'Unable to reach server.');
    console.error(error);
  } finally {
    setLoading(false);
    saveChatHistory(currentChatId, messages);
  }
});

// Initialize
renderChatHistory();
startNewChat();
