#!/usr/bin/env node
const { spawn, execFileSync } = require('child_process');
const fs = require('fs');
const http = require('http');
const path = require('path');
const { cdpPort, cdpUrl, eventsFile, pidFile, chromeUserDataDir, ensureDataDir } = require('./config');

const CDP_READY_TIMEOUT_MS = 15000;
const CDP_POLL_INTERVAL_MS = 250;

const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

function commandExists(command) {
  try {
    execFileSync('which', [command], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

function resolveChromePath() {
  if (process.env.BR_CHROME_PATH) return process.env.BR_CHROME_PATH;

  if (process.platform === 'darwin') {
    return '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  }

  if (process.platform === 'win32') {
    const candidates = [
      'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
      'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    ];
    return candidates.find(candidate => fs.existsSync(candidate)) ?? candidates[0];
  }

  const candidates = ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser'];
  return candidates.find(commandExists) ?? candidates[0];
}

function checkCdpReady() {
  return new Promise(resolve => {
    const request = http.get(`${cdpUrl}/json/version`, response => {
      response.resume();
      resolve(response.statusCode === 200);
    });
    request.on('error', () => resolve(false));
    request.setTimeout(1000, () => {
      request.destroy();
      resolve(false);
    });
  });
}

async function waitForCdp() {
  const deadline = Date.now() + CDP_READY_TIMEOUT_MS;
  while (Date.now() < deadline) {
    if (await checkCdpReady()) return true;
    await delay(CDP_POLL_INTERVAL_MS);
  }
  return false;
}

function stopPreviousDaemon() {
  if (!fs.existsSync(pidFile)) return;
  const pid = Number(fs.readFileSync(pidFile, 'utf-8'));
  if (pid) {
    try {
      process.kill(pid, 'SIGTERM');
      console.log(`Stopped previous daemon (pid ${pid})`);
    } catch {}
  }
  fs.rmSync(pidFile, { force: true });
}

function startChrome(url) {
  const chromePath = resolveChromePath();
  const args = [`--remote-debugging-port=${cdpPort}`, `--user-data-dir=${chromeUserDataDir}`];
  if (url) args.push(url);

  const chrome = spawn(chromePath, args, { stdio: 'ignore', detached: true });
  chrome.on('error', error => {
    console.error(`Failed to start Chrome (${chromePath}): ${error.message}`);
    process.exit(1);
  });
  chrome.unref();
}

function startDaemon() {
  const daemon = spawn(process.execPath, [path.join(__dirname, 'daemon.js')], {
    stdio: 'ignore',
    detached: true,
    env: process.env,
  });
  daemon.unref();
}

async function main() {
  ensureDataDir();
  stopPreviousDaemon();
  fs.writeFileSync(eventsFile, '');

  const url = process.argv[2];
  const alreadyRunning = await checkCdpReady();

  if (alreadyRunning) {
    console.log(`Chrome with remote debugging already running on port ${cdpPort}`);
    if (url) {
      startChrome(url);
      console.log(`Opening: ${url}`);
    }
  } else {
    startChrome(url);
    console.log(`Starting Chrome with remote debugging on port ${cdpPort}`);
    if (url) console.log(`Opening: ${url}`);
  }

  const ready = await waitForCdp();
  if (!ready) {
    console.error(`Chrome did not become ready on port ${cdpPort} within ${CDP_READY_TIMEOUT_MS / 1000}s`);
    process.exit(1);
  }

  startDaemon();
  console.log(`Capture daemon started — events logged to ${eventsFile}`);
  console.log('Use br-console, br-network, br-request to inspect captured events.');
}

main().catch(error => {
  console.error(error.message);
  process.exit(1);
});
