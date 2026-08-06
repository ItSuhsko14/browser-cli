# Contributing to browser-inspect-cli

Thanks for your interest in contributing! This is a small, focused tool — the bar is simplicity, not features.

## Quick start

```bash
git clone https://github.com/ItSuhsko14/browser-cli.git
cd browser-cli
npm install
npm test
```

Requirements: Node.js 18+, Google Chrome or Chromium (for manual testing).

## How to propose a change

1. **Open an issue first** for anything beyond a bug fix or docs change. This avoids wasted work on things that don't fit the tool's scope.
2. **Fork and branch** from `main`: `git checkout -b feat/your-feature` or `fix/your-bugfix`.
3. **Write tests** for any logic that branches, loops, or formats output. Use `node:test` + `node:assert` — both are stdlib, no new deps.
4. **Run tests**: `npm test` (alias for `node --test test/*.test.js`).
5. **Keep the diff small.** One feature/fix per PR. If you're touching more than 3-4 files, you probably need multiple PRs.

## Code conventions

### Architecture

```
chrome.js          → br-start: launches Chrome + daemon
daemon.js          → background CDP capture (console, network, page errors)
config.js          → paths, ports, env vars
events.js          → shared read helpers (readEvents, getTailCount, formatTime)
get-page.js        → picks the active tab (skips devtools://)
network-format.js  → pure functions for network output (tested)
request-format.js  → pure functions for request detail output (tested)
console.js         → br-console
network.js         → br-network
request.js         → br-request
dom.js             → br-dom
eval.js            → br-eval
screenshot.js      → br-screenshot
reset.js           → br-reset
status.js          → br-status
help.js            → br-help / br-help --ai
```

### Patterns to follow

**Pure functions for formatting and filtering.** Network and request formatting logic lives in `*-format.js` modules with no side effects. This makes them testable without a browser. New formatting/filtering logic goes here, not in the CLI entry point.

**CLI entry points are thin.** Commands like `console.js`, `network.js`, `dom.js` should only: parse `process.argv`, call shared helpers, print output. Business logic belongs in a `*-format.js` or `events.js` module.

**No runtime dependencies beyond `playwright-core`.** The tool installs globally and connects to a running browser — bundling a Chromium download defeats the purpose. If a new dep is truly needed, explain why in the PR.

**node:test, not Jest/Vitest.** Tests run with `node --test test/*.test.js`. Each test file imports the module under test and asserts with `node:assert/strict`. No config files, no fixtures, no mocks unless the code genuinely needs them.

### Commit messages

Follow [Conventional Commits](https://www.conventionalcommits.org/):

```
feat(scope): add new capability
fix(scope): fix a bug
docs: improve documentation
refactor: restructure without behavior change
chore: tooling, deps, CI
```

`scope` is optional. Keep the subject under 72 characters. Body explains **why**, not what.

### Tests

```javascript
const test = require('node:test');
const assert = require('node:assert');

const { myHelper } = require('../my-module');

test('myHelper does the thing', () => {
  assert.strictEqual(myHelper('input'), 'expected');
});
```

- Every PR with logic changes must include tests.
- Run `npm test` before pushing — CI runs the same command.
- Tests that need a live browser connection are out of scope. Test the pure logic, not Playwright's CDP integration.

### Adding a new command

1. Create `<command>.js` — thin entry point following the `dom.js` pattern.
2. If it has formatting/filtering logic, extract it to `<command>-format.js`.
3. Add the binary to `package.json` → `bin` and the file to `files`.
4. Document it in `help.js` (both general help and `--ai` block).
5. Write tests for any non-trivial logic.

## CI

GitHub Actions runs `npm test` on Node.js 18, 20, and 22. All tests must pass on all three versions.

## Scope

This tool is intentionally narrow: **inspect a running browser from the terminal**. It is not:

- A test runner
- A browser automation framework (use Playwright directly for that)
- A web scraper
- An MCP server

If your feature requires the tool to become one of these, it probably belongs elsewhere.

## License

By contributing, you agree that your contributions are licensed under the [MIT License](./LICENSE).
