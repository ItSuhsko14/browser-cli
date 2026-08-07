const test = require('node:test');
const assert = require('node:assert');
const { shortenUrl, isApiRequest, isFailedRequest, formatEntry, selectNetworkEvents } = require('../network-format');

const stubFormatTime = () => '12:03:45';

const networkEvent = overrides => ({
  type: 'network',
  id: 1,
  ts: '2026-07-28T12:03:45.000Z',
  method: 'GET',
  status: 200,
  url: 'https://example.com/api/users',
  resourceType: 'fetch',
  durationMs: 134,
  ...overrides,
});

test.describe('shortenUrl', () => {
  test('keeps the path and query, dropping the origin', () => {
    assert.strictEqual(shortenUrl('https://example.com/api/users?page=2'), '/api/users?page=2');
  });

  test('truncates paths longer than the limit', () => {
    const longPath = '/api/' + 'a'.repeat(200);

    const result = shortenUrl(`https://example.com${longPath}`);

    assert.strictEqual(result.length, 121);
    assert.ok(result.endsWith('…'));
  });

  test('returns the input unchanged when it is not a valid url', () => {
    assert.strictEqual(shortenUrl('not a url'), 'not a url');
  });
});

test.describe('isApiRequest', () => {
  test('accepts fetch and xhr requests', () => {
    assert.strictEqual(isApiRequest({ resourceType: 'fetch' }), true);
    assert.strictEqual(isApiRequest({ resourceType: 'xhr' }), true);
  });

  test('rejects asset requests', () => {
    assert.strictEqual(isApiRequest({ resourceType: 'image' }), false);
    assert.strictEqual(isApiRequest({ resourceType: 'script' }), false);
  });

  test('accepts events logged before resourceType was captured', () => {
    assert.strictEqual(isApiRequest({}), true);
  });
});

test.describe('formatEntry', () => {
  test('renders id, type, method, status, path and duration', () => {
    const result = formatEntry(networkEvent(), stubFormatTime);

    assert.strictEqual(result, '[12:03:45] #1 {fetch} [GET] 200 /api/users (134ms)');
  });

  test('renders the failure reason instead of a status', () => {
    const result = formatEntry(networkEvent({ status: null, failure: 'net::ERR_CONNECTION_REFUSED' }), stubFormatTime);

    assert.ok(result.includes('FAILED(net::ERR_CONNECTION_REFUSED)'));
  });

  test('appends the graphql operation name', () => {
    const result = formatEntry(networkEvent({ graphqlOperation: 'GetUsers' }), stubFormatTime);

    assert.ok(result.includes('→ GetUsers'));
  });

  test('omits the duration when it is missing', () => {
    const result = formatEntry(networkEvent({ durationMs: null }), stubFormatTime);

    assert.ok(!result.includes('ms)'));
  });
});

test.describe('isFailedRequest', () => {
  test('flags network failures', () => {
    assert.strictEqual(isFailedRequest({ failure: 'net::ERR_CONNECTION_REFUSED' }), true);
  });

  test('flags 4xx and 5xx responses', () => {
    assert.strictEqual(isFailedRequest({ status: 400 }), true);
    assert.strictEqual(isFailedRequest({ status: 404 }), true);
    assert.strictEqual(isFailedRequest({ status: 500 }), true);
    assert.strictEqual(isFailedRequest({ status: 503 }), true);
  });

  test('does not flag successful requests', () => {
    assert.strictEqual(isFailedRequest({ status: 200 }), false);
    assert.strictEqual(isFailedRequest({ status: 301 }), false);
  });

  test('does not flag pending requests (null status, no failure)', () => {
    assert.strictEqual(isFailedRequest({ status: null }), false);
  });
});

test.describe('selectNetworkEvents', () => {
  test('drops non-network events and sorts by id', () => {
    const events = [
      networkEvent({ id: 2 }),
      { type: 'console', level: 'log', text: 'hello' },
      networkEvent({ id: 1 }),
    ];

    const result = selectNetworkEvents(events, { includeAllResourceTypes: false });

    assert.deepStrictEqual(
      result.map(entry => entry.id),
      [1, 2],
    );
  });

  test('hides asset requests by default', () => {
    const events = [networkEvent({ id: 1 }), networkEvent({ id: 2, resourceType: 'image' })];

    const result = selectNetworkEvents(events, { includeAllResourceTypes: false });

    assert.deepStrictEqual(
      result.map(entry => entry.id),
      [1],
    );
  });

  test('includes asset requests when asked for all resource types', () => {
    const events = [networkEvent({ id: 1 }), networkEvent({ id: 2, resourceType: 'image' })];

    const result = selectNetworkEvents(events, { includeAllResourceTypes: true });

    assert.strictEqual(result.length, 2);
  });

  test('shows only failed requests when errorsOnly is true', () => {
    const events = [
      networkEvent({ id: 1, status: 200 }),
      networkEvent({ id: 2, status: 500 }),
      networkEvent({ id: 3, status: 404 }),
      networkEvent({ id: 4, failure: 'net::ERR_CONNECTION_REFUSED', status: null }),
    ];

    const result = selectNetworkEvents(events, { includeAllResourceTypes: false, errorsOnly: true });

    assert.deepStrictEqual(
      result.map(entry => entry.id),
      [2, 3, 4],
    );
  });

  test('errorsOnly defaults to false when not passed', () => {
    const events = [networkEvent({ id: 1, status: 200 })];

    const result = selectNetworkEvents(events, { includeAllResourceTypes: false });

    assert.strictEqual(result.length, 1);
  });
});
