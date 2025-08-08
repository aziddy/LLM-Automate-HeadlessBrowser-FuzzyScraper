import { config } from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load environment variables
config({ path: join(__dirname, '../../.env') });

export const CONFIG = {
  // OpenAI Configuration
  OPENAI_API_KEY: process.env.OPENAI_API_KEY || 'sk-proj-localllocalllocalllocalllocalllocall',
  OPENAI_MODEL: process.env.OPENAI_MODEL || 'gpt-4',
  OPENAI_BASE_URL: process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1',
  
  // Browser Configuration
  BROWSER_TYPE: process.env.BROWSER_TYPE || 'chromium', // chromium, firefox, webkit
  HEADLESS: process.env.HEADLESS === 'false' ? false : true,
  BROWSER_TIMEOUT: parseInt(process.env.BROWSER_TIMEOUT) || 30000,
  
  // Scraping Configuration
  MAX_RESULTS: parseInt(process.env.MAX_RESULTS) || 4,
  DELAY_BETWEEN_REQUESTS: parseInt(process.env.DELAY_BETWEEN_REQUESTS) || 2000,
  
  // LinkedIn Configuration
  LINKEDIN_EMAIL: process.env.LINKEDIN_EMAIL || '',
  LINKEDIN_PASSWORD: process.env.LINKEDIN_PASSWORD || '',
  
  // Rate Limiting
  RATE_LIMIT_DELAY: parseInt(process.env.RATE_LIMIT_DELAY) || 3000,
  MAX_CONCURRENT_PAGES: parseInt(process.env.MAX_CONCURRENT_PAGES) || 3,
  
  // Output Configuration
  OUTPUT_DIR: process.env.OUTPUT_DIR || './output',
  SAVE_SCREENSHOTS: process.env.SAVE_SCREENSHOTS === 'true',
  
  // Debug Configuration
  DEBUG: process.env.DEBUG === 'true',
  VERBOSE: process.env.VERBOSE === 'true',
  
  // Performance Configuration
  BLOCK_RESOURCES: process.env.BLOCK_RESOURCES === 'true',
  LOAD_IMAGES: process.env.LOAD_IMAGES !== 'false',
  
  // Anti-Detection Configuration
  HUMAN_BEHAVIOR: process.env.HUMAN_BEHAVIOR !== 'false',
  STEALTH_MODE: process.env.STEALTH_MODE !== 'false',

  // Stagehand Configuration
  STAGEHAND_USE_BROWSERBASE: process.env.STAGEHAND_USE_BROWSERBASE === 'true',
  BROWSERBASE_API_KEY: process.env.BROWSERBASE_API_KEY || '',
  BROWSERBASE_PROJECT_ID: process.env.BROWSERBASE_PROJECT_ID || '',
  STAGEHAND_SERVER_URL: process.env.STAGEHAND_SERVER_URL || ''
};

export const validateConfig = () => {
  const errors = [];
  
  // Only require API key if using OpenAI's official API
  if (!CONFIG.OPENAI_API_KEY && CONFIG.OPENAI_BASE_URL.includes('api.openai.com')) {
    errors.push('OPENAI_API_KEY is required for OpenAI API');
  }
  
  if (!CONFIG.LINKEDIN_EMAIL || !CONFIG.LINKEDIN_PASSWORD) {
    console.warn('LinkedIn credentials not provided - LinkedIn scraping will be limited');
  }
  
  if (errors.length > 0) {
    throw new Error(`Configuration errors: ${errors.join(', ')}`);
  }
  
  return true;
};
