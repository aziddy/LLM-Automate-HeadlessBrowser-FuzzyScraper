# 🤖 LLM Browser Automation Toolkit

A comprehensive browser automation toolkit powered by **Node.js**, **Playwright**, **Stagehand**, and **OpenAI** for intelligent web scraping, Google searches, and LinkedIn data collection.

## 🚀 Features

### 🔍 **Google Search Automation**
- Automated Google searches with configurable result limits
- AI-powered query generation for comprehensive research
- Deep content extraction from search result pages
- LLM-powered analysis and summarization of findings

### 👥 **LinkedIn Profile Scraping**
- Profile search and data extraction
- Company research capabilities
- Authenticated and non-authenticated scraping modes
- AI-powered profile data structuring and analysis

### 🎭 **Stagehand AI Automation**
- Natural language browser automation
- AI-powered web interaction using plain English commands
- Intelligent data extraction with custom schemas
- Flexible custom task automation

### 🧠 **LLM Integration**
- **OpenAI-Compatible APIs** - Works with OpenAI, local LLMs, and custom endpoints
- **Local LLM Support** - Compatible with Ollama, LM Studio, text-generation-webui
- **Custom Base URLs** - Point to any OpenAI-compatible server (e.g., `http://localhost:8531/v1`)
- **Model Management** - List, test, and compare available models
- **Automatic summarization** and insights generation
- **Email and phone number extraction**
- **Sentiment analysis and categorization**
- **Intelligent research query generation**

### 📊 **Smart Research Assistant**
- Multi-source research compilation
- Comprehensive research reports
- Competitive analysis
- Industry and company research workflows

## 📋 Prerequisites

- **Node.js** (v18 or higher)
- **npm** or **yarn**
- **OpenAI API Key** (required)
- **LinkedIn credentials** (optional, for authenticated scraping)

## 🛠️ Installation

1. **Clone the repository:**
```bash
git clone <repository-url>
cd LLM-Automate-HeadlessBrowser-FuzzyScraper
```

2. **Install dependencies:**
```bash
npm install
```

3. **Install Playwright browsers:**
```bash
npm run setup
```

4. **Configure environment:**
```bash
cp .env.example .env
```

Edit the `.env` file with your configuration:

**For OpenAI Official API:**
```env
OPENAI_API_KEY=your_openai_api_key_here
OPENAI_MODEL=gpt-4
OPENAI_BASE_URL=https://api.openai.com/v1
```

**For Local LLM Server (e.g., your localhost:8531):**
```env
OPENAI_API_KEY=not-needed-for-local
OPENAI_MODEL=your-model-name
OPENAI_BASE_URL=http://localhost:8531/v1
```

**Other Examples:**
```env
# LM Studio
OPENAI_BASE_URL=http://localhost:1234/v1

# Ollama
OPENAI_BASE_URL=http://localhost:11434/v1

# text-generation-webui
OPENAI_BASE_URL=http://localhost:5000/v1
```

## 🎯 Usage

### Interactive Mode (Recommended)

Start the interactive application:
```bash
npm start
```

This launches an interactive menu system where you can:
- 🔍 Perform Google searches
- 👥 Scrape LinkedIn profiles
- 🎭 Use AI-powered automation
- 🚀 Run smart research workflows
- 📊 Analyze collected data
- ⚙️ Configure settings

### Command Line Usage

#### Google Search Automation
```bash
# Single search
npm run google-search "AI startups 2024"

# Or directly with node
node src/scripts/google-search.js "machine learning jobs"
```

#### LinkedIn Profile Scraping
```bash
# Profile search
npm run linkedin-scraper "software engineer"

# Or directly with node
node src/scripts/linkedin-scraper.js "data scientist"
```

#### Stagehand AI Automation
```bash
# AI-powered Google search
npm run stagehand-demo google "renewable energy trends"

# AI-powered LinkedIn search
npm run stagehand-demo linkedin "product manager"

# Custom AI task
npm run stagehand-demo custom "navigate to example.com and extract contact information"
```

#### LLM Management
```bash
# Interactive LLM manager (test connections, list models, etc.)
npm run llm-manager

# Quick model test
npm run llm-manager
```

### Programmatic Usage

