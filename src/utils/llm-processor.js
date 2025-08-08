import OpenAI from 'openai';
import { CONFIG } from '../config/environment.js';
import chalk from 'chalk';

export class LLMProcessor {
  constructor() {
    this.openai = new OpenAI({
      apiKey: CONFIG.OPENAI_API_KEY,
      baseURL: CONFIG.OPENAI_BASE_URL
    });
    this.availableModels = null;
  }

  async processSearchResults(results, query, options = {}) {
    try {
      const {
        extractEmails = false,
        extractPhones = false,
        summarize = true,
        categorize = false,
        sentiment = false
      } = options;

      const prompt = this.buildProcessingPrompt(results, query, options);
      
      console.log(chalk.blue('🤖 Processing results with LLM...'));
      
      const response = await this.openai.chat.completions.create({
        model: CONFIG.OPENAI_MODEL,
        messages: [
          {
            role: "system",
            content: "You are an expert data analyst and information extraction specialist. Analyze the provided search results and extract relevant information as requested."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        temperature: 0.3,
        max_tokens: 2000
      });

      const processedData = this.parseResponse(response.choices[0].message.content);
      console.log(chalk.green('✅ LLM processing completed'));
      
      return processedData;
    } catch (error) {
      console.error(chalk.red('❌ LLM processing failed:'), error.message);
      throw error;
    }
  }

  buildProcessingPrompt(results, query, options) {
    let prompt = `Analyze the following search results for the query: "${query}"\n\n`;
    
    // Add search results
    results.forEach((result, index) => {
      prompt += `Result ${index + 1}:\n`;
      prompt += `Title: ${result.title}\n`;
      prompt += `URL: ${result.url}\n`;
      prompt += `Content: ${result.content}\n`;
      prompt += `---\n`;
    });

    prompt += '\nPlease provide a structured analysis with the following:\n';

    if (options.summarize) {
      prompt += '1. SUMMARY: A concise summary of the key findings\n';
    }

    if (options.extractEmails) {
      prompt += '2. EMAILS: Extract all email addresses found\n';
    }

    if (options.extractPhones) {
      prompt += '3. PHONE_NUMBERS: Extract all phone numbers found\n';
    }

    if (options.categorize) {
      prompt += '4. CATEGORIES: Categorize the results by topic/industry\n';
    }

    if (options.sentiment) {
      prompt += '5. SENTIMENT: Analyze the overall sentiment of the content\n';
    }

    prompt += '6. KEY_INSIGHTS: List the most important insights or findings\n';
    prompt += '7. RELEVANT_LINKS: List the most relevant URLs for follow-up\n';
    
    prompt += '\nFormat your response as JSON with the above sections as keys.';

    return prompt;
  }

  parseResponse(response) {
    try {
      // Try to parse as JSON first
      return JSON.parse(response);
    } catch (error) {
      // If JSON parsing fails, return structured text
      console.warn(chalk.yellow('⚠️ Could not parse LLM response as JSON, returning raw text'));
      return {
        raw_response: response,
        summary: this.extractSection(response, 'SUMMARY'),
        key_insights: this.extractSection(response, 'KEY_INSIGHTS'),
        relevant_links: this.extractSection(response, 'RELEVANT_LINKS')
      };
    }
  }

  extractSection(text, sectionName) {
    const regex = new RegExp(`${sectionName}:(.*?)(?=\\n\\d+\\.|$)`, 'is');
    const match = text.match(regex);
    return match ? match[1].trim() : '';
  }

  async generateSearchQueries(topic, count = 5) {
    try {
      console.log(chalk.blue('🤖 Generating search queries...'));
      
      const response = await this.openai.chat.completions.create({
        model: CONFIG.OPENAI_MODEL,
        messages: [
          {
            role: "system",
            content: "You are an expert search query generator. Create diverse, effective search queries for the given topic."
          },
          {
            role: "user",
            content: `Generate ${count} diverse and effective Google search queries for researching: "${topic}"\n\nQueries should be:\n- Specific and targeted\n- Use different angles/perspectives\n- Include relevant keywords\n- Be optimized for finding comprehensive information\n\nReturn only the queries, one per line.`
          }
        ],
        temperature: 0.7,
        max_tokens: 500
      });

      const queries = response.choices[0].message.content
        .split('\n')
        .filter(line => line.trim())
        .map(line => line.replace(/^\d+\.\s*/, '').trim())
        .slice(0, count);

      console.log(chalk.green(`✅ Generated ${queries.length} search queries`));
      return queries;
    } catch (error) {
      console.error(chalk.red('❌ Failed to generate search queries:'), error.message);
      throw error;
    }
  }

  async extractLinkedInProfile(profileData) {
    try {
      console.log(chalk.blue('🤖 Extracting LinkedIn profile data...'));
      
      const response = await this.openai.chat.completions.create({
        model: CONFIG.OPENAI_MODEL,
        messages: [
          {
            role: "system",
            content: "You are an expert at extracting and structuring professional profile information from LinkedIn data."
          },
          {
            role: "user",
            content: `Extract and structure the following LinkedIn profile information:\n\n${profileData}\n\nReturn a JSON object with the following structure:\n{\n  "name": "",\n  "title": "",\n  "company": "",\n  "location": "",\n  "experience": [],\n  "education": [],\n  "skills": [],\n  "contact_info": {},\n  "summary": ""\n}`
          }
        ],
        temperature: 0.2,
        max_tokens: 1000
      });

      const structuredProfile = JSON.parse(response.choices[0].message.content);
      console.log(chalk.green('✅ LinkedIn profile extracted'));
      
      return structuredProfile;
    } catch (error) {
      console.error(chalk.red('❌ Failed to extract LinkedIn profile:'), error.message);
      throw error;
    }
  }

  async analyzeCompetitors(companyData) {
    try {
      console.log(chalk.blue('🤖 Analyzing competitor data...'));
      
      const response = await this.openai.chat.completions.create({
        model: CONFIG.OPENAI_MODEL,
        messages: [
          {
            role: "system",
            content: "You are a business intelligence analyst specializing in competitive analysis."
          },
          {
            role: "user",
            content: `Analyze the following company/competitor data and provide insights:\n\n${JSON.stringify(companyData, null, 2)}\n\nProvide analysis on:\n1. Market positioning\n2. Key strengths and weaknesses\n3. Competitive advantages\n4. Potential opportunities\n5. Threats and risks\n\nReturn structured JSON with these sections.`
          }
        ],
        temperature: 0.4,
        max_tokens: 1500
      });

      const analysis = JSON.parse(response.choices[0].message.content);
      console.log(chalk.green('✅ Competitor analysis completed'));
      
      return analysis;
    } catch (error) {
      console.error(chalk.red('❌ Failed to analyze competitors:'), error.message);
      throw error;
    }
  }

  async getAvailableModels() {
    try {
      console.log(chalk.blue('🤖 Fetching available models...'));
      
      const response = await this.openai.models.list();
      this.availableModels = response.data;
      
      console.log(chalk.green(`✅ Found ${this.availableModels.length} available models`));
      return this.availableModels;
    } catch (error) {
      console.error(chalk.red('❌ Failed to fetch models:'), error.message);
      throw error;
    }
  }

  async listAvailableModels() {
    try {
      if (!this.availableModels) {
        await this.getAvailableModels();
      }

      console.log(chalk.blue('\n📋 Available Models:'));
      console.log(chalk.blue('━'.repeat(50)));
      
      if (this.availableModels && this.availableModels.length > 0) {
        this.availableModels.forEach((model, index) => {
          console.log(chalk.gray(`${index + 1}. ${model.id}`));
          if (model.description) {
            console.log(chalk.gray(`   Description: ${model.description}`));
          }
          if (model.owned_by) {
            console.log(chalk.gray(`   Owner: ${model.owned_by}`));
          }
        });
      } else {
        console.log(chalk.yellow('No models found'));
      }
      
      console.log(chalk.blue('━'.repeat(50)));
      console.log(chalk.gray(`Current model: ${CONFIG.OPENAI_MODEL}`));
      console.log(chalk.gray(`Base URL: ${CONFIG.OPENAI_BASE_URL}`));
      
      return this.availableModels;
    } catch (error) {
      console.error(chalk.red('❌ Failed to list models:'), error.message);
      return [];
    }
  }

  async testConnection() {
    try {
      console.log(chalk.blue('🧪 Testing LLM connection...'));
      console.log(chalk.gray(`Base URL: ${CONFIG.OPENAI_BASE_URL}`));
      console.log(chalk.gray(`Model: ${CONFIG.OPENAI_MODEL}`));
      
      const response = await this.openai.chat.completions.create({
        model: CONFIG.OPENAI_MODEL,
        messages: [
          {
            role: "user",
            content: "Hello! Please respond with 'Connection test successful!' to confirm you're working."
          }
        ],
        max_tokens: 50,
        temperature: 0.1
      });

      const result = response.choices[0].message.content;
      console.log(chalk.green('✅ LLM connection successful!'));
      console.log(chalk.gray(`Response: ${result}`));
      
      return {
        success: true,
        response: result,
        model: CONFIG.OPENAI_MODEL,
        baseUrl: CONFIG.OPENAI_BASE_URL
      };
    } catch (error) {
      console.error(chalk.red('❌ LLM connection failed:'), error.message);
      
      // Provide helpful error messages for common issues
      if (error.message.includes('ECONNREFUSED')) {
        console.log(chalk.yellow('💡 Tip: Make sure your local LLM server is running'));
      } else if (error.message.includes('404')) {
        console.log(chalk.yellow('💡 Tip: Check if the model name is correct'));
        console.log(chalk.yellow('   Try running the model list command to see available models'));
      } else if (error.message.includes('401') || error.message.includes('403')) {
        console.log(chalk.yellow('💡 Tip: Check your API key configuration'));
      }
      
      throw error;
    }
  }

  getConnectionInfo() {
    const isLocalServer = !CONFIG.OPENAI_BASE_URL.includes('api.openai.com');
    
    return {
      baseUrl: CONFIG.OPENAI_BASE_URL,
      model: CONFIG.OPENAI_MODEL,
      apiKey: CONFIG.OPENAI_API_KEY ? '✅ Set' : '❌ Not set',
      isLocal: isLocalServer,
      provider: isLocalServer ? 'Local/Custom Server' : 'OpenAI Official API'
    };
  }
}
