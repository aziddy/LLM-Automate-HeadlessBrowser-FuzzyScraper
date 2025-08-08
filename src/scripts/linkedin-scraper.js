import { BrowserManager } from '../utils/browser-manager.js';
import { LLMProcessor } from '../utils/llm-processor.js';
import { CONFIG } from '../config/environment.js';
import chalk from 'chalk';
import fs from 'fs/promises';
import path from 'path';

export class LinkedInScraper {
  constructor() {
    this.browserManager = new BrowserManager();
    this.llmProcessor = new LLMProcessor();
    this.isLoggedIn = false;
    this.profiles = [];
  }

  async login() {
    if (!CONFIG.LINKEDIN_EMAIL || !CONFIG.LINKEDIN_PASSWORD) {
      console.log(chalk.yellow('⚠️ LinkedIn credentials not provided. Proceeding without login (limited functionality)'));
      return false;
    }

    try {
      console.log(chalk.blue('🔑 Logging into LinkedIn...'));
      
      await this.browserManager.launch({ headless: false }); // Show login for security
      const page = await this.browserManager.newPage({ 
        fullRender: true // Enable full CSS/JS rendering for LinkedIn
      });

      // Navigate to LinkedIn login
      await page.goto('https://www.linkedin.com/login');
      await this.browserManager.waitForPageLoad(page);

      // Fill in credentials
      await page.fill('#username', CONFIG.LINKEDIN_EMAIL);
      await page.fill('#password', CONFIG.LINKEDIN_PASSWORD);
      
      // Click login button
      await page.click('button[type="submit"]');
      
      // Wait for potential 2FA or redirect
      await this.browserManager.waitForPageLoad(page, { timeout: 30000 });

      // Check if login was successful
      const currentUrl = page.url();
      if (currentUrl.includes('/feed/') || currentUrl.includes('/in/')) {
        console.log(chalk.green('✅ Successfully logged into LinkedIn'));
        this.isLoggedIn = true;
        return true;
      } else {
        console.log(chalk.red('❌ LinkedIn login failed or requires manual intervention'));
        return false;
      }

    } catch (error) {
      console.error(chalk.red('❌ LinkedIn login failed:'), error.message);
      return false;
    }
  }

