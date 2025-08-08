import { BrowserManager } from '../utils/browser-manager.js';
import { LLMProcessor } from '../utils/llm-processor.js';
import { CONFIG } from '../config/environment.js';
import chalk from 'chalk';
import fs from 'fs/promises';
import path from 'path';

export class GoogleSearchAutomator {
  constructor() {
    this.browserManager = new BrowserManager();
    this.llmProcessor = new LLMProcessor();
    this.results = [];
  }

  async search(query, options = {}) {
    const {
      maxResults = CONFIG.MAX_RESULTS,
      processWithLLM = true,
      saveResults = true,
      takeScreenshots = CONFIG.SAVE_SCREENSHOTS
    } = options;

    try {
      console.log(chalk.blue(`🔍 Starting Google search for: "${query}"`));
      
      await this.browserManager.launch();
      const page = await this.browserManager.newPage({ 
        fullRender: true // Enable full CSS/JS rendering for proper page display
      });

      // Navigate to Google
      await page.goto('https://www.google.com');
      await this.browserManager.waitForPageLoad(page);

      // Accept cookies if present
      await this.handleCookieConsent(page);

      // Perform search
      await this.performSearch(page, query);
      
      if (takeScreenshots) {
        await this.browserManager.takeScreenshot(page, `google-search-${Date.now()}.png`);
      }

      // Extract search results
      const searchResults = await this.extractSearchResults(page, maxResults);
      console.log(chalk.green(`✅ Found ${searchResults.length} search results`));

      // Process each result for more details
      const detailedResults = await this.processDetailedResults(searchResults, maxResults);

      this.results = detailedResults;

      // Process with LLM if requested
      let processedData = null;
      if (processWithLLM && detailedResults.length > 0) {
        processedData = await this.llmProcessor.processSearchResults(
          detailedResults, 
          query,
          {
            summarize: true,
            extractEmails: true,
            extractPhones: true,
            categorize: true,
            sentiment: true
          }
        );
      }

      // Save results if requested
      if (saveResults) {
        await this.saveResults(query, detailedResults, processedData);
      }

      await this.browserManager.close();

      return {
        query,
        results: detailedResults,
        processed: processedData,
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error(chalk.red('❌ Google search failed:'), error.message);
      await this.browserManager.close();
      throw error;
    }
  }

  async handleCookieConsent(page) {
    try {
      // Simulate human behavior before looking for cookies
      await this.browserManager.simulateHumanBehavior(page);
      
      // Try to find and click cookie accept button
      const cookieSelectors = [
        '[id*="accept"]',
        '[class*="accept"]',
        'button:has-text("Accept")',
        'button:has-text("I agree")',
        '[aria-label*="Accept"]',
        'button[aria-label="Accept all"]',
        '#L2AGLb', // Google's specific "Accept all" button
        'button:contains("Accept all")'
      ];

      for (const selector of cookieSelectors) {
        try {
          const button = await page.locator(selector).first();
          if (await button.isVisible({ timeout: 3000 })) {
            console.log(chalk.blue('🍪 Found cookie consent, accepting...'));
            await this.browserManager.humanClick(page, selector);
            console.log(chalk.blue('✅ Accepted cookies with human-like click'));
            await this.browserManager.randomDelay(2000, 4000);
            break;
          }
        } catch (e) {
          // Continue to next selector
        }
      }
    } catch (error) {
      console.log(chalk.yellow('⚠️ Could not handle cookie consent'));
    }
  }

  async performSearch(page, query) {
    try {
      console.log(chalk.blue('🔍 Performing human-like search...'));
      
      // Simulate human behavior before searching
      await this.browserManager.simulateHumanBehavior(page);
      
      // Find search input with multiple selectors
      const searchSelectors = [
        'textarea[name="q"]',
        'input[name="q"]',
        '[role="searchbox"]',
        '#APjFqb', // Google's main search box
        '.gLFyf' // Google search input class
      ];
      
      let searchInput = null;
      for (const selector of searchSelectors) {
        try {
          searchInput = page.locator(selector).first();
          if (await searchInput.isVisible({ timeout: 2000 })) {
            break;
          }
        } catch (e) {
          continue;
        }
      }
      
      if (!searchInput) {
        throw new Error('Could not find search input');
      }
      
      await searchInput.waitFor({ timeout: 10000 });

      // Human-like typing with realistic timing and potential mistakes
      console.log(chalk.blue('⌨️ Typing search query with human-like behavior...'));
      await this.browserManager.humanType(page, searchSelectors[0], query, {
        minDelay: 80,
        maxDelay: 200,
        mistakes: true,
        mistakeChance: 0.03
      });

      // Random pause before submitting (humans think before pressing enter)
      await this.browserManager.randomDelay(800, 2000);

      // Submit search with Enter key (more human than clicking search button)
      await page.keyboard.press('Enter');
      console.log(chalk.blue('⏎ Submitted search query'));
      
      // Wait for results to load with multiple possible selectors
      const resultWaitSelectors = [
        'div[data-sokoban-container]',
        '#search',
        '.g',
        '.tF2Cxc',
        '.hlcw0c',
        '#rso'
      ];
      
      let resultsLoaded = false;
      for (const selector of resultWaitSelectors) {
        try {
          await page.waitForSelector(selector, { timeout: 10000 });
          console.log(chalk.green(`✅ Results loaded (detected: ${selector})`));
          resultsLoaded = true;
          break;
        } catch (e) {
          console.log(chalk.gray(`⏳ Still waiting for results (${selector})...`));
          continue;
        }
      }
      
      if (!resultsLoaded) {
        console.log(chalk.yellow('⚠️ Results selectors not found, but continuing anyway...'));
      }
      
      // Additional wait for dynamic content
      await this.browserManager.randomDelay(2000, 4000);

      // Simulate human reading behavior
      await this.browserManager.randomDelay(1000, 3000);
      await this.browserManager.humanScroll(page, 'down', 2);
      await this.browserManager.randomDelay(500, 1500);

      console.log(chalk.blue('✅ Search completed with human-like behavior'));
    } catch (error) {
      console.error(chalk.red('❌ Failed to perform search:'), error.message);
      throw error;
    }
  }

  async extractSearchResults(page, maxResults) {
    try {
      const results = [];
      console.log(chalk.blue('🔍 Waiting for search results to load...'));
      
      // Multiple selectors to try for search results (Google uses different ones)
      const resultSelectors = [
        'div[data-sokoban-container]',  // New Google layout
        '#search .g',                   // Classic Google results
        '[data-header-feature] .g',     // Alternative layout
        '.hlcw0c',                      // Mobile-style results
        '.tF2Cxc',                      // Another common selector
        '.yuRUbf'                       // Yet another Google selector
      ];

      let searchResultsContainer = null;
      let selectorUsed = '';

      // Try each selector until we find results
      for (const selector of resultSelectors) {
        try {
          console.log(chalk.gray(`Trying selector: ${selector}`));
          await page.waitForSelector(selector, { timeout: 5000 });
          
          const elements = await page.locator(selector).all();
          if (elements.length > 0) {
            searchResultsContainer = selector;
            selectorUsed = selector;
            console.log(chalk.green(`✅ Found results with selector: ${selector}`));
            break;
          }
        } catch (e) {
          console.log(chalk.gray(`❌ Selector ${selector} not found or timed out`));
          continue;
        }
      }

      if (!searchResultsContainer) {
        console.log(chalk.yellow('⚠️ No search results found with any selector. Trying manual extraction...'));
        return await this.fallbackExtraction(page, maxResults);
      }

      // Extract results based on which selector worked
      const searchResultElements = await page.locator(searchResultsContainer).all();
      console.log(chalk.blue(`📋 Found ${searchResultElements.length} result containers`));
      
      for (let i = 0; i < Math.min(searchResultElements.length, maxResults); i++) {
        try {
          const element = searchResultElements[i];
          
          // Multiple ways to extract title
          const titleSelectors = ['h3', 'h2', '[role="heading"]', '.LC20lb', '.DKV0Md'];
          let title = '';
          
          for (const titleSelector of titleSelectors) {
            try {
              const titleElement = element.locator(titleSelector).first();
              title = await titleElement.textContent();
              if (title && title.trim()) {
                title = title.trim();
                break;
              }
            } catch (e) {
              continue;
            }
          }

          // Multiple ways to extract URL
          const linkSelectors = ['a[href]', 'a', '[href]'];
          let url = '';
          
          for (const linkSelector of linkSelectors) {
            try {
              const linkElement = element.locator(linkSelector).first();
              url = await linkElement.getAttribute('href');
              if (url && (url.startsWith('http') || url.startsWith('/'))) {
                // Convert relative URLs to absolute
                if (url.startsWith('/')) {
                  url = 'https://www.google.com' + url;
                }
                break;
              }
            } catch (e) {
              continue;
            }
          }

          // Multiple ways to extract snippet
          const snippetSelectors = [
            '[data-sncf]', 
            '.VwiC3b', 
            '.s3v9rd', 
            '.st', 
            '[data-content-feature]',
            '.IsZvec'
          ];
          let snippet = '';
          
          for (const snippetSelector of snippetSelectors) {
            try {
              const snippetElement = element.locator(snippetSelector).first();
              snippet = await snippetElement.textContent();
              if (snippet && snippet.trim()) {
                snippet = snippet.trim();
                break;
              }
            } catch (e) {
              continue;
            }
          }

          // Only add if we have at least title and URL
          if (title && url && url.startsWith('http')) {
            results.push({
              title: title,
              url: url,
              snippet: snippet || 'No snippet available',
              position: i + 1,
              selector_used: selectorUsed
            });
            console.log(chalk.green(`✅ Extracted result ${i + 1}: ${title.substring(0, 50)}...`));
          } else {
            console.log(chalk.yellow(`⚠️ Skipping result ${i + 1}: missing title or URL`));
          }
        } catch (error) {
          console.log(chalk.yellow(`⚠️ Could not extract result ${i + 1}: ${error.message}`));
        }
      }

      console.log(chalk.green(`🎯 Successfully extracted ${results.length} search results`));
      return results;
      
    } catch (error) {
      console.error(chalk.red('❌ Failed to extract search results:'), error.message);
      console.log(chalk.blue('🔄 Attempting fallback extraction...'));
      return await this.fallbackExtraction(page, maxResults);
    }
  }

  async fallbackExtraction(page, maxResults) {
    try {
      console.log(chalk.blue('🔄 Using fallback extraction method...'));
      
      // Debug: Take screenshot to see what's on the page
      if (CONFIG.DEBUG || CONFIG.SAVE_SCREENSHOTS) {
        await this.browserManager.takeScreenshot(page, 'debug-search-results-page.png');
        console.log(chalk.gray('📸 Debug screenshot saved'));
      }
      
      // Debug: Log page content to understand structure
      if (CONFIG.DEBUG) {
        const pageTitle = await page.title();
        const pageUrl = page.url();
        console.log(chalk.gray(`Debug - Page Title: ${pageTitle}`));
        console.log(chalk.gray(`Debug - Page URL: ${pageUrl}`));
        
        // Check if we're on a CAPTCHA page
        const pageText = await page.textContent('body');
        if (pageText.toLowerCase().includes('captcha') || 
            pageText.toLowerCase().includes('unusual traffic') ||
            pageText.toLowerCase().includes('verify you are human')) {
          console.log(chalk.red('🚨 CAPTCHA detected! This might explain the timeout.'));
          console.log(chalk.yellow('💡 Try setting HEADLESS=false to solve CAPTCHA manually'));
        }
      }
      
      // Wait a bit longer for any results to appear
      await this.browserManager.randomDelay(3000, 5000);
      
      // Try to extract ANY links that look like search results
      const allLinks = await page.locator('a[href]').all();
      const results = [];
      
      console.log(chalk.gray(`🔗 Found ${allLinks.length} total links on page`));
      
      for (let i = 0; i < allLinks.length && results.length < maxResults; i++) {
        try {
          const link = allLinks[i];
          const url = await link.getAttribute('href');
          const text = await link.textContent();
          
          // Filter for actual search result links (not Google internal links)
          if (url && text && 
              url.startsWith('http') && 
              !url.includes('google.com') && 
              !url.includes('youtube.com/redirect') &&
              !url.includes('support.google.com') &&
              !url.includes('accounts.google.com') &&
              text.length > 10 && 
              text.length < 200) { // Reasonable title length
            
            results.push({
              title: text.trim(),
              url: url,
              snippet: 'Extracted via fallback method',
              position: results.length + 1,
              extraction_method: 'fallback'
            });
            
            console.log(chalk.gray(`🔗 Fallback found: ${text.trim().substring(0, 50)}...`));
          }
        } catch (e) {
          continue;
        }
      }
      
      console.log(chalk.yellow(`⚡ Fallback extraction found ${results.length} results`));
      return results;
      
    } catch (error) {
      console.error(chalk.red('❌ Fallback extraction also failed:'), error.message);
      return [];
    }
  }

  async debugPageStructure(page) {
    try {
      console.log(chalk.blue('🔍 Debugging page structure...'));
      
      // Get all elements with common result-like classes
      const commonSelectors = [
        'div[data-sokoban-container]',
        '#search',
        '.g',
        '.tF2Cxc',
        '.hlcw0c',
        '#rso',
        '[data-header-feature]',
        '.yuRUbf'
      ];
      
      for (const selector of commonSelectors) {
        try {
          const elements = await page.locator(selector).all();
          console.log(chalk.gray(`${selector}: ${elements.length} elements found`));
        } catch (e) {
          console.log(chalk.gray(`${selector}: Error - ${e.message}`));
        }
      }
      
      // Check for any divs with data attributes
      const dataDivs = await page.locator('div[data-*]').all();
      console.log(chalk.gray(`Total divs with data attributes: ${dataDivs.length}`));
      
    } catch (error) {
      console.log(chalk.yellow(`Debug failed: ${error.message}`));
    }
  }

  async processDetailedResults(searchResults, maxToProcess = 5) {
    const detailedResults = [];
    const context = await this.browserManager.context;

    console.log(chalk.blue(`📄 Processing ${Math.min(searchResults.length, maxToProcess)} results for detailed content...`));

    for (let i = 0; i < Math.min(searchResults.length, maxToProcess); i++) {
      const result = searchResults[i];
      
      try {
        const page = await context.newPage();
        
        // Navigate to the result page
        await page.goto(result.url, { 
          waitUntil: 'domcontentloaded',
          timeout: 15000 
        });

        // Extract page content
        const content = await this.extractPageContent(page);
        
        detailedResults.push({
          ...result,
          content: content,
          contentLength: content.length,
          extractedAt: new Date().toISOString()
        });

        await page.close();
        console.log(chalk.green(`✅ Processed: ${result.title.substring(0, 50)}...`));
        
        // Add delay to be respectful
        await this.browserManager.randomDelay(
          CONFIG.RATE_LIMIT_DELAY, 
          CONFIG.RATE_LIMIT_DELAY + 1000
        );

      } catch (error) {
        console.log(chalk.yellow(`⚠️ Could not process ${result.url}: ${error.message}`));
        
        // Add result without detailed content
        detailedResults.push({
          ...result,
          content: result.snippet,
          contentLength: result.snippet.length,
          extractedAt: new Date().toISOString(),
          error: error.message
        });
      }
    }

    return detailedResults;
  }

  async extractPageContent(page) {
    try {
      // Remove unwanted elements
      await page.evaluate(() => {
        const unwantedSelectors = [
          'script', 'style', 'nav', 'header', 'footer', 
          '[class*="cookie"]', '[class*="popup"]', '[class*="modal"]',
          '[class*="advertisement"]', '[class*="ad-"]'
        ];
        
        unwantedSelectors.forEach(selector => {
          const elements = document.querySelectorAll(selector);
          elements.forEach(el => el.remove());
        });
      });

      // Extract main content
      const content = await page.evaluate(() => {
        // Try to find main content area
        const mainSelectors = [
          'main', 'article', '[role="main"]', '.content', '.main-content',
          '.post-content', '.entry-content', '.article-content'
        ];

        for (const selector of mainSelectors) {
          const element = document.querySelector(selector);
          if (element) {
            return element.innerText;
          }
        }

        // Fallback to body text
        return document.body.innerText;
      });

      // Clean and truncate content
      const cleanContent = content
        .replace(/\s+/g, ' ')
        .replace(/\n+/g, '\n')
        .trim()
        .substring(0, 5000); // Limit to 5000 characters

      return cleanContent;
    } catch (error) {
      console.log(chalk.yellow('⚠️ Could not extract page content, using page title'));
      return await page.title() || '';
    }
  }

  async saveResults(query, results, processedData) {
    try {
      await fs.mkdir(CONFIG.OUTPUT_DIR, { recursive: true });
      
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const filename = `google-search-${timestamp}.json`;
      const filepath = path.join(CONFIG.OUTPUT_DIR, filename);

      const output = {
        query,
        timestamp: new Date().toISOString(),
        total_results: results.length,
        results,
        processed_data: processedData,
        config: {
          max_results: CONFIG.MAX_RESULTS,
          browser_type: CONFIG.BROWSER_TYPE
        }
      };

      await fs.writeFile(filepath, JSON.stringify(output, null, 2));
      console.log(chalk.green(`💾 Results saved to: ${filename}`));
      
      return filepath;
    } catch (error) {
      console.error(chalk.red('❌ Failed to save results:'), error.message);
      throw error;
    }
  }

  async searchMultipleQueries(queries, options = {}) {
    const allResults = [];
    
    for (const query of queries) {
      try {
        console.log(chalk.blue(`\n🔍 Processing query ${queries.indexOf(query) + 1}/${queries.length}: "${query}"`));
        
        const result = await this.search(query, options);
        allResults.push(result);
        
        // Delay between searches
        if (queries.indexOf(query) < queries.length - 1) {
          console.log(chalk.blue('⏳ Waiting before next search...'));
          await this.browserManager.randomDelay(5000, 8000);
        }
        
      } catch (error) {
        console.error(chalk.red(`❌ Failed to search "${query}":`, error.message));
        allResults.push({
          query,
          error: error.message,
          timestamp: new Date().toISOString()
        });
      }
    }

    return allResults;
  }
}

// CLI usage
if (import.meta.url === `file://${process.argv[1]}`) {
  const query = process.argv[2];
  
  if (!query) {
    console.log(chalk.red('❌ Please provide a search query'));
    console.log(chalk.blue('Usage: node google-search.js "your search query"'));
    process.exit(1);
  }

  const automator = new GoogleSearchAutomator();
  
  try {
    const results = await automator.search(query, {
      maxResults: 10,
      processWithLLM: true,
      saveResults: true
    });
    
    console.log(chalk.green('\n✅ Search completed successfully!'));
    console.log(chalk.blue(`Found ${results.results.length} results`));
    
    if (results.processed) {
      console.log(chalk.blue('\n📊 LLM Analysis Summary:'));
      console.log(results.processed.summary || 'No summary available');
    }
    
  } catch (error) {
    console.error(chalk.red('\n❌ Search failed:'), error.message);
    process.exit(1);
  }
}
