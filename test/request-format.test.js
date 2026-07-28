const test = require('node:test');
const assert = require('node:assert');
const { prettyJson, findEntry } = require('../request-format');

test.describe('prettyJson', () => {
  test('formats a json string with indentation', () => {
    assert.strictEqual(prettyJson('{"id":1}'), '{\n  "id": 1\n}');
  });

  test('formats an object with indentation', () => {
    assert.strictEqual(prettyJson({ id: 1 }), '{\n  "id": 1\n}');
  });

  test('returns non-json strings unchanged', () => {
    assert.strictEqual(prettyJson('plain text body'), 'plain text body');
  });

  test('returns null for missing values', () => {
    assert.strictEqual(prettyJson(null), null);
    assert.strictEqual(prettyJson(undefined), null);
  });
});

test.describe('findEntry', () => {
  const entries = [
    { id: 1, url: 'https://example.com/api/users' },
    { id: 2, url: 'https://example.com/api/orders' },
    { id: 3, url: 'https://example.com/api/users/42' },
  ];

  test('finds an entry by numeric id', () => {
    assert.strictEqual(findEntry(entries, '2').id, 2);
  });

  test('returns the last match for a url pattern', () => {
    assert.strictEqual(findEntry(entries, 'api/users').id, 3);
  });

  test('returns undefined when no entry matches', () => {
    assert.strictEqual(findEntry(entries, 'api/missing'), undefined);
    assert.strictEqual(findEntry(entries, '99'), undefined);
  });
});