  async searchProfiles(searchQuery, options = {}) {
    const {
      maxProfiles = 10,
      processWithLLM = true,
      saveResults = true,
      filters = {}
    } = options;

    try {
      console.log(chalk.blue(`👥 Searching LinkedIn profiles for: "${searchQuery}"`));
      
      if (!this.isLoggedIn) {
        await this.browserManager.launch();
      }
      
      const page = await this.browserManager.newPage({ 
        fullRender: true // Enable full CSS/JS rendering for proper LinkedIn display
      });

      // Navigate to LinkedIn search
      const searchUrl = this.buildSearchUrl(searchQuery, filters);
      await page.goto(searchUrl);
      await this.browserManager.waitForPageLoad(page);

      // Extract profile links from search results
      const profileLinks = await this.extractProfileLinks(page, maxProfiles);
      console.log(chalk.green(`✅ Found ${profileLinks.length} profile links`));

      // Scrape individual profiles
      const profileData = await this.scrapeProfiles(profileLinks);

      // Process with LLM if requested
      let processedData = null;
      if (processWithLLM && profileData.length > 0) {
        processedData = await this.processProfilesWithLLM(profileData, searchQuery);
      }

      // Save results if requested
      if (saveResults) {
        await this.saveResults(searchQuery, profileData, processedData);
      }

      this.profiles = profileData;

      return {
        searchQuery,
        profiles: profileData,
        processed: processedData,
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error(chalk.red('❌ LinkedIn profile search failed:'), error.message);
      throw error;
    }
  }

  buildSearchUrl(query, filters = {}) {
    const baseUrl = 'https://www.linkedin.com/search/results/people/';
    const params = new URLSearchParams();
    
    params.append('keywords', query);
    
    // Add filters
    if (filters.location) {
      params.append('geoUrn', filters.location);
    }
    if (filters.company) {
      params.append('currentCompany', filters.company);
    }
    if (filters.industry) {
      params.append('industry', filters.industry);
    }
    if (filters.pastCompany) {
      params.append('pastCompany', filters.pastCompany);
    }
    if (filters.school) {
      params.append('school', filters.school);
    }

    return `${baseUrl}?${params.toString()}`;
  }

  async extractProfileLinks(page, maxProfiles) {
    const profileLinks = [];
    let attempts = 0;
    const maxAttempts = 5;

    while (profileLinks.length < maxProfiles && attempts < maxAttempts) {
      try {
        // Wait for search results to load
        await page.waitForSelector('.search-results-container', { timeout: 10000 });

        // Extract profile links from current page
        const links = await page.evaluate(() => {
          const profileElements = document.querySelectorAll('.search-result__wrapper .search-result__result-link');
          return Array.from(profileElements)
            .map(el => el.href)
            .filter(href => href && href.includes('/in/'));
        });

        // Add unique links
        for (const link of links) {
          if (!profileLinks.includes(link) && profileLinks.length < maxProfiles) {
            profileLinks.push(link);
          }
        }

        // Try to go to next page if we need more profiles
        if (profileLinks.length < maxProfiles) {
          const nextButton = page.locator('button[aria-label="Next"]');
          if (await nextButton.isVisible() && await nextButton.isEnabled()) {
            await nextButton.click();
            await this.browserManager.waitForPageLoad(page);
            await this.browserManager.randomDelay(2000, 4000);
          } else {
            break; // No more pages
          }
        }

        attempts++;
      } catch (error) {
        console.log(chalk.yellow(`⚠️ Could not extract more profile links: ${error.message}`));
        break;
      }
    }

    return profileLinks;
  }

  async scrapeProfiles(profileLinks) {
    const profiles = [];
    const context = await this.browserManager.context;

    console.log(chalk.blue(`👤 Scraping ${profileLinks.length} LinkedIn profiles...`));

    for (let i = 0; i < profileLinks.length; i++) {
      const profileUrl = profileLinks[i];
      
      try {
        const page = await context.newPage();
        
        // Navigate to profile
        await page.goto(profileUrl, { 
          waitUntil: 'domcontentloaded',
          timeout: 20000 
        });

        // Extract profile data
        const profileData = await this.extractProfileData(page);
        
        profiles.push({
          ...profileData,
          profileUrl,
          scrapedAt: new Date().toISOString()
        });

        await page.close();
        console.log(chalk.green(`✅ Scraped: ${profileData.name || 'Unknown'} (${i + 1}/${profileLinks.length})`));
        
        // Add delay to avoid rate limiting
        await this.browserManager.randomDelay(
          CONFIG.RATE_LIMIT_DELAY, 
          CONFIG.RATE_LIMIT_DELAY + 2000
        );

      } catch (error) {
        console.log(chalk.yellow(`⚠️ Could not scrape ${profileUrl}: ${error.message}`));
        
        profiles.push({
          profileUrl,
          error: error.message,
          scrapedAt: new Date().toISOString()
        });
      }
    }

    return profiles;
  }

  async extractProfileData(page) {
    try {
      // Wait for profile content to load
      await page.waitForSelector('.pv-text-details__left-panel', { timeout: 10000 });

      const profileData = await page.evaluate(() => {
        const getData = (selector) => {
          const element = document.querySelector(selector);
          return element ? element.innerText.trim() : '';
        };

        const getAll = (selector) => {
          const elements = document.querySelectorAll(selector);
          return Array.from(elements).map(el => el.innerText.trim());
        };

        return {
          name: getData('.pv-text-details__left-panel h1') || getData('.ph5 h1'),
          title: getData('.pv-text-details__left-panel .text-body-medium') || getData('.ph5 .text-body-medium'),
          location: getData('.pv-text-details__left-panel .text-body-small') || getData('.ph5 .text-body-small'),
          company: getData('.pv-text-details__left-panel .text-body-medium:nth-child(2)'),
          about: getData('.pv-about-section .full-width .break-words'),
          experience: getAll('.pvs-list__paged-list-item .display-flex .mr1 .t-bold span[aria-hidden="true"]').slice(0, 5),
          education: getAll('.pvs-list__paged-list-item .display-flex .mr1 .t-bold span[aria-hidden="true"]').slice(0, 3),
          connections: getData('.pv-text-details__left-panel .text-body-small'),
          skills: getAll('.pvs-list__paged-list-item .hoverable-link-text span[aria-hidden="true"]').slice(0, 10)
        };
      });

      // Clean up the data
      profileData.name = profileData.name.replace(/\n.*/, ''); // Remove extra text after name
      profileData.title = profileData.title.split('\n')[0]; // Take first line only
      profileData.location = profileData.location.split('\n')[0]; // Take first line only

      return profileData;
    } catch (error) {
      console.log(chalk.yellow('⚠️ Could not extract complete profile data'));
      return {
        name: 'Unknown',
        title: 'Unknown',
        error: error.message
      };
    }
  }

  async processProfilesWithLLM(profiles, searchQuery) {
    try {
      console.log(chalk.blue('🤖 Processing LinkedIn profiles with LLM...'));
      
      // Process profiles individually for structured data
      const processedProfiles = [];
      for (const profile of profiles) {
        if (!profile.error) {
          try {
            const structured = await this.llmProcessor.extractLinkedInProfile(JSON.stringify(profile));
            processedProfiles.push(structured);
          } catch (error) {
            console.log(chalk.yellow(`⚠️ Could not process profile for ${profile.name}`));
            processedProfiles.push(profile);
          }
        }
      }

      // Generate overall analysis
      const analysis = await this.llmProcessor.processSearchResults(
        processedProfiles.map(p => ({
          title: `${p.name} - ${p.title}`,
          url: p.profileUrl || '',
          content: JSON.stringify(p)
        })),
        `LinkedIn profiles for: ${searchQuery}`,
        {
          summarize: true,
          categorize: true,
          sentiment: false
        }
      );

      return {
        individual_profiles: processedProfiles,
        overall_analysis: analysis,
        stats: {
          total_profiles: profiles.length,
          successfully_processed: processedProfiles.length,
          common_companies: this.extractCommonCompanies(processedProfiles),
          common_skills: this.extractCommonSkills(processedProfiles)
        }
      };

    } catch (error) {
      console.error(chalk.red('❌ Failed to process profiles with LLM:'), error.message);
      return { error: error.message };
    }
  }

  extractCommonCompanies(profiles) {
    const companies = {};
    profiles.forEach(profile => {
      if (profile.company) {
        companies[profile.company] = (companies[profile.company] || 0) + 1;
      }
    });
    
    return Object.entries(companies)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([company, count]) => ({ company, count }));
  }

