# Ollama Chat App

A minimal AI chat web app that uses an Ollama model backend.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start Ollama and make sure your model is available.
   Example:
   ```bash
   ollama serve
   ```

3. Run the app:
   ```bash
   npm start
   ```

4. Open `http://localhost:3000`

## Configuration

- `OLLAMA_URL`: optional backend URL, default is `http://127.0.0.1:11434`
- `OLLAMA_MODEL`: optional model name, default is `llama2`

Example:
```bash
OLLAMA_MODEL=your-model-name npm start
```

## How it works

- Frontend sends chat history to `/api/chat`
- Backend forwards the history to Ollama's OpenAI-style chat completions endpoint
- Response is returned and displayed in the chat UI
