#!/usr/bin/env node
const { readEvents, getTailCount, formatTime } = require('./events');

const MAX_URL_LENGTH = 120;

const shortenUrl = url => {
  try {
    const parsed = new URL(url);
    const pathWithQuery = parsed.pathname + parsed.search;
    return pathWithQuery.length > MAX_URL_LENGTH ? pathWithQuery.slice(0, MAX_URL_LENGTH) + '…' : pathWithQuery;
  } catch {
    return url;
  }
};

const formatEntry = event => {
  const status = event.failure ? `FAILED(${event.failure})` : event.status;
  const operation = event.graphqlOperation ? ` → ${event.graphqlOperation}` : '';
  const duration = event.durationMs != null ? ` (${event.durationMs}ms)` : '';
  const type = event.resourceType ? ` {${event.resourceType}}` : '';
  return `[${formatTime(event.ts)}] #${event.id}${type} [${event.method}] ${status} ${shortenUrl(event.url)}${operation}${duration}`;
};

function main() {
  const events = readEvents();
  if (events === null) {
    console.log('No events log found. Run br-start first.');
    return;
  }

  const entries = events
    .filter(event => event.type === 'network')
    .sort((firstEntry, secondEntry) => firstEntry.id - secondEntry.id);
  const shown = entries.slice(-getTailCount());

  if (shown.length === 0) {
    console.log('No network requests captured yet.');
    return;
  }

  if (entries.length > shown.length) {
    console.log(`(showing last ${shown.length} of ${entries.length} requests, use --tail N for more)\n`);
  }
  shown.forEach(event => console.log(formatEntry(event)));
  console.log('\nUse br-request <id> for full request/response details.');
}

main();