```javascript
import { GoogleSearchAutomator } from './src/scripts/google-search.js';
import { LinkedInScraper } from './src/scripts/linkedin-scraper.js';
import { StagehandAutomator } from './src/scripts/stagehand-demo.js';

// Google Search
const googleAutomator = new GoogleSearchAutomator();
const searchResults = await googleAutomator.search('AI startups', {
  maxResults: 10,
  processWithLLM: true,
  saveResults: true
});

// LinkedIn Scraping
const linkedinScraper = new LinkedInScraper();
const profiles = await linkedinScraper.searchProfiles('software engineer', {
  maxProfiles: 10,
  processWithLLM: true
});

// Stagehand AI Automation
const stagehandAutomator = new StagehandAutomator();
await stagehandAutomator.initialize();
const intelligentResults = await stagehandAutomator.intelligentGoogleSearch('tech trends 2024');
```

## 📁 Project Structure

```
LLM-Automate-HeadlessBrowser-FuzzyScraper/
├── src/
│   ├── config/
│   │   └── environment.js          # Configuration management
│   ├── utils/
│   │   ├── browser-manager.js      # Playwright browser management
│   │   └── llm-processor.js        # OpenAI integration
│   ├── scripts/
│   │   ├── google-search.js        # Google search automation
│   │   ├── linkedin-scraper.js     # LinkedIn scraping
│   │   └── stagehand-demo.js       # Stagehand AI automation
│   └── index.js                    # Main orchestrator
├── output/                         # Generated data files
├── .env.example                    # Environment template
├── package.json
└── README.md
```

## ⚙️ Configuration

### Environment Variables

| Variable            | Description                              | Default                     | Required |
| ------------------- | ---------------------------------------- | --------------------------- | -------- |
| `OPENAI_API_KEY`    | API key for LLM processing               | `not-needed-for-local`      | ⚡*       |
| `OPENAI_MODEL`      | Model name to use                        | `gpt-4`                     | ❌        |
| `OPENAI_BASE_URL`   | LLM API endpoint URL                     | `https://api.openai.com/v1` | ❌        |
| `BROWSER_TYPE`      | Browser type (chromium, firefox, webkit) | `chromium`                  | ❌        |
| `HEADLESS`          | Run browser in headless mode             | `true`                      | ❌        |
| `MAX_RESULTS`       | Maximum search results to fetch          | `10`                        | ❌        |
| `RATE_LIMIT_DELAY`  | Delay between requests (ms)              | `3000`                      | ❌        |
| `LINKEDIN_EMAIL`    | LinkedIn email for authentication        | -                           | ❌        |
| `LINKEDIN_PASSWORD` | LinkedIn password for authentication     | -                           | ❌        |
| `OUTPUT_DIR`        | Directory for output files               | `./output`                  | ❌        |
| `DEBUG`             | Enable debug mode                        | `false`                     | ❌        |
| `BLOCK_RESOURCES`   | Enable resource blocking for performance | `false`                     | ❌        |
| `LOAD_IMAGES`       | Load images (disable for faster loading) | `true`                      | ❌        |
| `HUMAN_BEHAVIOR`    | Enable human-like interactions           | `true`                      | ❌        |
| `STEALTH_MODE`      | Hide automation traces from websites     | `true`                      | ❌        |

⚡* _Required only when using OpenAI's official API. Local LLMs may not need an API key._

### Rendering Configuration

**Fixed CSS/JS Loading Issue!** 🎨

The toolkit now properly loads CSS and JavaScript by default to ensure web pages render correctly:

```env
# For proper page rendering (recommended)
BLOCK_RESOURCES=false
LOAD_IMAGES=true

# For faster loading (may break styling)
BLOCK_RESOURCES=true
LOAD_IMAGES=false
```

**Per-script rendering options:**
```javascript
// Full rendering (CSS, JS, images)
const page = await browserManager.newFullRenderPage();

// Fast mode (blocks images/media, keeps CSS/JS)
const page = await browserManager.newFastPage();

// Minimal mode (blocks everything possible)
const page = await browserManager.newMinimalPage();
```

### Anti-CAPTCHA Configuration

**Avoid Google CAPTCHAs with Human-like Behavior!** 🛡️

The toolkit now includes sophisticated anti-detection features:

```env
# Enable anti-detection features (recommended)
HUMAN_BEHAVIOR=true
STEALTH_MODE=true
HEADLESS=false  # Visible browsers are less likely to be detected
```

**Anti-CAPTCHA Features:**
- **🤖 Human-like Typing**: Random delays, occasional typos and corrections
- **🖱️ Realistic Mouse Movement**: Natural cursor paths and click offsets
- **📋 Real Browser Headers**: Latest Chrome user-agent and sec-ch-ua headers
- **🎭 Stealth Scripts**: Hide automation traces (`navigator.webdriver`, etc.)
- **⏰ Human Timing**: Random pauses that mimic human reading behavior
- **🔄 Behavioral Simulation**: Mouse movements, scrolling, and page interaction

