const fs = require('fs');
const { eventsFile } = require('./config');

const readEvents = () => {
  if (!fs.existsSync(eventsFile)) return null;
  return fs
    .readFileSync(eventsFile, 'utf-8')
    .split('\n')
    .filter(line => line.trim())
    .map(line => {
      try {
        return JSON.parse(line);
      } catch {
        return null;
      }
    })
    .filter(Boolean);
};

const getTailCount = (defaultCount = 50) => {
  const flagIndex = process.argv.indexOf('--tail');
  if (flagIndex === -1) return defaultCount;
  const value = Number(process.argv[flagIndex + 1]);
  return Number.isInteger(value) && value > 0 ? value : defaultCount;
};

const formatTime = isoTimestamp => new Date(isoTimestamp).toLocaleTimeString('en-GB');

module.exports = { readEvents, getTailCount, formatTime };
