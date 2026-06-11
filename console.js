#!/usr/bin/env node
const { readEvents, getTailCount, formatTime } = require('./events');

const ERROR_LEVELS = new Set(['error', 'warning']);

const isConsoleEvent = event =>
  event.type === 'console' || event.type === 'pageerror' || event.type === 'daemon-error';

const isErrorEvent = event =>
  event.type === 'pageerror' || event.type === 'daemon-error' || ERROR_LEVELS.has(event.level);

const formatEvent = event => {
  const label = event.type === 'console' ? event.level : event.type;
  return `[${formatTime(event.ts)}] [${label}] ${event.text}`;
};

function main() {
  const events = readEvents();
  if (events === null) {
    console.log('No events log found. Run br-start first.');
    return;
  }

  const errorsOnly = process.argv.includes('--errors');
  let entries = events.filter(isConsoleEvent);
  if (errorsOnly) entries = entries.filter(isErrorEvent);

  const shown = entries.slice(-getTailCount());

  if (shown.length === 0) {
    console.log(errorsOnly ? 'No errors captured.' : 'No console messages captured yet.');
    return;
  }

  if (entries.length > shown.length) {
    console.log(`(showing last ${shown.length} of ${entries.length} messages, use --tail N for more)\n`);
  }
  shown.forEach(event => console.log(formatEvent(event)));
}

main();
