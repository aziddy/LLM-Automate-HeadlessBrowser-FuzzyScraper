#!/usr/bin/env node

import { LLMProcessor } from '../utils/llm-processor.js';
import { CONFIG } from '../config/environment.js';
import chalk from 'chalk';
import inquirer from 'inquirer';

class LLMManager {
  constructor() {
    this.llmProcessor = new LLMProcessor();
  }

  async start() {
    console.log(chalk.blue.bold('\n🤖 LLM Manager'));
    console.log(chalk.blue('━'.repeat(40)));
    console.log(chalk.gray(`Current endpoint: ${CONFIG.OPENAI_BASE_URL}`));
    console.log(chalk.gray(`Current model: ${CONFIG.OPENAI_MODEL}`));
    console.log(chalk.blue('━'.repeat(40)));

    await this.showMainMenu();
  }

  async showMainMenu() {
    const choices = [
      { name: '🔗 Test Connection', value: 'test' },
      { name: '📋 List Available Models', value: 'list-models' },
      { name: '🔧 Configuration Info', value: 'config' },
      { name: '💬 Chat Test', value: 'chat' },
      { name: '📊 Model Comparison', value: 'compare' },
      { name: '❌ Exit', value: 'exit' }
    ];

    const { action } = await inquirer.prompt([
      {
        type: 'list',
        name: 'action',
        message: 'What would you like to do?',
        choices,
        pageSize: 10
      }
    ]);

    await this.handleAction(action);
  }

  async handleAction(action) {
    switch (action) {
      case 'test':
        await this.testConnection();
        break;
      case 'list-models':
        await this.listModels();
        break;
      case 'config':
        await this.showConfig();
        break;
      case 'chat':
        await this.chatTest();
        break;
      case 'compare':
        await this.compareModels();
        break;
      case 'exit':
        console.log(chalk.green('\n👋 Goodbye!'));
        process.exit(0);
        break;
      default:
        console.log(chalk.red('Invalid action'));
        await this.showMainMenu();
    }

    await this.pressAnyKey();
    await this.showMainMenu();
  }

  async testConnection() {
    console.log(chalk.blue('\n🧪 Testing LLM Connection'));
    console.log(chalk.blue('━'.repeat(30)));

    try {
      const result = await this.llmProcessor.testConnection();
      
      console.log(chalk.green('\n✅ Connection Details:'));
      console.log(chalk.gray(`Provider: ${result.baseUrl.includes('api.openai.com') ? 'OpenAI Official' : 'Custom/Local'}`));
      console.log(chalk.gray(`Base URL: ${result.baseUrl}`));
      console.log(chalk.gray(`Model: ${result.model}`));
      console.log(chalk.gray(`Response: "${result.response}"`));
      
    } catch (error) {
      console.log(chalk.red('\n❌ Connection failed'));
      this.provideTroubleshootingTips(error);
    }
  }

  async listModels() {
    console.log(chalk.blue('\n📋 Fetching Available Models'));
    console.log(chalk.blue('━'.repeat(35)));

    try {
      const models = await this.llmProcessor.listAvailableModels();
      
      if (models && models.length > 0) {
        console.log(chalk.blue('\n🎯 Model Selection:'));
        const { selectedModel } = await inquirer.prompt([
          {
            type: 'list',
            name: 'selectedModel',
            message: 'Would you like to test a specific model?',
            choices: [
              ...models.map(model => ({ name: model.id, value: model.id })),
              { name: '← Skip model test', value: null }
            ],
            pageSize: 10
          }
        ]);

        if (selectedModel) {
          await this.testSpecificModel(selectedModel);
        }
      }
    } catch (error) {
      console.log(chalk.red('❌ Failed to fetch models'));
      console.log(chalk.yellow('💡 Make sure your LLM server is running and accessible'));
    }
  }

  async testSpecificModel(modelName) {
    try {
      console.log(chalk.blue(`\n🧪 Testing model: ${modelName}`));
      
      // Temporarily override the model for this test
      const originalModel = CONFIG.OPENAI_MODEL;
      CONFIG.OPENAI_MODEL = modelName;
      
      const testProcessor = new LLMProcessor();
      const result = await testProcessor.testConnection();
      
      console.log(chalk.green(`✅ Model ${modelName} works!`));
      console.log(chalk.gray(`Response: "${result.response}"`));
      
      // Restore original model
      CONFIG.OPENAI_MODEL = originalModel;
      
    } catch (error) {
      console.log(chalk.red(`❌ Model ${modelName} failed:`, error.message));
    }
  }

  async showConfig() {
    console.log(chalk.blue('\n⚙️ Configuration Information'));
    console.log(chalk.blue('━'.repeat(35)));

    const info = this.llmProcessor.getConnectionInfo();
    
    console.log(chalk.blue('\n📋 Current Configuration:'));
    console.log(chalk.gray('Provider:'), info.provider);
    console.log(chalk.gray('Base URL:'), info.baseUrl);
    console.log(chalk.gray('Model:'), info.model);
    console.log(chalk.gray('API Key:'), info.apiKey);
    console.log(chalk.gray('Is Local:'), info.isLocal ? '✅ Yes' : '❌ No');

    if (info.isLocal) {
      console.log(chalk.blue('\n💡 Local Server Tips:'));
      console.log(chalk.gray('• Make sure your local LLM server is running'));
      console.log(chalk.gray('• Common ports: 1234 (LM Studio), 11434 (Ollama), 8080 (text-generation-webui)'));
      console.log(chalk.gray('• Test endpoint manually: curl ' + info.baseUrl + '/models'));
    }

    console.log(chalk.blue('\n🔧 Configuration Examples:'));
    console.log(chalk.gray('LM Studio:     OPENAI_BASE_URL=http://localhost:1234/v1'));
    console.log(chalk.gray('Ollama:        OPENAI_BASE_URL=http://localhost:11434/v1'));
    console.log(chalk.gray('WebUI:         OPENAI_BASE_URL=http://localhost:5000/v1'));
    console.log(chalk.gray('Your setup:    OPENAI_BASE_URL=http://localhost:8531/v1'));
  }

