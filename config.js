const os = require('os');
const path = require('path');
const fs = require('fs');

const cdpPort = Number(process.env.BR_PORT) || 9222;
const cdpUrl = `http://localhost:${cdpPort}`;

const dataDir = path.join(os.homedir(), '.browser-cli');
const eventsFile = path.join(dataDir, 'events.jsonl');
const pidFile = path.join(dataDir, 'daemon.pid');
const chromeUserDataDir = path.join(os.homedir(), '.chrome-debug');

const ensureDataDir = () => fs.mkdirSync(dataDir, { recursive: true });

module.exports = { cdpPort, cdpUrl, dataDir, eventsFile, pidFile, chromeUserDataDir, ensureDataDir };
