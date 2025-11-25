const aiChatSection = document.querySelector('.AI-chat-section');
let aiChatMessages = [];

function renderAIChat() {
  aiChatSection.classList.remove('hidden');
  aiChatSection.innerHTML = `
    <div class="ai-chatbox-container">
      <div class="ai-chatbox-messages" id="aiChatMessages"></div>
      <form class="ai-chatbox-input-row" id="aiChatInputForm" autocomplete="off">
        <input class="ai-chatbox-input" id="aiChatInput" type="text" placeholder="Type your question..." required />
        <button class="ai-chatbox-submit" type="submit">Send</button>
      </form>
    </div>`;
  renderAIChatMessages();
  setupAIChatInput();
}

function renderAIChatMessages() {
  const messagesDiv = document.getElementById('aiChatMessages');
  if (!messagesDiv) return;
  messagesDiv.innerHTML = '';
  aiChatMessages.forEach(msg => {
    const div = document.createElement('div');
    div.className = `ai-message ${msg.role}`;
    div.innerHTML = msg.content;
    messagesDiv.appendChild(div);
  });
  messagesDiv.scrollTop = messagesDiv.scrollHeight;
}

function setupAIChatInput() {
  const form = document.getElementById('aiChatInputForm');
  const input = document.getElementById('aiChatInput');
  if (!form || !input) return;
  form.onsubmit = async (e) => {
    e.preventDefault();
    let userText = input.value.trim();
    if (!userText) return;
    aiChatMessages.push({ role: 'user', content: escapeHTML(userText) });
    renderAIChatMessages();
    input.value = '';
    const aiIdx = aiChatMessages.length;
    aiChatMessages.push({ role: 'ai', content: '<span class="ai-chatbox-blinker">|</span>' });
    renderAIChatMessages();

    const prevAI = aiChatMessages.filter(m => m.role === 'ai').slice(-2)[0]?.content;
    if (prevAI) userText += "\nPrevious AI response:\n" + prevAI.replace(/<[^>]+>/g, '');

    await fetchAIChatResponseStream(userText, aiIdx);
  };
}

function escapeHTML(str) {
  return str.replace(/[&<>"']/g, (tag) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;'}[tag] || tag));
}

async function fetchAIChatResponseStream(userText, msgIndex) {
  try {
    const res = await fetch('http://127.0.0.1:8811/api/llm', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_message: userText })
    });
    if (!res.body) throw new Error('No response body');
    const reader = res.body.getReader();
    let decoder = new TextDecoder();
    let html = '';
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      const chunk = decoder.decode(value, { stream: true });
      html += escapeHTML(chunk);
      aiChatMessages[msgIndex] = { role: 'ai', content: html + '<span class="ai-chatbox-blinker">|</span>' };
      renderAIChatMessages();
    }
    aiChatMessages[msgIndex] = { role: 'ai', content: html };
    renderAIChatMessages();
  } catch (e) {
    aiChatMessages[msgIndex] = { role: 'ai', content: 'Error: Unable to get AI response.' };
    renderAIChatMessages();
  }
}