  extractCommonSkills(profiles) {
    const skills = {};
    profiles.forEach(profile => {
      if (profile.skills && Array.isArray(profile.skills)) {
        profile.skills.forEach(skill => {
          skills[skill] = (skills[skill] || 0) + 1;
        });
      }
    });
    
    return Object.entries(skills)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([skill, count]) => ({ skill, count }));
  }

  async saveResults(searchQuery, profiles, processedData) {
    try {
      await fs.mkdir(CONFIG.OUTPUT_DIR, { recursive: true });
      
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const filename = `linkedin-profiles-${timestamp}.json`;
      const filepath = path.join(CONFIG.OUTPUT_DIR, filename);

      const output = {
        searchQuery,
        timestamp: new Date().toISOString(),
        total_profiles: profiles.length,
        profiles,
        processed_data: processedData,
        config: {
          rate_limit_delay: CONFIG.RATE_LIMIT_DELAY,
          browser_type: CONFIG.BROWSER_TYPE
        }
      };

      await fs.writeFile(filepath, JSON.stringify(output, null, 2));
      console.log(chalk.green(`💾 LinkedIn results saved to: ${filename}`));
      
      return filepath;
    } catch (error) {
      console.error(chalk.red('❌ Failed to save LinkedIn results:'), error.message);
      throw error;
    }
  }

  async searchCompanies(companyQuery, options = {}) {
    try {
      console.log(chalk.blue(`🏢 Searching LinkedIn companies for: "${companyQuery}"`));
      
      const page = await this.browserManager.newPage();
      
      // Navigate to company search
      const searchUrl = `https://www.linkedin.com/search/results/companies/?keywords=${encodeURIComponent(companyQuery)}`;
      await page.goto(searchUrl);
      await this.browserManager.waitForPageLoad(page);

      // Extract company data
      const companies = await page.evaluate(() => {
        const companyElements = document.querySelectorAll('.search-result__wrapper');
        return Array.from(companyElements).slice(0, 10).map(el => {
          const nameEl = el.querySelector('.search-result__result-link');
          const descEl = el.querySelector('.search-result__snippets');
          const industryEl = el.querySelector('.search-result__snippets .t-black--light');
          
          return {
            name: nameEl ? nameEl.innerText.trim() : '',
            url: nameEl ? nameEl.href : '',
            description: descEl ? descEl.innerText.trim() : '',
            industry: industryEl ? industryEl.innerText.trim() : ''
          };
        });
      });

      console.log(chalk.green(`✅ Found ${companies.length} companies`));
      return companies;

    } catch (error) {
      console.error(chalk.red('❌ Company search failed:'), error.message);
      throw error;
    }
  }

  async close() {
    await this.browserManager.close();
  }
}

// CLI usage
if (import.meta.url === `file://${process.argv[1]}`) {
  const query = process.argv[2];
  
  if (!query) {
    console.log(chalk.red('❌ Please provide a search query'));
    console.log(chalk.blue('Usage: node linkedin-scraper.js "software engineer"'));
    process.exit(1);
  }

  const scraper = new LinkedInScraper();
  
  try {
    // Attempt login if credentials are provided
    await scraper.login();
    
    const results = await scraper.searchProfiles(query, {
      maxProfiles: 10,
      processWithLLM: true,
      saveResults: true
    });
    
    console.log(chalk.green('\n✅ LinkedIn scraping completed successfully!'));
    console.log(chalk.blue(`Found ${results.profiles.length} profiles`));
    
    if (results.processed && results.processed.overall_analysis) {
      console.log(chalk.blue('\n📊 Analysis Summary:'));
      console.log(results.processed.overall_analysis.summary || 'No summary available');
    }
    
    await scraper.close();
    
  } catch (error) {
    console.error(chalk.red('\n❌ LinkedIn scraping failed:'), error.message);
    await scraper.close();
    process.exit(1);
  }
}
