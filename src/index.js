#!/usr/bin/env node

import { GoogleSearchAutomator } from './scripts/google-search.js';
import { LinkedInScraper } from './scripts/linkedin-scraper.js';
import { StagehandAutomator } from './scripts/stagehand-demo.js';
import { LLMProcessor } from './utils/llm-processor.js';
import { CONFIG, validateConfig } from './config/environment.js';
import chalk from 'chalk';
import inquirer from 'inquirer';
import fs from 'fs/promises';
import path from 'path';

class BrowserAutomationOrchestrator {
  constructor() {
    this.googleAutomator = new GoogleSearchAutomator();
    this.linkedinScraper = new LinkedInScraper();
    this.stagehandAutomator = new StagehandAutomator();
    this.llmProcessor = new LLMProcessor();
  }

  async start() {
    try {
      console.log(chalk.blue.bold('\n🤖 Browser Automation Toolkit'));
      console.log(chalk.blue('━'.repeat(50)));
      console.log(chalk.green('Powered by Node.js, Playwright, Stagehand & OpenAI'));
      console.log(chalk.blue('━'.repeat(50)));

      // Validate configuration
      validateConfig();

      // Create output directory
      await fs.mkdir(CONFIG.OUTPUT_DIR, { recursive: true });

      // Show main menu
      await this.showMainMenu();

    } catch (error) {
      console.error(chalk.red('❌ Failed to start application:'), error.message);
      process.exit(1);
    }
  }

  async showMainMenu() {
    const choices = [
      { name: '🔍 Google Search Automation', value: 'google-search' },
      { name: '👥 LinkedIn Profile Scraping', value: 'linkedin-scraper' },
      { name: '🎭 Stagehand AI Automation', value: 'stagehand-automation' },
      { name: '🚀 Smart Research Assistant', value: 'smart-research' },
      { name: '📊 Data Analysis & Processing', value: 'data-analysis' },
      { name: '⚙️  Configuration & Settings', value: 'settings' },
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
      case 'google-search':
        await this.handleGoogleSearch();
        break;
      case 'linkedin-scraper':
        await this.handleLinkedInScraping();
        break;
      case 'stagehand-automation':
        await this.handleStagehandAutomation();
        break;
      case 'smart-research':
        await this.handleSmartResearch();
        break;
      case 'data-analysis':
        await this.handleDataAnalysis();
        break;
      case 'settings':
        await this.handleSettings();
        break;
      case 'exit':
        console.log(chalk.green('\n👋 Goodbye!'));
        process.exit(0);
        break;
      default:
        console.log(chalk.red('Invalid action'));
        await this.showMainMenu();
    }
  }

