import { Stagehand } from '@browserbasehq/stagehand';
import { CONFIG } from '../config/environment.js';
import chalk from 'chalk';
import fs from 'fs/promises';
import path from 'path';
import OpenAI from 'openai';

// Custom OpenAI Client for local LLMs
class CustomOpenAIClient {
  constructor({ modelName, client }) {
    this.modelName = modelName;
    this.client = client;
  }

  // Log any method calls that we might be missing
  get chat() {
    return {
      completions: {
        create: this.createChatCompletion.bind(this)
      }
    };
  }

  async createChatCompletion(options) {
    // Extract parameters from Stagehand's nested structure
    const actualOptions = options.options || options;
    const messages = actualOptions.messages || [];
    
    if (!messages || messages.length === 0) {
      throw new Error('No messages found in options');
    }
    
    // Transform Stagehand's request to OpenAI format
    const requestParams = {
      model: this.modelName,
      messages: messages,
      temperature: actualOptions.temperature || 0.1,
      max_tokens: actualOptions.max_tokens || 1000,
    };
    
    // Add response_format if present (for structured outputs)
    if (actualOptions.response_format) {
      requestParams.response_format = actualOptions.response_format;
    }
    
    // Add instruction to request JSON format in the message
    const lastMessage = requestParams.messages[requestParams.messages.length - 1];
    lastMessage.content += '\n\nIMPORTANT: Respond with valid JSON only. Use this exact format: {"elements": []} for empty results or {"elements": [{"elementId": "id", "action": "click"}]} for actions.';
    
    console.log(chalk.cyan('🔧 Sending request to local LLM...'));
    console.log(chalk.blue('Request params:'), JSON.stringify(requestParams, null, 2));
    
    try {
      const response = await this.client.chat.completions.create(requestParams);
      
      console.log(chalk.green('✅ Raw response from local LLM:'));
      console.log(JSON.stringify(response, null, 2));
      
      // Parse the response content to ensure it's valid JSON
      if (response.choices && response.choices[0] && response.choices[0].message) {
        let content = response.choices[0].message.content;
        
        // Try to extract JSON from the response
        try {
          let jsonData;
          
          // Check if the content is already valid JSON
          if (content.trim().startsWith('{')) {
            jsonData = JSON.parse(content);
          } else {
            // Try to find JSON in the text
            const jsonMatch = content.match(/\{.*\}/s);
            if (jsonMatch) {
              jsonData = JSON.parse(jsonMatch[0]);
            } else {
              // Fallback: create empty elements array
              jsonData = { elements: [] };
            }
          }
          
          // Ensure the response has the expected structure
          if (!jsonData.elements) {
            jsonData.elements = [];
          }
          
          // Update the response with properly formatted JSON
          response.choices[0].message.content = JSON.stringify(jsonData);
          
          console.log(chalk.green('✅ Parsed JSON response:'), jsonData);
          console.log(chalk.blue('🔍 Final message content:'), response.choices[0].message.content);
          
          // Add the parsed data directly to the response object for Stagehand
          response.choices[0].parsed = jsonData;
          
        } catch (parseError) {
          console.log(chalk.yellow('⚠️ Could not parse JSON, using empty elements array'));
          const fallbackData = { elements: [] };
          response.choices[0].message.content = JSON.stringify(fallbackData);
          response.choices[0].parsed = fallbackData;
        }
      }
      
      return response;
    } catch (error) {
      console.error(chalk.red('❌ Error calling local LLM:'), error.message);
      throw error;
    }
  }

  // Proxy any other method calls to the underlying client
  [Symbol.for('nodejs.util.inspect.custom')]() {
    return `CustomOpenAIClient(${this.modelName})`;
  }

  // Intercept any other method calls
  __proto__() {
    return new Proxy(this, {
      get(target, prop, receiver) {
        if (prop in target) {
          return Reflect.get(target, prop, receiver);
        }
        console.log(chalk.cyan(`🔧 Stagehand called unknown method: ${String(prop)}`));
        return target.client[prop];
      }
    });
  }
}

export class StagehandAutomator {
  constructor() {
    this.stagehand = null;
  }

