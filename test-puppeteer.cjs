const puppeteer = require('puppeteer');

(async () => {
  const browser = await puppeteer.launch({ args: ['--no-sandbox'] });
  const page = await browser.newPage();
  
  page.on('console', msg => console.log('BROWSER CONSOLE:', msg.text()));
  page.on('requestfailed', request => {
    console.log('REQUEST FAILED:', request.url(), request.failure()?.errorText);
  });
  page.on('response', response => {
    if (!response.ok()) console.log('RESPONSE NOT OK:', response.url(), response.status());
  });
  
  await page.goto('http://localhost:3000/#/report', { waitUntil: 'networkidle0' }).catch(console.error);
  await new Promise(r => setTimeout(r, 1000));
  await page.goto('http://localhost:3000/#/queue', { waitUntil: 'networkidle0' }).catch(console.error);
  await new Promise(r => setTimeout(r, 1000));
  await page.goto('http://localhost:3000/#/dashboard', { waitUntil: 'networkidle0' }).catch(console.error);
  await new Promise(r => setTimeout(r, 1000));
  
  await new Promise(r => setTimeout(r, 2000));
  await browser.close();
  console.log('Puppeteer done');
})();
