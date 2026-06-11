#!/usr/bin/env node
const { chromium } = require('playwright');

async function main() {
  const browser = await chromium.connectOverCDP('http://localhost:9222');
  const contexts = browser.contexts();
  const pages = contexts.flatMap(context => context.pages());

  pages.forEach((page, index) => {
    console.log(`[${index}] ${page.url()}`);
  });

  await browser.close();
}

main().catch(error => {
  console.error(error.message);
  process.exit(1);
});
