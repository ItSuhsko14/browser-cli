#!/usr/bin/env node
const fs = require('fs');
const { eventsFile, ensureDataDir } = require('./config');

ensureDataDir();
fs.writeFileSync(eventsFile, '');
console.log('Event log cleared.');
