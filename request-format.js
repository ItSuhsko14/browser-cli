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

const findEntry = (entries, argument) => {
  if (/^\d+$/.test(argument)) {
    return entries.find(entry => entry.id === Number(argument));
  }
  const matches = entries.filter(entry => entry.url.includes(argument));
  return matches[matches.length - 1];
};

module.exports = { prettyJson, findEntry };