  async handleGoogleSearch() {
    console.log(chalk.blue('\n🔍 Google Search Automation'));
    console.log(chalk.blue('━'.repeat(30)));

    const { searchType } = await inquirer.prompt([
      {
        type: 'list',
        name: 'searchType',
        message: 'Choose search type:',
        choices: [
          { name: 'Single Query Search', value: 'single' },
          { name: 'Multiple Queries (AI Generated)', value: 'multiple' },
          { name: 'Custom Query List', value: 'custom-list' },
          { name: '← Back to Main Menu', value: 'back' }
        ]
      }
    ]);

    if (searchType === 'back') {
      await this.showMainMenu();
      return;
    }

    try {
      let results;

      switch (searchType) {
        case 'single':
          const { query } = await inquirer.prompt([
            {
              type: 'input',
              name: 'query',
              message: 'Enter your search query:',
              validate: input => input.trim() ? true : 'Please enter a search query'
            }
          ]);

          const { maxResults } = await inquirer.prompt([
            {
              type: 'number',
              name: 'maxResults',
              message: 'Maximum results to fetch:',
              default: 10,
              validate: input => input > 0 && input <= 50
            }
          ]);

          results = await this.googleAutomator.search(query, {
            maxResults,
            processWithLLM: true,
            saveResults: true
          });

          console.log(chalk.green(`\n✅ Found ${results.results.length} results for "${query}"`));
          if (results.processed?.summary) {
            console.log(chalk.blue('\n📊 Summary:'));
            console.log(results.processed.summary);
          }
          break;

        case 'multiple':
          const { topic } = await inquirer.prompt([
            {
              type: 'input',
              name: 'topic',
              message: 'Enter research topic:',
              validate: input => input.trim() ? true : 'Please enter a topic'
            }
          ]);

          const { queryCount } = await inquirer.prompt([
            {
              type: 'number',
              name: 'queryCount',
              message: 'Number of queries to generate:',
              default: 5,
              validate: input => input > 0 && input <= 10
            }
          ]);

          console.log(chalk.blue('🤖 Generating search queries with AI...'));
          const queries = await this.llmProcessor.generateSearchQueries(topic, queryCount);
          
          console.log(chalk.blue('\nGenerated queries:'));
          queries.forEach((q, i) => console.log(chalk.gray(`${i + 1}. ${q}`)));

          const allResults = await this.googleAutomator.searchMultipleQueries(queries, {
            maxResults: 5,
            processWithLLM: true,
            saveResults: true
          });

          console.log(chalk.green(`\n✅ Completed ${allResults.length} searches`));
          break;

        case 'custom-list':
          const { queryList } = await inquirer.prompt([
            {
              type: 'input',
              name: 'queryList',
              message: 'Enter queries separated by semicolons (;):',
              validate: input => input.trim() ? true : 'Please enter at least one query'
            }
          ]);

          const customQueries = queryList.split(';').map(q => q.trim()).filter(q => q);
          
          const customResults = await this.googleAutomator.searchMultipleQueries(customQueries, {
            maxResults: 5,
            processWithLLM: true,
            saveResults: true
          });

          console.log(chalk.green(`\n✅ Completed ${customResults.length} searches`));
          break;
      }

    } catch (error) {
      console.error(chalk.red('❌ Google search failed:'), error.message);
    }

    await this.pressAnyKey();
    await this.showMainMenu();
  }

  async handleLinkedInScraping() {
    console.log(chalk.blue('\n👥 LinkedIn Profile Scraping'));
    console.log(chalk.blue('━'.repeat(35)));

    const { scrapingType } = await inquirer.prompt([
      {
        type: 'list',
        name: 'scrapingType',
        message: 'Choose scraping type:',
        choices: [
          { name: 'Profile Search', value: 'profiles' },
          { name: 'Company Search', value: 'companies' },
          { name: 'Login & Profile Search', value: 'authenticated' },
          { name: '← Back to Main Menu', value: 'back' }
        ]
      }
    ]);

    if (scrapingType === 'back') {
      await this.showMainMenu();
      return;
    }

    try {
      let results;

      switch (scrapingType) {
        case 'profiles':
          const { searchQuery } = await inquirer.prompt([
            {
              type: 'input',
              name: 'searchQuery',
              message: 'Enter profile search query (e.g., "software engineer"):',
              validate: input => input.trim() ? true : 'Please enter a search query'
            }
          ]);

          const { maxProfiles } = await inquirer.prompt([
            {
              type: 'number',
              name: 'maxProfiles',
              message: 'Maximum profiles to scrape:',
              default: 10,
              validate: input => input > 0 && input <= 20
            }
          ]);

          results = await this.linkedinScraper.searchProfiles(searchQuery, {
            maxProfiles,
            processWithLLM: true,
            saveResults: true
          });

          console.log(chalk.green(`\n✅ Scraped ${results.profiles.length} profiles`));
          break;

        case 'companies':
          const { companyQuery } = await inquirer.prompt([
            {
              type: 'input',
              name: 'companyQuery',
              message: 'Enter company search query:',
              validate: input => input.trim() ? true : 'Please enter a search query'
            }
          ]);

          const companies = await this.linkedinScraper.searchCompanies(companyQuery);
          console.log(chalk.green(`\n✅ Found ${companies.length} companies`));
          break;

        case 'authenticated':
          console.log(chalk.blue('🔑 Attempting LinkedIn login...'));
          const loginSuccess = await this.linkedinScraper.login();
          
          if (loginSuccess) {
            const { authQuery } = await inquirer.prompt([
              {
                type: 'input',
                name: 'authQuery',
                message: 'Enter search query for authenticated scraping:',
                validate: input => input.trim() ? true : 'Please enter a search query'
              }
            ]);

            results = await this.linkedinScraper.searchProfiles(authQuery, {
              maxProfiles: 15,
              processWithLLM: true,
              saveResults: true
            });

            console.log(chalk.green(`\n✅ Scraped ${results.profiles.length} profiles (authenticated)`));
          } else {
            console.log(chalk.yellow('⚠️ Login failed, proceeding with limited scraping'));
          }
          break;
      }

      await this.linkedinScraper.close();

    } catch (error) {
      console.error(chalk.red('❌ LinkedIn scraping failed:'), error.message);
      await this.linkedinScraper.close();
    }

    await this.pressAnyKey();
    await this.showMainMenu();
  }

