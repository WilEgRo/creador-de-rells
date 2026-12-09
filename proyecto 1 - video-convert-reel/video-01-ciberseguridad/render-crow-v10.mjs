import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: true, args: ['--hide-scrollbars'] });
const page = await browser.newPage();
await page.setViewport({ width: 1400, height: 1600, deviceScaleFactor: 2 });
await page.goto('file:///M:/opencode/practica%201/marca-ciberseguridad/crow-v10.html', { waitUntil: 'networkidle0' });
await new Promise((r) => setTimeout(r, 400));
await page.screenshot({ path: '../marca-ciberseguridad/crow-v10.png', fullPage: true });
console.log('OK crow-v10.png');
await browser.close();