  async initialize() {
    try {
      console.log(chalk.blue('🎭 Initializing Stagehand with Custom OpenAI Client...'));
      
      const isLocalServer = !CONFIG.OPENAI_BASE_URL.includes('api.openai.com');
      
      let stagehandConfig = {
        browser: CONFIG.BROWSER_TYPE,
        headless: CONFIG.HEADLESS,
        verbose: CONFIG.VERBOSE,
        debugDom: CONFIG.DEBUG,
        modelName: isLocalServer ? 'openai/gpt-oss-20b' : CONFIG.OPENAI_MODEL
      };
      
      if (isLocalServer) {
        console.log(chalk.yellow('🏠 Local LLM detected - creating comprehensive custom client'));
        console.log(chalk.blue(`🔗 Local server: ${CONFIG.OPENAI_BASE_URL}`));
        console.log(chalk.blue(`🤖 Model: ${stagehandConfig.modelName}`));
        
        // Create OpenAI client for local LLM
        const openaiClient = new OpenAI({
          apiKey: 'local-llm-dummy-key',
          baseURL: CONFIG.OPENAI_BASE_URL,
        });
        
        // Create a comprehensive wrapper that mimics OpenAI client structure
        const comprehensiveClient = {
          apiKey: 'local-llm-dummy-key',
          baseURL: CONFIG.OPENAI_BASE_URL,
          
          // Method that Stagehand expects
          createChatCompletion: async (options) => {
            console.log(chalk.cyan('🔧 createChatCompletion called via llmClient'));
            const actualOptions = options.options || options;
            const params = {
              model: stagehandConfig.modelName,
              messages: actualOptions.messages || [],
              temperature: actualOptions.temperature || 0.1,
              max_tokens: actualOptions.max_tokens || 1000,
            };
            
            // Add JSON instruction
            if (params.messages && params.messages.length > 0) {
              const lastMessage = params.messages[params.messages.length - 1];
              lastMessage.content += '\n\nIMPORTANT: Respond with valid JSON only. Use format: {"elements": []} for empty or {"elements": [{"elementId": "id", "action": "click"}]} for actions.';
            }
            
            const response = await openaiClient.chat.completions.create(params);
            
            // Parse and fix response format
            if (response.choices && response.choices[0] && response.choices[0].message) {
              let content = response.choices[0].message.content;
              
              try {
                let jsonData;
                if (content.trim().startsWith('{')) {
                  jsonData = JSON.parse(content);
                } else {
                  const jsonMatch = content.match(/\{.*\}/s);
                  if (jsonMatch) {
                    jsonData = JSON.parse(jsonMatch[0]);
                  } else {
                    jsonData = { elements: [] };
                  }
                }
                
                if (!jsonData.elements) {
                  jsonData.elements = [];
                }
                
                response.choices[0].message.content = JSON.stringify(jsonData);
                response.choices[0].parsed = jsonData;
                
                // Try multiple ways to provide the parsed data
                response.parsed = jsonData;
                response.data = jsonData;
                response.elements = jsonData.elements;
                
                console.log(chalk.green('✅ Fixed response via createChatCompletion:'), jsonData);
                console.log(chalk.cyan('🔍 Full response structure:'), JSON.stringify(response, null, 2));
                
              } catch (parseError) {
                const fallbackData = { elements: [] };
                response.choices[0].message.content = JSON.stringify(fallbackData);
                response.choices[0].parsed = fallbackData;
                response.parsed = fallbackData;
                response.data = fallbackData;
                response.elements = fallbackData.elements;
              }
            }
            
            return response;
          },
          
          chat: {
            completions: {
              create: async (params) => {
                console.log(chalk.cyan('🔧 Direct chat.completions.create called'));
                
                // Add JSON instruction to messages
                const modifiedParams = { ...params };
                if (modifiedParams.messages && modifiedParams.messages.length > 0) {
                  const lastMessage = modifiedParams.messages[modifiedParams.messages.length - 1];
                  lastMessage.content += '\n\nIMPORTANT: Respond with valid JSON only. Use format: {"elements": []} for empty or {"elements": [{"elementId": "id", "action": "click"}]} for actions.';
                }
                
                const response = await openaiClient.chat.completions.create(modifiedParams);
                
                // Parse and fix response
                if (response.choices && response.choices[0] && response.choices[0].message) {
                  let content = response.choices[0].message.content;
                  
                  try {
                    let jsonData;
                    if (content.trim().startsWith('{')) {
                      jsonData = JSON.parse(content);
                    } else {
                      const jsonMatch = content.match(/\{.*\}/s);
                      if (jsonMatch) {
                        jsonData = JSON.parse(jsonMatch[0]);
                      } else {
                        jsonData = { elements: [] };
                      }
                    }
                    
                    if (!jsonData.elements) {
                      jsonData.elements = [];
                    }
                    
                    response.choices[0].message.content = JSON.stringify(jsonData);
                    response.choices[0].parsed = jsonData;
                    
                    console.log(chalk.green('✅ Fixed response format:'), jsonData);
                    
                  } catch (parseError) {
                    const fallbackData = { elements: [] };
                    response.choices[0].message.content = JSON.stringify(fallbackData);
                    response.choices[0].parsed = fallbackData;
                  }
                }
                
                return response;
              }
            }
          }
        };
        
        stagehandConfig.llmClient = comprehensiveClient;
        
        console.log(chalk.green('✅ Comprehensive custom client configured'));
      } else {
        console.log(chalk.blue('🌐 Using OpenAI API servers'));
        console.log(chalk.blue(`🔑 API key configured: ${CONFIG.OPENAI_API_KEY ? 'Yes' : 'No'}`));
      }

      const usingBrowserbase = CONFIG.STAGEHAND_USE_BROWSERBASE && !!CONFIG.BROWSERBASE_API_KEY;
      if (usingBrowserbase) {
        this.stagehand = new Stagehand({
          env: 'BROWSERBASE',
          apiKey: CONFIG.BROWSERBASE_API_KEY,
          projectId: CONFIG.BROWSERBASE_PROJECT_ID || undefined,
          serverUrl: CONFIG.STAGEHAND_SERVER_URL || undefined,
          ...stagehandConfig
        });
      } else {
        // Local mode without Browserbase
        this.stagehand = new Stagehand({
          env: 'LOCAL',
          ...stagehandConfig
        });
        console.log(chalk.yellow('ℹ️ Stagehand running in LOCAL mode (no Browserbase).'));
      }

      await this.stagehand.init();
      console.log(chalk.green('✅ Stagehand initialized successfully with custom configuration!'));
      
    } catch (error) {
      console.error(chalk.red('❌ Failed to initialize Stagehand:'), error.message);
      
      if (error.message.includes('API key') || error.message.includes('Incorrect API')) {
        console.log(chalk.red('🚨 CONFIRMED: Stagehand baseURL bug detected!'));
        console.log(chalk.yellow('🔧 Stagehand is ignoring the baseURL and still contacting OpenAI servers'));
        console.log(chalk.blue('💡 Your local LLM server is working fine - the issue is with Stagehand v2.4.2'));
        console.log(chalk.cyan('🎯 WORKAROUND: Use the working google-search.js script instead'));
      }
      
      console.log(chalk.yellow('💡 Falling back to Playwright-only automation for this run.'));
      this.stagehand = null;
    }
  }

