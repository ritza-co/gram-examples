const { chromium } = require('playwright');

async function createFusionAuthApplication() {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    // Navigate to FusionAuth admin interface
    console.log('Navigating to FusionAuth admin interface...');
    await page.goto('https://fusionauth.ritza.io/admin');

    // Wait for login page to load
    await page.waitForSelector('input[name="loginId"]', { timeout: 10000 });
    
    console.log('Please log in to FusionAuth admin interface manually...');
    console.log('Once logged in, press Enter to continue...');
    
    // Wait for user to log in manually
    await new Promise(resolve => {
      process.stdin.once('data', resolve);
    });

    // Navigate to Applications section
    console.log('Navigating to Applications...');
    await page.waitForSelector('text=Applications', { timeout: 10000 });
    await page.click('text=Applications');

    // Click "Add" button to create new application
    await page.waitForSelector('button:has-text("Add")', { timeout: 5000 });
    await page.click('button:has-text("Add")');

    // Fill in application details
    console.log('Creating new application...');
    
    // Application name
    await page.fill('input[name="name"]', 'Push Advisor API');
    
    // Set OAuth configuration
    console.log('Configuring OAuth settings...');
    
    // Enable OAuth
    const oauthTab = page.locator('text=OAuth');
    if (await oauthTab.isVisible()) {
      await oauthTab.click();
    }
    
    // Enable Authorization Code grant
    await page.check('input[value="authorization_code"]');
    
    // Set redirect URLs
    await page.fill('textarea[name="oauthConfiguration.authorizedRedirectURLs"]', 
      'https://canpushtoprod.abdulbaaridavids04.workers.dev/callback\nhttps://localhost:8787/callback');
    
    // Set authorized origins
    await page.fill('textarea[name="oauthConfiguration.authorizedOriginURLs"]', 
      'https://canpushtoprod.abdulbaaridavids04.workers.dev\nhttps://localhost:8787');

    // Save the application
    console.log('Saving application...');
    await page.click('button:has-text("Save")');
    
    // Wait for success message or redirect
    await page.waitForTimeout(2000);
    
    // Try to extract the client ID and secret
    console.log('Attempting to extract Client ID and Secret...');
    
    // Look for the client ID in the OAuth tab
    const clientIdElement = await page.locator('input[name="oauthConfiguration.clientId"]');
    const clientSecretElement = await page.locator('input[name="oauthConfiguration.clientSecret"]');
    
    let clientId = '';
    let clientSecret = '';
    
    if (await clientIdElement.isVisible()) {
      clientId = await clientIdElement.inputValue();
    }
    
    if (await clientSecretElement.isVisible()) {
      clientSecret = await clientSecretElement.inputValue();
    }

    console.log('\n=== APPLICATION CREATED SUCCESSFULLY ===');
    console.log('Application Name: Push Advisor API');
    console.log('Client ID:', clientId || 'Please copy from FusionAuth interface');
    console.log('Client Secret:', clientSecret || 'Please copy from FusionAuth interface');
    console.log('\nAuthorized Redirect URLs:');
    console.log('- https://canpushtoprod.abdulbaaridavids04.workers.dev/callback');
    console.log('- https://localhost:8787/callback');
    console.log('\nAuthorized Origin URLs:');
    console.log('- https://canpushtoprod.abdulbaaridavids04.workers.dev');
    console.log('- https://localhost:8787');
    console.log('=========================================\n');

    return { clientId, clientSecret };

  } catch (error) {
    console.error('Error creating FusionAuth application:', error);
    throw error;
  } finally {
    // Keep browser open for manual verification
    console.log('Browser will remain open for manual verification...');
    console.log('Press Enter to close the browser...');
    await new Promise(resolve => {
      process.stdin.once('data', resolve);
    });
    
    await browser.close();
  }
}

// Run the automation
if (require.main === module) {
  createFusionAuthApplication()
    .then((credentials) => {
      console.log('FusionAuth application creation completed!');
      if (credentials.clientId) {
        console.log('Next steps:');
        console.log('1. Update your API configuration with the new Client ID and Secret');
        console.log('2. Test the OAuth flow with your application');
      }
    })
    .catch(error => {
      console.error('Failed to create FusionAuth application:', error);
      process.exit(1);
    });
}

module.exports = { createFusionAuthApplication };