#!/usr/bin/env node
const { chromium } = require('playwright-core');
const { getPage } = require('./get-page');
const { cdpUrl } = require('./config');

async function main() {
  const expression = process.argv[2];
  if (!expression) {
    console.error('Usage: br-eval "<javascript expression>" [--all]');
    console.error('');
    console.error('Evaluates a JS expression in the active tab and prints the result.');
    console.error('Use --json to force JSON.stringify on non-string results.');
    console.error('');
    console.error('Examples:');
    console.error('  br-eval "document.title"');
    console.error('  br-eval "getComputedStyle(document.querySelector(\'#hero\')).color"');
    console.error('  br-eval "document.querySelectorAll(\'img\').length"');
    console.error('  br-eval "JSON.stringify({w: innerWidth, h: innerHeight})"');
    console.error('  br-eval "localStorage.getItem(\'token\') ? \'auth\' : \'guest\'"');
    process.exit(1);
  }

  const forceJson = process.argv.includes('--json');

  const browser = await chromium.connectOverCDP(cdpUrl);
  const contexts = browser.contexts();
  const pages = contexts.flatMap(context => context.pages());
  const page = getPage(pages);

  const result = await page.evaluate(expression);

  if (typeof result === 'string' && !forceJson) {
    console.log(result);
  } else {
    console.log(JSON.stringify(result, null, 2));
  }

  await browser.close();
}

main().catch(error => {
  console.error(error.message);
  process.exit(1);
});