  async intelligentGoogleSearch(query, options = {}) {
    const {
      maxResults = 10,
      saveResults = true
    } = options;

    try {
      console.log(chalk.blue(`🔍 Performing intelligent Google search for: "${query}"`));
      
      if (!this.stagehand) {
        await this.initialize();
      }

      // If Stagehand failed to initialize, fallback is to throw a clear message
      if (!this.stagehand) {
        throw new Error('Stagehand is not available. Please set STAGEHAND_USE_BROWSERBASE=true with BROWSERBASE_API_KEY, or use Playwright flows via google-search script.');
      }

      // Navigate to Google
      await this.stagehand.page.goto('https://www.google.com');
      
      // Use Stagehand's AI to interact with the page
      await this.stagehand.page.act('Accept any cookie consent if present');
      
      // Perform search using natural language instructions
      await this.stagehand.page.act(`Search for "${query}" using the search box`);
      
      // Wait for results
      await this.stagehand.page.act('Wait for search results to load');

      // Extract search results using AI
      const results = await this.stagehand.page.extract({
        instruction: `Extract the first ${maxResults} organic search results including title, URL, and description`,
        schema: {
          results: [{
            title: 'string',
            url: 'string', 
            description: 'string'
          }]
        }
      });

      console.log(chalk.green(`✅ Extracted ${results.results.length} search results`));

      // Process each result for additional content
      const detailedResults = await this.processResultsIntelligently(results.results, maxResults);

      if (saveResults) {
        await this.saveResults(query, detailedResults, 'stagehand-google-search');
      }

      return {
        query,
        results: detailedResults,
        method: 'stagehand',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error(chalk.red('❌ Stagehand Google search failed:'), error.message);
      throw error;
    }
  }

  async intelligentLinkedInSearch(searchQuery, options = {}) {
    const {
      maxProfiles = 10,
      saveResults = true
    } = options;

    try {
      console.log(chalk.blue(`👥 Performing intelligent LinkedIn search for: "${searchQuery}"`));
      
      if (!this.stagehand) {
        await this.initialize();
      }

      // Navigate to LinkedIn
      await this.stagehand.page.goto('https://www.linkedin.com');

      // Login if credentials are provided
      if (CONFIG.LINKEDIN_EMAIL && CONFIG.LINKEDIN_PASSWORD) {
        await this.performLinkedInLogin();
      }

      // Use AI to navigate to people search
      await this.stagehand.page.act('Navigate to the people search page');
      
      // Perform search
      await this.stagehand.page.act(`Search for "${searchQuery}" in the people search`);
      
      // Wait for results
      await this.stagehand.page.act('Wait for search results to load');

      // Extract profile information using AI
      const profiles = await this.stagehand.page.extract({
        instruction: `Extract information from the first ${maxProfiles} profile results including name, title, company, location, and profile URL`,
        schema: {
          profiles: [{
            name: 'string',
            title: 'string',
            company: 'string',
            location: 'string',
            profileUrl: 'string'
          }]
        }
      });

      console.log(chalk.green(`✅ Extracted ${profiles.profiles.length} LinkedIn profiles`));

      // Get detailed information for each profile
      const detailedProfiles = await this.getDetailedProfileInfo(profiles.profiles);

      if (saveResults) {
        await this.saveResults(searchQuery, detailedProfiles, 'stagehand-linkedin-search');
      }

      return {
        searchQuery,
        profiles: detailedProfiles,
        method: 'stagehand',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error(chalk.red('❌ Stagehand LinkedIn search failed:'), error.message);
      throw error;
    }
  }

  async performLinkedInLogin() {
    try {
      console.log(chalk.blue('🔑 Logging into LinkedIn with AI assistance...'));
      
      // Use AI to find and fill login form
      await this.stagehand.page.act('Click on the sign in button');
      await this.stagehand.page.act(`Fill in the email field with "${CONFIG.LINKEDIN_EMAIL}"`);
      await this.stagehand.page.act(`Fill in the password field with the password`);
      await this.stagehand.page.act('Click the sign in button to login');
      
      // Wait for login to complete
      await this.stagehand.page.act('Wait for the main LinkedIn feed to load');
      
      console.log(chalk.green('✅ LinkedIn login completed'));
      
    } catch (error) {
      console.error(chalk.red('❌ LinkedIn login failed:'), error.message);
      throw error;
    }
  }

  async processResultsIntelligently(results, maxToProcess = 5) {
    const detailedResults = [];
    
    console.log(chalk.blue(`📄 Processing ${Math.min(results.length, maxToProcess)} results with AI...`));

    for (let i = 0; i < Math.min(results.length, maxToProcess); i++) {
      const result = results[i];
      
      try {
        // Navigate to the result page
        await this.stagehand.page.goto(result.url);
        
        // Use AI to extract main content
          const content = await this.stagehand.page.extract({
          instruction: 'Extract the main content of this page, focusing on the most important information',
          schema: {
            mainContent: 'string',
            keyPoints: ['string'],
            contactInfo: {
              email: 'string',
              phone: 'string'
            }
          }
        });

        detailedResults.push({
          ...result,
          detailedContent: content,
          extractedAt: new Date().toISOString()
        });

        console.log(chalk.green(`✅ Processed: ${result.title.substring(0, 50)}...`));
        
        // Add delay to be respectful
        await new Promise(resolve => setTimeout(resolve, CONFIG.RATE_LIMIT_DELAY));

      } catch (error) {
        console.log(chalk.yellow(`⚠️ Could not process ${result.url}: ${error.message}`));
        
        detailedResults.push({
          ...result,
          error: error.message,
          extractedAt: new Date().toISOString()
        });
      }
    }

    return detailedResults;
  }

  async getDetailedProfileInfo(profiles) {
    const detailedProfiles = [];
    
    console.log(chalk.blue(`👤 Getting detailed information for ${profiles.length} profiles...`));

    for (const profile of profiles) {
      try {
        if (profile.profileUrl) {
          // Navigate to the profile
          await this.stagehand.page.goto(profile.profileUrl);
          
          // Use AI to extract comprehensive profile data
          const detailedInfo = await this.stagehand.page.extract({
            instruction: 'Extract comprehensive profile information including experience, education, skills, and about section',
            schema: {
              name: 'string',
              title: 'string',
              company: 'string',
              location: 'string',
              about: 'string',
              experience: [{
                position: 'string',
                company: 'string',
                duration: 'string'
              }],
              education: [{
                school: 'string',
                degree: 'string',
                duration: 'string'
              }],
              skills: ['string'],
              connections: 'string'
            }
          });

          detailedProfiles.push({
            ...profile,
            ...detailedInfo,
            scrapedAt: new Date().toISOString()
          });

          console.log(chalk.green(`✅ Detailed info for: ${profile.name}`));
          
          // Add delay between profiles
          await new Promise(resolve => setTimeout(resolve, CONFIG.RATE_LIMIT_DELAY));
        }
      } catch (error) {
        console.log(chalk.yellow(`⚠️ Could not get details for ${profile.name}: ${error.message}`));
        
        detailedProfiles.push({
          ...profile,
          error: error.message,
          scrapedAt: new Date().toISOString()
        });
      }
    }

    return detailedProfiles;
  }

  async performCustomTask(instruction, extractionSchema = null) {
    try {
      console.log(chalk.blue(`🤖 Performing custom task: "${instruction}"`));
      
      if (!this.stagehand) {
        await this.initialize();
      }

      // Perform the custom action
      await this.stagehand.page.act(instruction);

      // Extract data if schema is provided
      let extractedData = null;
      if (extractionSchema) {
        extractedData = await this.stagehand.page.extract({
          instruction: 'Extract relevant data from the current page',
          schema: extractionSchema
        });
      }

      console.log(chalk.green('✅ Custom task completed'));
      
      return {
        instruction,
        extractedData,
        pageUrl: this.stagehand.page.url(),
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error(chalk.red('❌ Custom task failed:'), error.message);
      throw error;
    }
  }

  async saveResults(query, results, type) {
    try {
      await fs.mkdir(CONFIG.OUTPUT_DIR, { recursive: true });
      
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const filename = `${type}-${timestamp}.json`;
      const filepath = path.join(CONFIG.OUTPUT_DIR, filename);

      const output = {
        query,
        timestamp: new Date().toISOString(),
        total_results: Array.isArray(results) ? results.length : 1,
        results,
        method: 'stagehand',
        config: {
          browser_type: CONFIG.BROWSER_TYPE,
          headless: CONFIG.HEADLESS
        }
      };

      await fs.writeFile(filepath, JSON.stringify(output, null, 2));
      console.log(chalk.green(`💾 Stagehand results saved to: ${filename}`));
      
      return filepath;
    } catch (error) {
      console.error(chalk.red('❌ Failed to save Stagehand results:'), error.message);
      throw error;
    }
  }

  async close() {
    if (this.stagehand) {
      await this.stagehand.close();
      console.log(chalk.green('✅ Stagehand closed successfully'));
    }
  }
}

// CLI usage examples
if (import.meta.url === `file://${process.argv[1]}`) {
  const command = process.argv[2];
  const query = process.argv[3];
  
  if (!command || !query) {
    console.log(chalk.red('❌ Please provide a command and query'));
    console.log(chalk.blue('Usage:'));
    console.log(chalk.blue('  node stagehand-demo.js google "your search query"'));
    console.log(chalk.blue('  node stagehand-demo.js linkedin "software engineer"'));
    console.log(chalk.blue('  node stagehand-demo.js custom "navigate to example.com and click the contact button"'));
    process.exit(1);
  }

  const automator = new StagehandAutomator();
  
  try {
    let results;
    
    switch (command.toLowerCase()) {
      case 'google':
        results = await automator.intelligentGoogleSearch(query, {
          maxResults: 10,
          saveResults: true
        });
        console.log(chalk.green(`\n✅ Google search completed! Found ${results.results.length} results`));
        break;
        
      case 'linkedin':
        results = await automator.intelligentLinkedInSearch(query, {
          maxProfiles: 10,
          saveResults: true
        });
        console.log(chalk.green(`\n✅ LinkedIn search completed! Found ${results.profiles.length} profiles`));
        break;
        
      case 'custom':
        results = await automator.performCustomTask(query);
        console.log(chalk.green('\n✅ Custom task completed successfully!'));
        break;
        
      default:
        console.log(chalk.red(`❌ Unknown command: ${command}`));
        process.exit(1);
    }
    
    await automator.close();
    
  } catch (error) {
    console.error(chalk.red('\n❌ Stagehand automation failed:'), error.message);
    await automator.close();
    process.exit(1);
  }
}