  async handleStagehandAutomation() {
    console.log(chalk.blue('\n🎭 Stagehand AI Automation'));
    console.log(chalk.blue('━'.repeat(32)));

    const { automationType } = await inquirer.prompt([
      {
        type: 'list',
        name: 'automationType',
        message: 'Choose automation type:',
        choices: [
          { name: 'AI-Powered Google Search', value: 'ai-google' },
          { name: 'AI-Powered LinkedIn Search', value: 'ai-linkedin' },
          { name: 'Custom AI Task', value: 'custom' },
          { name: '← Back to Main Menu', value: 'back' }
        ]
      }
    ]);

    if (automationType === 'back') {
      await this.showMainMenu();
      return;
    }

    try {
      let results;

      switch (automationType) {
        case 'ai-google':
          const { googleQuery } = await inquirer.prompt([
            {
              type: 'input',
              name: 'googleQuery',
              message: 'Enter your search query:',
              validate: input => input.trim() ? true : 'Please enter a search query'
            }
          ]);

          results = await this.stagehandAutomator.intelligentGoogleSearch(googleQuery, {
            maxResults: 10,
            saveResults: true
          });

          console.log(chalk.green(`\n✅ AI Google search completed! Found ${results.results.length} results`));
          break;

        case 'ai-linkedin':
          const { linkedinQuery } = await inquirer.prompt([
            {
              type: 'input',
              name: 'linkedinQuery',
              message: 'Enter LinkedIn search query:',
              validate: input => input.trim() ? true : 'Please enter a search query'
            }
          ]);

          results = await this.stagehandAutomator.intelligentLinkedInSearch(linkedinQuery, {
            maxProfiles: 10,
            saveResults: true
          });

          console.log(chalk.green(`\n✅ AI LinkedIn search completed! Found ${results.profiles.length} profiles`));
          break;

        case 'custom':
          const { customInstruction } = await inquirer.prompt([
            {
              type: 'input',
              name: 'customInstruction',
              message: 'Enter custom AI instruction (e.g., "Navigate to example.com and extract contact info"):',
              validate: input => input.trim() ? true : 'Please enter an instruction'
            }
          ]);

          const { needsExtraction } = await inquirer.prompt([
            {
              type: 'confirm',
              name: 'needsExtraction',
              message: 'Do you need to extract data from the page?',
              default: false
            }
          ]);

          let extractionSchema = null;
          if (needsExtraction) {
            const { schemaExample } = await inquirer.prompt([
              {
                type: 'input',
                name: 'schemaExample',
                message: 'Enter data you want to extract (e.g., "contact info, emails, phone numbers"):',
                default: 'relevant information'
              }
            ]);

            // Create a simple schema based on user input
            extractionSchema = {
              extractedData: 'string',
              relevantInfo: ['string']
            };
          }

          results = await this.stagehandAutomator.performCustomTask(customInstruction, extractionSchema);
          console.log(chalk.green('\n✅ Custom AI task completed!'));
          break;
      }

      await this.stagehandAutomator.close();

    } catch (error) {
      console.error(chalk.red('❌ Stagehand automation failed:'), error.message);
      await this.stagehandAutomator.close();
    }

    await this.pressAnyKey();
    await this.showMainMenu();
  }

