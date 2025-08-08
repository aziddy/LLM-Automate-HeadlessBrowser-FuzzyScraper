import { chromium, firefox, webkit } from 'playwright';
import { CONFIG } from '../config/environment.js';
import chalk from 'chalk';

export class BrowserManager {
  constructor() {
    this.browser = null;
    this.context = null;
    this.pages = new Set();
  }

  async launch(options = {}) {
    try {
      const browserType = this.getBrowserType();
      
      const launchOptions = {
        headless: options.headless ?? CONFIG.HEADLESS,
        timeout: CONFIG.BROWSER_TIMEOUT,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--no-first-run',
          '--disable-blink-features=AutomationControlled',
          '--disable-features=VizDisplayCompositor',
          '--disable-web-security',
          '--disable-features=TranslateUI',
          '--disable-ipc-flooding-protection',
          '--disable-renderer-backgrounding',
          '--disable-backgrounding-occluded-windows',
          '--disable-client-side-phishing-detection',
          '--disable-component-update',
          '--disable-default-apps',
          '--disable-hang-monitor',
          '--disable-popup-blocking',
          '--disable-prompt-on-repost',
          '--disable-sync',
          '--metrics-recording-only',
          '--no-default-browser-check',
          '--no-pings',
          '--password-store=basic',
          '--use-mock-keychain',
          '--enable-blink-features=IdleDetection',
          '--export-tagged-pdf'
        ],
        ...options
      };

      console.log(chalk.blue(`🚀 Launching ${CONFIG.BROWSER_TYPE} browser...`));
      this.browser = await browserType.launch(launchOptions);
      
      this.context = await this.browser.newContext({
        viewport: { width: 1920, height: 1080 },
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0.0.0 Safari/537.36',
        locale: 'en-US',
        timezoneId: 'America/New_York',
        extraHTTPHeaders: {
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7',
          'Accept-Language': 'en-US,en;q=0.9',
          'Accept-Encoding': 'gzip, deflate, br, zstd',
          'DNT': '1',
          'Upgrade-Insecure-Requests': '1',
          'Sec-Fetch-Dest': 'document',
          'Sec-Fetch-Mode': 'navigate',
          'Sec-Fetch-Site': 'none',
          'Sec-Fetch-User': '?1',
          'sec-ch-ua': '"Not)A;Brand";v="8", "Chromium";v="138", "Google Chrome";v="138"',
          'sec-ch-ua-arch': '"arm"',
          'sec-ch-ua-bitness': '"64"',
          'sec-ch-ua-form-factors': '"Desktop"',
          'sec-ch-ua-full-version': '"138.0.7204.184"',
          'sec-ch-ua-full-version-list': '"Not)A;Brand";v="8.0.0.0", "Chromium";v="138.0.7204.184", "Google Chrome";v="138.0.7204.184"',
          'sec-ch-ua-mobile': '?0',
          'sec-ch-ua-model': '""',
          'sec-ch-ua-platform': '"macOS"',
          'sec-ch-ua-platform-version': '"15.5.0"'
        }
      });

      console.log(chalk.green('✅ Browser launched successfully'));
      return this.context;
    } catch (error) {
      console.error(chalk.red('❌ Failed to launch browser:'), error.message);
      throw error;
    }
  }

  getBrowserType() {
    switch (CONFIG.BROWSER_TYPE.toLowerCase()) {
      case 'firefox':
        return firefox;
      case 'webkit':
        return webkit;
      case 'chromium':
      default:
        return chromium;
    }
  }

  async newPage(options = {}) {
    if (!this.context) {
      throw new Error('Browser context not initialized. Call launch() first.');
    }

    const page = await this.context.newPage();
    this.pages.add(page);

    // Set up page defaults
    await page.setDefaultTimeout(CONFIG.BROWSER_TIMEOUT);
    await page.setDefaultNavigationTimeout(CONFIG.BROWSER_TIMEOUT);

    // Configure resource blocking based on options and config
    await this.configureResourceBlocking(page, options);

    // Add stealth scripts to hide automation
    if (CONFIG.STEALTH_MODE) {
      await this.addStealthScripts(page);
    }

    if (CONFIG.DEBUG) {
      page.on('console', msg => console.log(chalk.gray(`Browser console: ${msg.text()}`)));
      page.on('pageerror', error => console.error(chalk.red(`Page error: ${error.message}`)));
    }

    return page;
  }

  async configureResourceBlocking(page, options = {}) {
    const {
      blockImages = !CONFIG.LOAD_IMAGES,
      blockCSS = false,  // Never block CSS by default
      blockJS = false,   // Never block JS by default
      blockFonts = false,
      blockMedia = !CONFIG.LOAD_IMAGES,
      fullRender = false // Override to load everything
    } = options;

    // If fullRender is true, don't block anything
    if (fullRender || !CONFIG.BLOCK_RESOURCES) {
      console.log(chalk.blue('🎨 Full rendering mode enabled (CSS, JS, images loaded)'));
      return;
    }

    await page.route('**/*', (route) => {
      const resourceType = route.request().resourceType();
      const url = route.request().url();
      
      let shouldBlock = false;

      switch (resourceType) {
        case 'image':
          shouldBlock = blockImages;
          break;
        case 'stylesheet':
          shouldBlock = blockCSS;
          break;
        case 'script':
          shouldBlock = blockJS;
          break;
        case 'font':
          shouldBlock = blockFonts;
          break;
        case 'media':
          shouldBlock = blockMedia;
          break;
        default:
          shouldBlock = false;
      }

      if (shouldBlock) {
        if (CONFIG.VERBOSE) {
          console.log(chalk.gray(`🚫 Blocked ${resourceType}: ${url.substring(0, 80)}...`));
        }
        route.abort();
      } else {
        route.continue();
      }
    });

    const blockedTypes = [];
    if (blockImages) blockedTypes.push('images');
    if (blockCSS) blockedTypes.push('CSS');
    if (blockJS) blockedTypes.push('JavaScript');
    if (blockFonts) blockedTypes.push('fonts');
    if (blockMedia) blockedTypes.push('media');

    if (blockedTypes.length > 0) {
      console.log(chalk.yellow(`⚡ Performance mode: blocking ${blockedTypes.join(', ')}`));
    } else {
      console.log(chalk.blue('🎨 Full rendering mode enabled'));
    }
  }

  async addStealthScripts(page) {
    // Stealth scripts to hide automation traces
    await page.addInitScript(() => {
      // Remove webdriver property
      delete navigator.__proto__.webdriver;
      
      // Override the plugins property to use a custom getter
      Object.defineProperty(navigator, 'plugins', {
        get: () => [
          {
            0: {
              type: "application/x-google-chrome-pdf",
              suffixes: "pdf",
              description: "Portable Document Format",
              enabledPlugin: Plugin
            },
            description: "Portable Document Format",
            filename: "internal-pdf-viewer",
            length: 1,
            name: "Chrome PDF Plugin"
          },
          {
            0: {
              type: "application/pdf",
              suffixes: "pdf",
              description: "",
              enabledPlugin: Plugin
            },
            description: "",
            filename: "mhjfbmdgcfjbbpaeojofohoefgiehjai",
            length: 1,
            name: "Chrome PDF Viewer"
          }
        ]
      });

      // Override the languages property to use a custom getter
      Object.defineProperty(navigator, 'languages', {
        get: () => ['en-US', 'en']
      });

      // Override the webdriver property
      Object.defineProperty(navigator, 'webdriver', {
        get: () => undefined
      });

      // Mock permissions API
      const originalQuery = window.navigator.permissions.query;
      window.navigator.permissions.query = (parameters) => (
        parameters.name === 'notifications' ?
          Promise.resolve({ state: Notification.permission }) :
          originalQuery(parameters)
      );

      // Hide automation indicators
      Object.defineProperty(navigator, 'hardwareConcurrency', {
        get: () => 8
      });

      Object.defineProperty(navigator, 'deviceMemory', {
        get: () => 8
      });

      // Mock chrome runtime
      if (!window.chrome) {
        window.chrome = {};
      }
      if (!window.chrome.runtime) {
        window.chrome.runtime = {
          onConnect: {
            addListener: () => {},
            removeListener: () => {}
          },
          onMessage: {
            addListener: () => {},
            removeListener: () => {}
          }
        };
      }

      // Override screen dimensions to common values
      Object.defineProperty(screen, 'width', { get: () => 1920 });
      Object.defineProperty(screen, 'height', { get: () => 1080 });
      Object.defineProperty(screen, 'availWidth', { get: () => 1920 });
      Object.defineProperty(screen, 'availHeight', { get: () => 1050 });

      // Add realistic touch support
      Object.defineProperty(navigator, 'maxTouchPoints', {
        get: () => 0
      });
    });
  }

  async closePage(page) {
    if (this.pages.has(page)) {
      await page.close();
      this.pages.delete(page);
    }
  }

  async close() {
    try {
      // Close all pages
      for (const page of this.pages) {
        await page.close();
      }
      this.pages.clear();

      // Close context and browser
      if (this.context) {
        await this.context.close();
      }
      if (this.browser) {
        await this.browser.close();
      }

      console.log(chalk.green('✅ Browser closed successfully'));
    } catch (error) {
      console.error(chalk.red('❌ Error closing browser:'), error.message);
    }
  }

  async takeScreenshot(page, filename = null) {
    if (!CONFIG.SAVE_SCREENSHOTS) return null;

    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const screenshotPath = filename || `screenshot-${timestamp}.png`;
      
      await page.screenshot({ 
        path: `${CONFIG.OUTPUT_DIR}/${screenshotPath}`,
        fullPage: true 
      });
      
      console.log(chalk.blue(`📸 Screenshot saved: ${screenshotPath}`));
      return screenshotPath;
    } catch (error) {
      console.error(chalk.red('❌ Failed to take screenshot:'), error.message);
      return null;
    }
  }

  async waitForPageLoad(page, options = {}) {
    const { waitUntil = 'domcontentloaded', timeout = CONFIG.BROWSER_TIMEOUT } = options;
    
    try {
      await page.waitForLoadState(waitUntil, { timeout });
      
      // Additional wait for dynamic content
      if (options.waitForSelector) {
        await page.waitForSelector(options.waitForSelector, { timeout });
      }
      
      // Wait for network to be idle
      if (options.waitForNetworkIdle) {
        await page.waitForLoadState('networkidle', { timeout });
      }
      
    } catch (error) {
      console.warn(chalk.yellow(`⚠️ Page load timeout: ${error.message}`));
    }
  }

  async randomDelay(min = 1000, max = 3000) {
    const delay = Math.floor(Math.random() * (max - min + 1)) + min;
    await new Promise(resolve => setTimeout(resolve, delay));
  }

  // Human-like interaction methods
  async humanType(page, selector, text, options = {}) {
    const {
      minDelay = 50,
      maxDelay = 150,
      mistakes = true,
      mistakeChance = 0.05
    } = options;

    const element = await page.locator(selector).first();
    await element.focus();
    await this.randomDelay(200, 500); // Think before typing
    
    // Clear existing text
    await element.selectText();
    await this.randomDelay(100, 200);
    
    for (let i = 0; i < text.length; i++) {
      const char = text[i];
      
      // Random typing mistakes
      if (mistakes && Math.random() < mistakeChance && i > 0) {
        // Type wrong character
        const wrongChar = String.fromCharCode(97 + Math.floor(Math.random() * 26));
        await element.type(wrongChar);
        await this.randomDelay(100, 300);
        
        // Backspace to correct
        await page.keyboard.press('Backspace');
        await this.randomDelay(100, 200);
      }
      
      // Type the correct character
      await element.type(char);
      
      // Random delay between keystrokes
      const delay = Math.floor(Math.random() * (maxDelay - minDelay + 1)) + minDelay;
      await new Promise(resolve => setTimeout(resolve, delay));
    }
    
    await this.randomDelay(300, 800); // Pause after typing
  }

  async humanClick(page, selector, options = {}) {
    const {
      moveToElement = true,
      randomOffset = true,
      doubleClick = false
    } = options;

    const element = await page.locator(selector).first();
    
    if (moveToElement) {
      // Move mouse to element with human-like curve
      await element.hover();
      await this.randomDelay(100, 300);
    }
    
    if (randomOffset) {
      // Click with slight random offset to look more human
      const box = await element.boundingBox();
      if (box) {
        const offsetX = (Math.random() - 0.5) * 10; // ±5px offset
        const offsetY = (Math.random() - 0.5) * 10;
        await page.mouse.click(
          box.x + box.width / 2 + offsetX,
          box.y + box.height / 2 + offsetY
        );
      } else {
        await element.click();
      }
    } else {
      await element.click();
    }
    
    if (doubleClick) {
      await this.randomDelay(50, 150);
      await element.click();
    }
    
    await this.randomDelay(200, 500); // Wait after click
  }

  async humanScroll(page, direction = 'down', amount = 3) {
    const scrollAmount = direction === 'down' ? amount * 100 : -amount * 100;
    
    // Simulate scroll wheel with multiple small scrolls
    for (let i = 0; i < amount; i++) {
      await page.mouse.wheel(0, scrollAmount / amount);
      await this.randomDelay(50, 150);
    }
    
    await this.randomDelay(300, 700); // Pause after scrolling
  }

  async simulateHumanBehavior(page) {
    // Random mouse movements to appear more human
    const viewport = page.viewportSize();
    if (viewport) {
      for (let i = 0; i < 2; i++) {
        const x = Math.random() * viewport.width;
        const y = Math.random() * viewport.height;
        await page.mouse.move(x, y);
        await this.randomDelay(500, 1500);
      }
    }
    
    // Random scroll to simulate reading
    if (Math.random() > 0.5) {
      await this.humanScroll(page, 'down', Math.floor(Math.random() * 3) + 1);
      await this.randomDelay(1000, 2000);
      await this.humanScroll(page, 'up', 1);
    }
  }

  // Convenience methods for different rendering modes
  async newFullRenderPage() {
    return await this.newPage({ fullRender: true });
  }

  async newFastPage() {
    return await this.newPage({ 
      blockImages: true,
      blockMedia: true,
      blockFonts: true 
    });
  }

  async newMinimalPage() {
    return await this.newPage({ 
      blockImages: true,
      blockMedia: true,
      blockFonts: true,
      blockCSS: true 
    });
  }
}
