const express = require('express');
const path = require('path');

const app = express();
const port = process.env.PORT || 3000;

const ollamaUrl = process.env.OLLAMA_URL || 'http://127.0.0.1:11434';
const modelName = process.env.OLLAMA_MODEL || 'hf.co/bartowski/Llama-3.2-1B-Instruct-GGUF:latest';

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.post('/api/chat', async (req, res) => {
  const { messages } = req.body;

  if (!Array.isArray(messages)) {
    return res.status(400).json({ error: 'messages must be an array' });
  }

  try {
    const response = await fetch(`${ollamaUrl}/v1/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: modelName,
        messages,
        temperature: 0.2
      })
    });

    const data = await response.json();

    if (!response.ok) {
      let errorMessage = 'Unknown error from Ollama';
      if (typeof data.error === 'string') {
        errorMessage = data.error;
      } else if (data.error?.message) {
        errorMessage = data.error.message;
      } else if (typeof data.error === 'object') {
        errorMessage = JSON.stringify(data.error);
      } else if (data.message) {
        errorMessage = data.message;
      }
      return res.status(response.status).json({ error: errorMessage });
    }

    const assistantMessage = data.choices?.[0]?.message?.content;
    if (!assistantMessage) {
      return res.status(500).json({ error: 'Invalid response from Ollama' });
    }

    res.json({ reply: assistantMessage });
  } catch (error) {
    console.error('Ollama request failed:', error);
    res.status(500).json({ error: 'Unable to connect to Ollama. Is ollama running?' });
  }
});

app.listen(port, () => {
  console.log(`Server listening on http://localhost:${port}`);
  console.log(`Using Ollama model: ${modelName}`);
});
