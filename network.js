#!/usr/bin/env node
const { readEvents, getTailCount, formatTime } = require('./events');
const { formatEntry, selectNetworkEvents } = require('./network-format');

function main() {
  const events = readEvents();
  if (events === null) {
    console.log('No events log found. Run br-start first.');
    return;
  }

  const includeAllResourceTypes = process.argv.includes('--all');
  const entries = selectNetworkEvents(events, { includeAllResourceTypes });
  const shown = entries.slice(-getTailCount());

  if (shown.length === 0) {
    const hint = includeAllResourceTypes ? '' : ' Use --all to include images, scripts and other assets.';
    console.log(`No network requests captured yet.${hint}`);
    return;
  }

  if (entries.length > shown.length) {
    console.log(`(showing last ${shown.length} of ${entries.length} requests, use --tail N for more)\n`);
  }
  shown.forEach(event => console.log(formatEntry(event, formatTime)));

  if (!includeAllResourceTypes) {
    const assetCount = selectNetworkEvents(events, { includeAllResourceTypes: true }).length - entries.length;
    if (assetCount > 0) console.log(`\n(${assetCount} asset requests hidden, use --all to show them)`);
  }
  console.log('\nUse br-request <id> for full request/response details.');
}

main();
