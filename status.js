#!/usr/bin/env node
const fs = require('fs');
const http = require('http');
const { cdpUrl, cdpPort, pidFile } = require('./config');
const { readEvents, formatTime } = require('./events');

function fetchChromeVersion() {
  return new Promise(resolve => {
    const request = http.get(`${cdpUrl}/json/version`, response => {
      let body = '';
      response.on('data', chunk => (body += chunk));
      response.on('end', () => {
        try {
          resolve(JSON.parse(body).Browser);
        } catch {
          resolve(null);
        }
      });
    });
    request.on('error', () => resolve(null));
    request.setTimeout(1000, () => {
      request.destroy();
      resolve(null);
    });
  });
}

function getDaemonPid() {
  if (!fs.existsSync(pidFile)) return null;
  const pid = Number(fs.readFileSync(pidFile, 'utf-8'));
  if (!pid) return null;
  try {
    process.kill(pid, 0);
    return pid;
  } catch {
    return null;
  }
}

async function main() {
  const chromeVersion = await fetchChromeVersion();
  console.log(
    chromeVersion
      ? `Chrome: running on port ${cdpPort} (${chromeVersion})`
      : `Chrome: not reachable on port ${cdpPort} — run br-start`,
  );

  const daemonPid = getDaemonPid();
  console.log(daemonPid ? `Daemon: running (pid ${daemonPid})` : 'Daemon: not running — run br-start');

  const events = readEvents();
  if (events === null || events.length === 0) {
    console.log('Events: none captured');
    return;
  }

  const countsByType = {};
  events.forEach(event => {
    countsByType[event.type] = (countsByType[event.type] ?? 0) + 1;
  });
  const summary = Object.entries(countsByType)
    .map(([type, count]) => `${type}: ${count}`)
    .join(', ');

  console.log(`Events: ${events.length} total (${summary})`);
  console.log(`Last event: ${formatTime(events[events.length - 1].ts)}`);
}

main();
