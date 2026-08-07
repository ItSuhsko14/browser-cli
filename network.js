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
  const errorsOnly = process.argv.includes('--errors');
  const entries = selectNetworkEvents(events, { includeAllResourceTypes, errorsOnly });
  const shown = entries.slice(-getTailCount());

  if (shown.length === 0) {
    const hints = [];
    if (!includeAllResourceTypes) hints.push('Use --all to include images, scripts and other assets.');
    if (errorsOnly) hints.push('Run br-network without --errors to see all requests.');
    console.log(`No network requests captured yet.${hints.length ? ' ' + hints.join(' ') : ''}`);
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