  async handleSmartResearch() {
    console.log(chalk.blue('\n🚀 Smart Research Assistant'));
    console.log(chalk.blue('━'.repeat(35)));

    const { researchType } = await inquirer.prompt([
      {
        type: 'list',
        name: 'researchType',
        message: 'Choose research type:',
        choices: [
          { name: 'Company Research', value: 'company' },
          { name: 'Industry Analysis', value: 'industry' },
          { name: 'Competitor Research', value: 'competitor' },
          { name: 'Person/Profile Research', value: 'person' },
          { name: '← Back to Main Menu', value: 'back' }
        ]
      }
    ]);

    if (researchType === 'back') {
      await this.showMainMenu();
      return;
    }

    try {
      const { researchTarget } = await inquirer.prompt([
        {
          type: 'input',
          name: 'researchTarget',
          message: `Enter ${researchType} to research:`,
          validate: input => input.trim() ? true : 'Please enter a research target'
        }
      ]);

      console.log(chalk.blue('🤖 Generating comprehensive research plan...'));
      
      // Generate research queries
      const researchQueries = await this.llmProcessor.generateSearchQueries(
        `${researchType} research for ${researchTarget}`, 
        5
      );

      console.log(chalk.blue('\n📋 Research Plan:'));
      researchQueries.forEach((query, i) => {
        console.log(chalk.gray(`${i + 1}. ${query}`));
      });

      // Execute Google searches
      console.log(chalk.blue('\n🔍 Executing Google searches...'));
      const googleResults = await this.googleAutomator.searchMultipleQueries(researchQueries, {
        maxResults: 5,
        processWithLLM: true,
        saveResults: false
      });

      // Execute LinkedIn search if person/company research
      let linkedinResults = null;
      if (researchType === 'person' || researchType === 'company') {
        console.log(chalk.blue('\n👥 Searching LinkedIn...'));
        try {
          if (researchType === 'person') {
            linkedinResults = await this.linkedinScraper.searchProfiles(researchTarget, {
              maxProfiles: 5,
              processWithLLM: true,
              saveResults: false
            });
          } else {
            linkedinResults = await this.linkedinScraper.searchCompanies(researchTarget);
          }
        } catch (error) {
          console.log(chalk.yellow('⚠️ LinkedIn search failed, continuing with Google results only'));
        }
      }

      // Compile comprehensive report
      console.log(chalk.blue('\n📊 Generating comprehensive research report...'));
      const comprehensiveReport = await this.generateResearchReport(
        researchTarget,
        researchType,
        googleResults,
        linkedinResults
      );

      // Save the complete research
      await this.saveResearchReport(researchTarget, researchType, comprehensiveReport);

      console.log(chalk.green('\n✅ Smart research completed!'));
      console.log(chalk.blue('📄 Comprehensive report saved to output directory'));

    } catch (error) {
      console.error(chalk.red('❌ Smart research failed:'), error.message);
    }

    await this.pressAnyKey();
    await this.showMainMenu();
  }

  async generateResearchReport(target, type, googleResults, linkedinResults) {
    try {
      // Compile all data
      const allData = {
        target,
        type,
        google_search_results: googleResults,
        linkedin_results: linkedinResults,
        timestamp: new Date().toISOString()
      };

      // Generate analysis with LLM
      const analysisPrompt = `Generate a comprehensive research report for ${type} research on "${target}". 
      
      Based on the following data:
      ${JSON.stringify(allData, null, 2)}
      
      Provide:
      1. Executive Summary
      2. Key Findings
      3. Market Position (if applicable)
      4. Competitive Analysis (if applicable)
      5. Opportunities and Threats
      6. Recommendations
      7. Key Contacts/People (if found)
      8. Important URLs for follow-up
      
      Format as a structured report.`;

      const report = await this.llmProcessor.openai.chat.completions.create({
        model: CONFIG.OPENAI_MODEL,
        messages: [
          {
            role: "system",
            content: "You are an expert business analyst and researcher. Generate comprehensive, actionable research reports."
          },
          {
            role: "user",
            content: analysisPrompt
          }
        ],
        temperature: 0.4,
        max_tokens: 3000
      });

      return {
        ...allData,
        comprehensive_analysis: report.choices[0].message.content,
        report_generated_at: new Date().toISOString()
      };

    } catch (error) {
      console.error(chalk.red('❌ Failed to generate research report:'), error.message);
      return { error: error.message, raw_data: { googleResults, linkedinResults } };
    }
  }

