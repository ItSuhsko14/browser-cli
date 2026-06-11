#!/usr/bin/env node
const { readEvents, formatTime } = require('./events');

const prettyJson = value => {
  if (value == null) return null;
  if (typeof value === 'string') {
    try {
      return JSON.stringify(JSON.parse(value), null, 2);
    } catch {
      return value;
    }
  }
  return JSON.stringify(value, null, 2);
};

function findEntry(entries, argument) {
  if (/^\d+$/.test(argument)) {
    return entries.find(entry => entry.id === Number(argument));
  }
  const matches = entries.filter(entry => entry.url.includes(argument));
  return matches[matches.length - 1];
}

function printEntry(entry) {
  const status = entry.failure ? `FAILED(${entry.failure})` : entry.status;
  console.log(`#${entry.id} [${entry.method}] ${status} ${entry.url}`);
  console.log(`Time: ${formatTime(entry.ts)}, duration: ${entry.durationMs}ms`);
  if (entry.graphqlOperation) console.log(`GraphQL operation: ${entry.graphqlOperation}`);

  console.log(`\nRequest Headers: ${prettyJson(entry.requestHeaders)}`);
  if (entry.requestBody) console.log(`\nRequest Body: ${prettyJson(entry.requestBody)}`);
  if (entry.responseHeaders) console.log(`\nResponse Headers: ${prettyJson(entry.responseHeaders)}`);
  if (entry.responseBody != null) console.log(`\nResponse Body: ${prettyJson(entry.responseBody)}`);
}

function main() {
  const argument = process.argv[2];
  if (!argument) {
    console.error('Usage: br-request <id | url-pattern>');
    process.exit(1);
  }

  const events = readEvents();
  if (events === null) {
    console.log('No events log found. Run br-start first.');
    return;
  }

  const entries = events.filter(event => event.type === 'network');
  const entry = findEntry(entries, argument);

  if (!entry) {
    console.log(`No request matching "${argument}" found. Run br-network to list captured requests.`);
    return;
  }

  printEntry(entry);
}

main();
