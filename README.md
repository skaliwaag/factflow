# FactFlow (v0.3.1, Sprint 2)

A browser extension that shows public records about public figures in a panel on any page. Each data source is a module that adds its own tab.

## Modules

- **Money** (`modules/fec/`): FEC candidate totals with filing date and an incomplete-data warning, the PACs and committees that gave this two-year period (US-10), and a link to the FEC filings (US-25). Optional Congress.gov enrichment. (OpenSecrets support was removed: its API shut down April 15, 2025.)
- **Legal record** (`modules/legal-record/`): court outcomes grouped by legal status, with timelines, the subject's stated position, sources, and Wayback Machine links. Ships as static data inside the extension, so lookups never leave the browser. See `docs/DATA_POLICY.md`.

## Setup

1. **API keys:** copy `config.example.js` to `config.js` and paste your keys between the quotes. Free keys: api.data.gov (FEC) and api.congress.gov. `config.js` is in `.gitignore`, so keys never reach GitHub. With no FEC key it falls back to the rate-limited `DEMO_KEY`. The extension will not load without a `config.js`.
2. Go to `chrome://extensions` and turn on **Developer mode**.
3. If the Chrome Web Store version of FactFlow is installed, switch it off so only one panel runs.
4. Click **Load unpacked** and select this folder (the one that contains `manifest.json`).
5. Open any news page. The panel appears at top right; try the Mitch McConnell chip.
6. After pulling new code, click the reload arrow on the FactFlow card and refresh the page.

## Tests and continuous integration

```
npm run ci        # syntax check + unit tests + data validator
npm test          # unit tests only (Node's built-in runner, no installs)
```

- `tests/logic.test.mjs`: 12 unit tests for name matching, money formatting, escaping, URL safety, the stale-data check, and the PAC list. Designed with equivalence classes and boundary values.
- `tools/validate-data.mjs`: checks every legal record has dates and https sources. Errors block release; warnings need a human look.
- `.github/workflows/ci.yml`: GitHub Actions runs `npm run ci` on every push and pull request.
- `Dockerfile`: the same checks in a clean container: `docker build -t factflow . && docker run --rm factflow`.

## Offline preview

Open `tools/preview.html` in a browser to see the panel without loading the extension. FEC calls there are mocked with placeholder numbers.

## Adding a module

Create `modules/<name>/module.js`, call `FF.modules.register({...})` (contract documented in `core/registry.js`), and add the file to `content_scripts.js` in `manifest.json` before `content.js`. Escape every interpolated value with `FF.esc`.

## File structure

```
core/util.js                  escaping, formatting, name normalization
core/registry.js              module registry and identity resolution
modules/fec/logic.js          Money tab pure logic (unit tested)
modules/fec/module.js         Money tab (network + rendering)
modules/legal-record/data.js  legal dataset
modules/legal-record/module.js Legal record tab
content.js                    panel shell, tabs, events
overlay.css                   panel styles
tools/validate-data.mjs       dataset validator
tools/preview.html            offline test page
docs/DATA_POLICY.md           inclusion and sourcing rules
docs/FactFlow_Task_Board.xlsx task board: owners and Sprint 1/2 tasks
tests/                        unit tests
.github/workflows/ci.yml      CI
Dockerfile                    containerized checks
```

## Changes from v9

Modular architecture. All rendered text escaped (v9 inserted API and user text as raw HTML). CSS reset fixed (it was zeroing every panel padding). President candidates labeled correctly. Cycle label read from data. Multi-word name matching. Tabs with arrow-key navigation, labeled input, visible focus, AA text contrast, reduced-motion support.

## v0.3.1

- Removed the unused `activeTab` and `scripting` permissions (Chrome Web Store review). The panel loads as a declared content script, so it needs neither.

## Sprint 2 changes (v0.3.0)

- US-10: PAC and committee contributions to the candidate's main campaign committee, from itemized FEC receipts, ranked by total. Transfers and memo lines are excluded.
- Pure logic moved to `modules/fec/logic.js` so it can be unit tested.
- 12 unit tests, CI on GitHub Actions, and a Dockerfile.
- Bug found by a unit test: `fmtMoney` stripped decimal points from string amounts, so "3020902.11" displayed as $302.1M instead of $3.0M. Fixed.
