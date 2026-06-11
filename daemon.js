#!/usr/bin/env node
const { chromium } = require('playwright');
const fs = require('fs');
const { cdpUrl, eventsFile, pidFile, ensureDataDir } = require('./config');

const MAX_BODY_LENGTH = 4096;
const CONNECT_ATTEMPTS = 10;
const CONNECT_RETRY_DELAY_MS = 500;

let eventsStream;
let requestCounter = 0;
const trackedRequests = new Map();

const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

const writeEvent = event => {
  if (!eventsStream) return;
  eventsStream.write(JSON.stringify({ ts: new Date().toISOString(), ...event }) + '\n');
};

const truncate = text => {
  if (typeof text !== 'string' || text.length <= MAX_BODY_LENGTH) return text;
  return `${text.slice(0, MAX_BODY_LENGTH)}… [truncated, ${text.length} chars total]`;
};

async function connectWithRetry() {
  for (let attempt = 1; attempt <= CONNECT_ATTEMPTS; attempt += 1) {
    try {
      return await chromium.connectOverCDP(cdpUrl);
    } catch (error) {
      if (attempt === CONNECT_ATTEMPTS) throw error;
      await delay(CONNECT_RETRY_DELAY_MS);
    }
  }
}

async function serializeConsoleMessage(message) {
  try {
    const values = await Promise.all(message.args().map(arg => arg.jsonValue()));
    if (values.length === 0) return message.text();
    return values
      .map(value => (typeof value === 'string' ? value : JSON.stringify(value) ?? String(value)))
      .join(' ');
  } catch {
    return message.text();
  }
}

function captureRequestBody(request) {
  try {
    return truncate(request.postData());
  } catch {
    return null;
  }
}

async function captureResponseBody(response) {
  const contentType = response.headers()['content-type'] ?? '';
  if (contentType.includes('text/event-stream')) return '<event-stream body skipped>';
  const isTextual =
    contentType.includes('json') ||
    contentType.includes('xml') ||
    contentType.includes('x-www-form-urlencoded') ||
    contentType.startsWith('text/');
  if (!isTextual) return contentType ? `<non-text body: ${contentType}>` : null;
  try {
    return truncate(await response.text());
  } catch {
    return null;
  }
}

function extractGraphqlOperation(url, requestBody) {
  if (!url.includes('graphql') || !requestBody) return undefined;
  try {
    return JSON.parse(requestBody).operationName ?? undefined;
  } catch {
    return undefined;
  }
}

function attachToPage(page) {
  page.on('console', async message => {
    writeEvent({ type: 'console', level: message.type(), text: await serializeConsoleMessage(message) });
  });

  page.on('pageerror', error => {
    writeEvent({ type: 'pageerror', text: error.stack || error.message });
  });

  page.on('request', request => {
    const resourceType = request.resourceType();
    if (resourceType !== 'fetch' && resourceType !== 'xhr') return;
    requestCounter += 1;
    trackedRequests.set(request, { id: requestCounter, startedAt: Date.now() });
  });

  page.on('response', async response => {
    const request = response.request();
    const tracked = trackedRequests.get(request);
    if (!tracked) return;
    trackedRequests.delete(request);

    const requestBody = captureRequestBody(request);
    writeEvent({
      type: 'network',
      id: tracked.id,
      method: request.method(),
      status: response.status(),
      url: request.url(),
      durationMs: Date.now() - tracked.startedAt,
      graphqlOperation: extractGraphqlOperation(request.url(), requestBody),
      requestHeaders: request.headers(),
      requestBody,
      responseHeaders: response.headers(),
      responseBody: await captureResponseBody(response),
    });
  });

  page.on('requestfailed', request => {
    const tracked = trackedRequests.get(request);
    if (!tracked) return;
    trackedRequests.delete(request);

    writeEvent({
      type: 'network',
      id: tracked.id,
      method: request.method(),
      status: null,
      url: request.url(),
      durationMs: Date.now() - tracked.startedAt,
      failure: request.failure()?.errorText ?? 'unknown failure',
      requestHeaders: request.headers(),
      requestBody: captureRequestBody(request),
    });
  });
}

function shutdown(code) {
  try {
    if (fs.existsSync(pidFile) && fs.readFileSync(pidFile, 'utf-8') === String(process.pid)) {
      fs.rmSync(pidFile, { force: true });
    }
  } catch {}
  process.exit(code);
}

async function main() {
  ensureDataDir();
  fs.writeFileSync(pidFile, String(process.pid));
  eventsStream = fs.createWriteStream(eventsFile, { flags: 'a' });

  const browser = await connectWithRetry();

  browser.contexts().forEach(context => {
    context.pages().forEach(attachToPage);
    context.on('page', attachToPage);
  });

  writeEvent({ type: 'daemon', text: `Daemon connected to ${cdpUrl}, capturing events` });

  browser.on('disconnected', () => shutdown(0));
  process.on('SIGTERM', () => shutdown(0));
  process.on('SIGINT', () => shutdown(0));
}

process.on('uncaughtException', error => {
  writeEvent({ type: 'daemon-error', text: error.stack || error.message });
});

process.on('unhandledRejection', reason => {
  writeEvent({ type: 'daemon-error', text: String(reason?.stack ?? reason) });
});

main().catch(error => {
  writeEvent({ type: 'daemon-error', text: `Failed to start daemon: ${error.message}` });
  shutdown(1);
});
