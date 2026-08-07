const MAX_URL_LENGTH = 120;
const API_RESOURCE_TYPES = ['fetch', 'xhr'];

const shortenUrl = url => {
  try {
    const parsed = new URL(url);
    const pathWithQuery = parsed.pathname + parsed.search;
    return pathWithQuery.length > MAX_URL_LENGTH ? pathWithQuery.slice(0, MAX_URL_LENGTH) + '…' : pathWithQuery;
  } catch {
    return url;
  }
};

const isApiRequest = event => !event.resourceType || API_RESOURCE_TYPES.includes(event.resourceType);

const isFailedRequest = event => event.failure != null || (event.status != null && event.status >= 400);

const formatEntry = (event, formatTime) => {
  const status = event.failure ? `FAILED(${event.failure})` : event.status;
  const operation = event.graphqlOperation ? ` → ${event.graphqlOperation}` : '';
  const duration = event.durationMs != null ? ` (${event.durationMs}ms)` : '';
  const type = event.resourceType ? ` {${event.resourceType}}` : '';
  return `[${formatTime(event.ts)}] #${event.id}${type} [${event.method}] ${status} ${shortenUrl(event.url)}${operation}${duration}`;
};

const selectNetworkEvents = (events, { includeAllResourceTypes, errorsOnly }) =>
  events
    .filter(event => event.type === 'network')
    .filter(event => includeAllResourceTypes || isApiRequest(event))
    .filter(event => !errorsOnly || isFailedRequest(event))
    .sort((firstEntry, secondEntry) => firstEntry.id - secondEntry.id);

module.exports = { shortenUrl, isApiRequest, isFailedRequest, formatEntry, selectNetworkEvents, API_RESOURCE_TYPES };