  async chatTest() {
    console.log(chalk.blue('\n💬 Interactive Chat Test'));
    console.log(chalk.blue('━'.repeat(30)));
    console.log(chalk.gray('Type "exit" to return to main menu'));

    while (true) {
      const { message } = await inquirer.prompt([
        {
          type: 'input',
          name: 'message',
          message: 'You:',
          validate: input => input.trim() ? true : 'Please enter a message'
        }
      ]);

      if (message.toLowerCase() === 'exit') {
        break;
      }

      try {
        console.log(chalk.blue('🤖 Thinking...'));
        
        const response = await this.llmProcessor.openai.chat.completions.create({
          model: CONFIG.OPENAI_MODEL,
          messages: [
            {
              role: "system",
              content: "You are a helpful assistant. Keep responses concise and friendly."
            },
            {
              role: "user",
              content: message
            }
          ],
          max_tokens: 500,
          temperature: 0.7
        });

        const reply = response.choices[0].message.content;
        console.log(chalk.green(`🤖 Assistant: ${reply}\n`));
        
      } catch (error) {
        console.log(chalk.red(`❌ Error: ${error.message}\n`));
      }
    }
  }

  async compareModels() {
    console.log(chalk.blue('\n📊 Model Comparison Test'));
    console.log(chalk.blue('━'.repeat(30)));

    try {
      const models = await this.llmProcessor.getAvailableModels();
      
      if (!models || models.length < 2) {
        console.log(chalk.yellow('⚠️ Need at least 2 models for comparison'));
        return;
      }

      const { selectedModels } = await inquirer.prompt([
        {
          type: 'checkbox',
          name: 'selectedModels',
          message: 'Select models to compare (max 3):',
          choices: models.map(model => ({ name: model.id, value: model.id })),
          validate: input => {
            if (input.length < 2) return 'Select at least 2 models';
            if (input.length > 3) return 'Select maximum 3 models';
            return true;
          }
        }
      ]);

      const { testPrompt } = await inquirer.prompt([
        {
          type: 'input',
          name: 'testPrompt',
          message: 'Enter test prompt:',
          default: 'Explain quantum computing in simple terms'
        }
      ]);

      console.log(chalk.blue('\n🔬 Running comparison...'));
      
      for (const modelName of selectedModels) {
        try {
          console.log(chalk.blue(`\n📝 Testing ${modelName}:`));
          
          const originalModel = CONFIG.OPENAI_MODEL;
          CONFIG.OPENAI_MODEL = modelName;
          
          const testProcessor = new LLMProcessor();
          const startTime = Date.now();
          
          const response = await testProcessor.openai.chat.completions.create({
            model: modelName,
            messages: [{ role: "user", content: testPrompt }],
            max_tokens: 200,
            temperature: 0.7
          });
          
          const endTime = Date.now();
          const responseTime = endTime - startTime;
          
          console.log(chalk.gray(`Response time: ${responseTime}ms`));
          console.log(chalk.gray(`Response: ${response.choices[0].message.content}`));
          
          CONFIG.OPENAI_MODEL = originalModel;
          
        } catch (error) {
          console.log(chalk.red(`❌ ${modelName} failed: ${error.message}`));
        }
      }
      
    } catch (error) {
      console.log(chalk.red('❌ Comparison failed:'), error.message);
    }
  }

  provideTroubleshootingTips(error) {
    console.log(chalk.yellow('\n💡 Troubleshooting Tips:'));
    
    if (error.message.includes('ECONNREFUSED')) {
      console.log(chalk.gray('• Check if your LLM server is running'));
      console.log(chalk.gray('• Verify the port number in OPENAI_BASE_URL'));
      console.log(chalk.gray('• Try: curl http://localhost:8531/v1/models'));
    } else if (error.message.includes('404')) {
      console.log(chalk.gray('• Model name might be incorrect'));
      console.log(chalk.gray('• Try listing available models first'));
      console.log(chalk.gray('• Check your server\'s API documentation'));
    } else if (error.message.includes('401') || error.message.includes('403')) {
      console.log(chalk.gray('• Check API key configuration'));
      console.log(chalk.gray('• Some local servers don\'t require API keys'));
    } else {
      console.log(chalk.gray('• Check server logs for more details'));
      console.log(chalk.gray('• Verify the base URL format'));
      console.log(chalk.gray('• Ensure the server supports OpenAI-compatible API'));
    }
  }

  async pressAnyKey() {
    await inquirer.prompt([
      {
        type: 'input',
        name: 'continue',
        message: 'Press Enter to continue...'
      }
    ]);
  }
}

// CLI usage
if (import.meta.url === `file://${process.argv[1]}`) {
  const manager = new LLMManager();
  
  // Handle graceful shutdown
  process.on('SIGINT', () => {
    console.log(chalk.green('\n👋 Goodbye!'));
    process.exit(0);
  });

  manager.start().catch(error => {
    console.error(chalk.red('❌ Fatal error:'), error.message);
    process.exit(1);
  });
}
