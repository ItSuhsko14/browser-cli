# browser-inspect-cli

CLI tools for inspecting a running Chrome browser via Chrome DevTools Protocol (CDP). Capture console logs, network requests, DOM snapshots, and screenshots from the terminal — without opening DevTools.

Built for AI-assisted frontend development: a capture daemon logs everything that happens in the browser, and short, deterministic commands let an AI agent (Claude Code, Cursor, etc.) pull exactly the data it needs without an MCP server and without wasting tokens.

## How it works

`br-start` launches Chrome with remote debugging and a background **capture daemon**. The daemon keeps a single CDP connection and writes every event — console messages, uncaught page errors, and network requests with full bodies — to `~/.browser-cli/events.jsonl`.

All read commands (`br-console`, `br-network`, `br-request`) just read that log, so they always show what happened **since `br-start`**, not only what happens while the command is running.

## Getting started

```bash
npm install -g browser-inspect-cli
br-start http://localhost:5173
```

Then, at any point:

```bash
br-network            # what requests were made?
br-request 17         # full details of request #17
br-console --errors   # any JS errors?
br-screenshot         # what does the page look like?
```

Requirements: Node.js 18+, Google Chrome or Chromium.

## Commands

### `br-start [url]`

Launches Chrome with remote debugging on port 9222 (waits until CDP is actually ready), stops any previous daemon, clears the event log, and starts a fresh capture daemon. The daemon attaches to all open tabs and automatically picks up new ones.

### `br-console [--tail N] [--errors]`

Shows captured console messages, uncaught page errors, and daemon errors. Objects passed to `console.log` are serialized to JSON. Shows the last 50 entries by default.

```
[12:03:45] [log] User loaded {"id":1,"name":"Ann"}
[12:03:46] [pageerror] TypeError: Cannot read properties of undefined
    at App.tsx:42
```

`--errors` filters to errors and warnings only.

### `br-network [--tail N] [--all]`

Short list of captured requests, each with an id and resource type:

```
[12:03:45] #16 {fetch} [GET] 200 /api/users (134ms)
[12:03:46] #17 {xhr} [POST] 200 /graphql → GetUsers (89ms)
[12:03:47] #18 {fetch} [GET] FAILED(net::ERR_CONNECTION_REFUSED) /api/health (12ms)

(42 asset requests hidden, use --all to show them)
```

By default only `fetch` and `xhr` requests are listed — that is almost always what you care about, and it keeps the output small. The daemon captures *every* request though, so `--all` adds images, scripts, stylesheets, fonts and documents. Use it to catch a 404 on an asset or a slow font.

GraphQL requests show their `operationName`. Failed requests (CORS, network errors) are included.

### `br-request <id | url-pattern>`

Full details of one request — headers, request body, response body (truncated to 4 KB):

```bash
br-request 17           # by id from br-network
br-request api/users    # last request whose URL contains the pattern
```

### `br-dom [selector]`

Prints the HTML of the active tab, or of a specific element:

```bash
br-dom "#app"
```

### `br-screenshot [selector] [output-path]`

Takes a screenshot (full page or a single element) and prints the absolute path to the saved file. Defaults to `./screenshot.png`.

### `br-reset`

Clears the event log. Use it before reproducing a scenario so the logs contain only relevant events.

### `br-status`

Diagnostics: is Chrome reachable, is the daemon running, how many events are captured.

### `br-help [--ai]`

`br-help` prints command reference. `br-help --ai` prints a ready-to-paste block for your project's `CLAUDE.md` / agent instructions, so an AI agent knows how to use these tools on its own.

## Usage with AI agents

Add the output of `br-help --ai` to your frontend project's `CLAUDE.md` (or equivalent). The agent then follows this loop autonomously:

1. `br-reset` — clear logs before checking
2. Reproduce the scenario (or ask the user to)
3. `br-console --errors` / `br-network` — scan for problems
4. `br-request <id>` — drill into a specific request

The commands are designed to keep output small: tail limits, truncated bodies, short URL paths, and an id-based list → detail pattern instead of dumping everything.

## Environment variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `BR_PORT` | `9222` | CDP port (set it on both `br-start` and read commands) |
| `BR_CHROME_PATH` | auto-detect | Path to the Chrome/Chromium binary |

## Limitations

- The daemon attaches when `br-start` runs — events from pages loaded before that are not captured. Just reload the page after `br-start`.
- Response bodies are truncated to 4 KB; binary and event-stream bodies are skipped.
- Every request is captured, so a long session on an asset-heavy page grows the event log. `br-reset` clears it.
- New browser contexts (e.g. incognito windows opened later) are not auto-attached; regular new tabs are.