**Usage:**
```javascript
// Human-like typing
await browserManager.humanType(page, 'input[name="q"]', 'search query');

// Human-like clicking
await browserManager.humanClick(page, 'button[type="submit"]');

// Simulate human behavior
await browserManager.simulateHumanBehavior(page);
```

### Local LLM Setup

The toolkit supports any OpenAI-compatible API endpoint:

#### Popular Local LLM Servers

| Server                    | Default URL                 | Setup Command             |
| ------------------------- | --------------------------- | ------------------------- |
| **LM Studio**             | `http://localhost:1234/v1`  | Download from lmstudio.ai |
| **Ollama**                | `http://localhost:11434/v1` | `ollama serve`            |
| **text-generation-webui** | `http://localhost:5000/v1`  | `python server.py --api`  |
| **Your Custom Server**    | `http://localhost:8531/v1`  | _(your setup)_            |

#### Quick Test Your Setup

```bash
# Test if your LLM server is running
curl http://localhost:8531/v1/models

# Use the built-in LLM manager
npm run llm-manager
```

#### Example .env for localhost:8531

```env
OPENAI_BASE_URL=http://localhost:8531/v1
OPENAI_MODEL=your-model-name
OPENAI_API_KEY=not-needed-for-local
```

### Browser Configuration

The toolkit supports multiple browsers:
- **Chromium** (default) - Best compatibility
- **Firefox** - Good for anti-detection
- **WebKit** - Lightweight option

## 📊 Output Files

All results are saved to the `output/` directory as JSON files:

- `google-search-*.json` - Google search results with LLM analysis
- `linkedin-profiles-*.json` - LinkedIn profile data
- `stagehand-*.json` - Stagehand automation results
- `research-report-*.json` - Comprehensive research reports
- `analysis-*.json` - Data analysis results

### Example Output Structure

```json
{
  "query": "AI startups 2024",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "total_results": 10,
  "results": [
    {
      "title": "Top AI Startups to Watch in 2024",
      "url": "https://example.com/ai-startups",
      "content": "Detailed content...",
      "position": 1
    }
  ],
  "processed_data": {
    "summary": "AI analysis summary...",
    "key_insights": ["Insight 1", "Insight 2"],
    "relevant_links": ["url1", "url2"]
  }
}
```

## 🔧 Advanced Features

### Smart Research Assistant

The Smart Research Assistant combines multiple automation tools:

1. **Generates research queries** using AI
2. **Executes Google searches** across multiple queries
3. **Performs LinkedIn searches** when relevant
4. **Compiles comprehensive reports** with LLM analysis
5. **Provides actionable insights** and recommendations

### Data Analysis

Built-in data analysis features:
- **Pattern recognition** in scraped data
- **Trend identification** across multiple searches
- **Contact information extraction**
- **Sentiment analysis** of content
- **Competitive intelligence** compilation

### Rate Limiting & Ethical Usage

- Built-in delays between requests
- Respects `robots.txt` where possible
- User-agent rotation
- Request throttling to prevent overloading servers

## 🚨 Important Notes

### Legal and Ethical Considerations

- **LinkedIn**: Be aware of LinkedIn's Terms of Service. Use responsibly and consider rate limits.
- **Google**: Respect Google's Terms of Service and robots.txt.
- **Rate Limiting**: Built-in delays help prevent being blocked.
- **Data Privacy**: Handle scraped data responsibly and in compliance with applicable laws.

### Limitations

- Some websites may have anti-bot protection
- LinkedIn scraping may require login for full functionality
- Rate limits may affect large-scale operations
- Results depend on website structure changes

## 🛟 Troubleshooting

### Common Issues

1. **OpenAI API errors**: Check your API key and billing status
2. **Browser launch failures**: Try different browser types or disable headless mode
3. **LinkedIn login issues**: Verify credentials or use without authentication
4. **Rate limiting**: Increase delays in configuration

### Debug Mode

Enable debug mode for detailed logging:
```env
DEBUG=true
VERBOSE=true
```

### Browser Issues

If you encounter browser issues:
```bash
# Reinstall browsers
npx playwright install

# Try different browser
BROWSER_TYPE=firefox npm start
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- **Playwright** team for the excellent browser automation framework
- **Stagehand** for AI-powered web automation
- **OpenAI** for powerful language model capabilities
- **Node.js** community for the ecosystem

## 📞 Support

If you encounter issues or have questions:

1. Check the troubleshooting section
2. Review the configuration options
3. Enable debug mode for detailed logs
4. Open an issue on GitHub

---

**Happy Automating! 🤖✨**
