# Local LLM Setup Guide

This guide helps you configure the browser automation toolkit to work with your local LLM server running on `http://localhost:8531/v1`.

## Quick Setup

### 1. Create Environment Configuration

Create a `.env` file in the project root:

```bash
cp .env.example .env
```

### 2. Configure for Your Local Server

Edit `.env` with these settings:

```env
# Local LLM Configuration
OPENAI_BASE_URL=http://localhost:8531/v1
OPENAI_MODEL=your-model-name
OPENAI_API_KEY=not-needed-for-local

# Browser Configuration
BROWSER_TYPE=chromium
HEADLESS=true

# Scraping Configuration
MAX_RESULTS=10
RATE_LIMIT_DELAY=3000

# Output
OUTPUT_DIR=./output
DEBUG=false
```

### 3. Test Your Setup

```bash
# Test if your LLM server is running
curl http://localhost:8531/v1/models

# Use the built-in LLM manager
npm run llm-manager

# Or test connection directly
node -e "
import { LLMProcessor } from './src/utils/llm-processor.js';
const llm = new LLMProcessor();
llm.testConnection().catch(console.error);
"
```

### 4. Find Available Models

```bash
# Run the LLM manager and choose "List Available Models"
npm run llm-manager
```

This will show all models available on your server. Update your `OPENAI_MODEL` setting with one of these model names.

### 5. Start Using the Toolkit

```bash
# Interactive mode
npm start

# Direct usage
npm run google-search "AI news"
npm run linkedin-scraper "software engineer"
```

## Troubleshooting

### Connection Issues

If you get connection errors:

1. **Check if server is running:**
   ```bash
   curl http://localhost:8531/v1/models
   ```

2. **Verify the port:** Make sure your LLM server is actually running on port 8531

3. **Check the API path:** Some servers use different paths like `/api/v1` instead of `/v1`

### Model Not Found

If you get "model not found" errors:

1. **List available models:**
   ```bash
   npm run llm-manager
   # Choose "List Available Models"
   ```

2. **Update your .env file** with the correct model name

### API Key Issues

For local servers, you usually don't need an API key. Set:
```env
OPENAI_API_KEY=not-needed-for-local
```

If your server requires authentication, use the actual key.

## Common Local LLM Servers

| Server                    | Default URL                 | Notes                        |
| ------------------------- | --------------------------- | ---------------------------- |
| **Your Server**           | `http://localhost:8531/v1`  | Your custom setup            |
| **LM Studio**             | `http://localhost:1234/v1`  | Popular GUI for local models |
| **Ollama**                | `http://localhost:11434/v1` | Command-line model server    |
| **text-generation-webui** | `http://localhost:5000/v1`  | Gradio-based web interface   |

## Example Usage

Once configured, you can use all the automation features:

```javascript
// The toolkit will automatically use your local LLM
import { GoogleSearchAutomator } from './src/scripts/google-search.js';

const automator = new GoogleSearchAutomator();
const results = await automator.search('AI news', {
  maxResults: 5,
  processWithLLM: true  // This will use your local LLM
});
```

## Performance Tips

1. **Model Selection:** Choose models appropriate for your hardware
2. **Parallel Requests:** Adjust `MAX_CONCURRENT_PAGES` based on your server capacity
3. **Timeouts:** Increase `BROWSER_TIMEOUT` if your local model is slow
4. **Rate Limiting:** Adjust `RATE_LIMIT_DELAY` to prevent overwhelming your server

## Support

If you encounter issues:

1. Run `npm run llm-manager` to test your connection
2. Check the debug output by setting `DEBUG=true` in your `.env`
3. Verify your LLM server logs for error messages
4. Ensure your server supports the OpenAI-compatible API format