  async saveResearchReport(target, type, report) {
    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const filename = `research-report-${type}-${timestamp}.json`;
      const filepath = path.join(CONFIG.OUTPUT_DIR, filename);

      await fs.writeFile(filepath, JSON.stringify(report, null, 2));
      console.log(chalk.green(`💾 Research report saved to: ${filename}`));
      
      return filepath;
    } catch (error) {
      console.error(chalk.red('❌ Failed to save research report:'), error.message);
      throw error;
    }
  }

  async handleDataAnalysis() {
    console.log(chalk.blue('\n📊 Data Analysis & Processing'));
    console.log(chalk.blue('━'.repeat(35)));

    try {
      // List available data files
      const files = await fs.readdir(CONFIG.OUTPUT_DIR);
      const dataFiles = files.filter(file => file.endsWith('.json'));

      if (dataFiles.length === 0) {
        console.log(chalk.yellow('⚠️ No data files found in output directory'));
        console.log(chalk.blue('Run some searches first to generate data for analysis'));
        await this.pressAnyKey();
        await this.showMainMenu();
        return;
      }

      const { selectedFile } = await inquirer.prompt([
        {
          type: 'list',
          name: 'selectedFile',
          message: 'Select data file to analyze:',
          choices: [
            ...dataFiles.map(file => ({ name: file, value: file })),
            { name: '← Back to Main Menu', value: 'back' }
          ]
        }
      ]);

      if (selectedFile === 'back') {
        await this.showMainMenu();
        return;
      }

      // Read and analyze the selected file
      const filePath = path.join(CONFIG.OUTPUT_DIR, selectedFile);
      const data = JSON.parse(await fs.readFile(filePath, 'utf8'));

      console.log(chalk.blue('\n📈 Analyzing data...'));
      
      // Generate analysis based on data type
      let analysis;
      if (data.results && Array.isArray(data.results)) {
        // Google search results
        analysis = await this.llmProcessor.processSearchResults(
          data.results,
          data.query || 'Data analysis',
          {
            summarize: true,
            categorize: true,
            sentiment: true,
            extractEmails: true,
            extractPhones: true
          }
        );
      } else if (data.profiles && Array.isArray(data.profiles)) {
        // LinkedIn profiles
        analysis = await this.analyzeProfiles(data.profiles);
      } else {
        // Generic data analysis
        analysis = await this.analyzeGenericData(data);
      }

      // Save analysis
      const analysisFilename = `analysis-${selectedFile}`;
      const analysisPath = path.join(CONFIG.OUTPUT_DIR, analysisFilename);
      await fs.writeFile(analysisPath, JSON.stringify(analysis, null, 2));

      console.log(chalk.green('\n✅ Data analysis completed!'));
      console.log(chalk.blue(`📄 Analysis saved to: ${analysisFilename}`));

      if (analysis.summary) {
        console.log(chalk.blue('\n📊 Summary:'));
        console.log(analysis.summary);
      }

    } catch (error) {
      console.error(chalk.red('❌ Data analysis failed:'), error.message);
    }

    await this.pressAnyKey();
    await this.showMainMenu();
  }

  async analyzeProfiles(profiles) {
    try {
      const response = await this.llmProcessor.openai.chat.completions.create({
        model: CONFIG.OPENAI_MODEL,
        messages: [
          {
            role: "system",
            content: "You are an expert data analyst specializing in professional profile analysis."
          },
          {
            role: "user",
            content: `Analyze the following LinkedIn profiles and provide insights:
            
            ${JSON.stringify(profiles, null, 2)}
            
            Provide analysis on:
            1. Common skills and expertise
            2. Industry distribution
            3. Experience levels
            4. Geographic distribution
            5. Career patterns
            6. Key insights and trends
            
            Return structured JSON.`
          }
        ],
        temperature: 0.3,
        max_tokens: 2000
      });

      return JSON.parse(response.choices[0].message.content);
    } catch (error) {
      return { error: error.message, raw_profiles: profiles };
    }
  }

  async analyzeGenericData(data) {
    try {
      const response = await this.llmProcessor.openai.chat.completions.create({
        model: CONFIG.OPENAI_MODEL,
        messages: [
          {
            role: "system",
            content: "You are an expert data analyst. Analyze any type of data and provide meaningful insights."
          },
          {
            role: "user",
            content: `Analyze the following data and provide insights:
            
            ${JSON.stringify(data, null, 2)}
            
            Provide:
            1. Data summary
            2. Key patterns
            3. Important findings
            4. Recommendations
            5. Next steps
            
            Return structured JSON.`
          }
        ],
        temperature: 0.3,
        max_tokens: 2000
      });

      return JSON.parse(response.choices[0].message.content);
    } catch (error) {
      return { error: error.message, raw_data: data };
    }
  }

  async handleSettings() {
    console.log(chalk.blue('\n⚙️ Configuration & Settings'));
    console.log(chalk.blue('━'.repeat(32)));

          const { settingAction } = await inquirer.prompt([
        {
          type: 'list',
          name: 'settingAction',
          message: 'Choose action:',
          choices: [
            { name: 'View Current Configuration', value: 'view' },
            { name: 'Test LLM Connection', value: 'test-llm' },
            { name: 'List Available Models', value: 'list-models' },
            { name: 'View Output Directory', value: 'output' },
            { name: 'Clear Output Directory', value: 'clear' },
            { name: '← Back to Main Menu', value: 'back' }
          ]
        }
      ]);

    switch (settingAction) {
      case 'view':
        console.log(chalk.blue('\n📋 Current Configuration:'));
        const connectionInfo = this.llmProcessor.getConnectionInfo();
        console.log(chalk.gray('LLM Provider:'), connectionInfo.provider);
        console.log(chalk.gray('LLM Base URL:'), connectionInfo.baseUrl);
        console.log(chalk.gray('LLM API Key:'), connectionInfo.apiKey);
        console.log(chalk.gray('LLM Model:'), connectionInfo.model);
        console.log(chalk.gray('Browser Type:'), CONFIG.BROWSER_TYPE);
        console.log(chalk.gray('Headless Mode:'), CONFIG.HEADLESS ? 'Enabled' : 'Disabled');
        console.log(chalk.gray('Max Results:'), CONFIG.MAX_RESULTS);
        console.log(chalk.gray('Rate Limit Delay:'), CONFIG.RATE_LIMIT_DELAY + 'ms');
        console.log(chalk.gray('Output Directory:'), CONFIG.OUTPUT_DIR);
        console.log(chalk.gray('LinkedIn Email:'), CONFIG.LINKEDIN_EMAIL ? '✅ Set' : '❌ Not set');
        break;

      case 'output':
        try {
          const files = await fs.readdir(CONFIG.OUTPUT_DIR);
          console.log(chalk.blue(`\n📁 Output Directory (${files.length} files):`));
          files.forEach(file => {
            console.log(chalk.gray(`  - ${file}`));
          });
        } catch (error) {
          console.log(chalk.yellow('⚠️ Output directory not found or empty'));
        }
        break;

      case 'test-llm':
        try {
          await this.llmProcessor.testConnection();
        } catch (error) {
          // Error already logged in testConnection method
        }
        break;

      case 'list-models':
        try {
          await this.llmProcessor.listAvailableModels();
        } catch (error) {
          console.log(chalk.red('❌ Failed to list models:'), error.message);
        }
        break;

      case 'clear':
        const { confirmClear } = await inquirer.prompt([
          {
            type: 'confirm',
            name: 'confirmClear',
            message: 'Are you sure you want to clear all output files?',
            default: false
          }
        ]);

        if (confirmClear) {
          try {
            const files = await fs.readdir(CONFIG.OUTPUT_DIR);
            for (const file of files) {
              await fs.unlink(path.join(CONFIG.OUTPUT_DIR, file));
            }
            console.log(chalk.green(`✅ Cleared ${files.length} files from output directory`));
          } catch (error) {
            console.log(chalk.red('❌ Failed to clear output directory:'), error.message);
          }
        }
        break;

      case 'back':
        await this.showMainMenu();
        return;
    }

    await this.pressAnyKey();
    await this.showMainMenu();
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

// Start the application
if (import.meta.url === `file://${process.argv[1]}`) {
  const orchestrator = new BrowserAutomationOrchestrator();
  
  // Handle graceful shutdown
  process.on('SIGINT', async () => {
    console.log(chalk.yellow('\n⚠️ Shutting down gracefully...'));
    try {
      await orchestrator.googleAutomator.browserManager.close();
      await orchestrator.linkedinScraper.close();
      await orchestrator.stagehandAutomator.close();
    } catch (error) {
      // Ignore cleanup errors
    }
    console.log(chalk.green('👋 Goodbye!'));
    process.exit(0);
  });

  orchestrator.start().catch(error => {
    console.error(chalk.red('❌ Fatal error:'), error.message);
    process.exit(1);
  });
}
