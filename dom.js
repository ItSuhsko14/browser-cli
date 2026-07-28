#!/usr/bin/env node
const { chromium } = require('playwright-core');
const { getPage } = require('./get-page');
const { cdpUrl } = require('./config');

async function main() {
  const browser = await chromium.connectOverCDP(cdpUrl);
  const contexts = browser.contexts();
  const pages = contexts.flatMap(context => context.pages());

  const page = getPage(pages);

  console.log(`URL: ${page.url()}`);
  console.log(`Title: ${await page.title()}\n`);

  const selector = process.argv[2];
  const html = await page.evaluate((sel) => {
    const element = sel ? document.querySelector(sel) : document.documentElement;
    return element ? element.outerHTML : `Element not found: ${sel}`;
  }, selector);
  console.log(html);

  await browser.close();
}

main().catch(error => {
  console.error(error.message);
  process.exit(1);
});
