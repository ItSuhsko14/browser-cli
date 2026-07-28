#!/usr/bin/env node
const { chromium } = require('playwright-core');
const path = require('path');
const { getPage } = require('./get-page');
const { cdpUrl } = require('./config');

async function main() {
  const selector = process.argv[2];
  const outputPath = path.resolve(process.argv[3] || 'screenshot.png');

  const browser = await chromium.connectOverCDP(cdpUrl);
  const contexts = browser.contexts();
  const pages = contexts.flatMap(context => context.pages());

  const page = getPage(pages);

  if (selector) {
    const element = page.locator(selector).first();
    await element.screenshot({ path: outputPath });
  } else {
    await page.screenshot({ path: outputPath, fullPage: true });
  }

  console.log(outputPath);

  await browser.close();
}

main().catch(error => {
  console.error(error.message);
  process.exit(1);
});
