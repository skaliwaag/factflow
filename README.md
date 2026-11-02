# FactFlow (v0.2.0, modular build)

A browser extension that shows public records about public figures in a panel on any page. Each data source is a module that adds its own tab.

## Modules

- **Money** (`modules/fec/`): FEC candidate totals. Optional OpenSecrets donor and sector data, optional Congress.gov enrichment.
- **Legal record** (`modules/legal-record/`): court outcomes grouped by legal status, with timelines, the subject's stated position, sources, and Wayback Machine links. Ships as static data inside the extension, so lookups never leave the browser. See `docs/DATA_POLICY.md`.

## Load in Chrome

1. Go to `chrome://extensions` and turn on Developer mode.
2. Click "Load unpacked" and pick this folder.
3. Open any page. The panel appears at top right.

## API keys

Edit the top of `modules/fec/module.js`. `DEMO_KEY` works for light testing; get a free FEC key at api.open.fec.gov for real use.

## Before every release

```
node tools/validate-data.mjs
```

Errors block release. Warnings list records that need a human check.

## Offline preview

Open `tools/preview.html` in a browser to see the panel without loading the extension. FEC calls there are mocked with placeholder numbers.

## Adding a module

Create `modules/<name>/module.js`, call `FF.modules.register({...})` (contract documented in `core/registry.js`), and add the file to `content_scripts.js` in `manifest.json` before `content.js`. Escape every interpolated value with `FF.esc`.

## File structure

```
core/util.js                  escaping, formatting, name normalization
core/registry.js              module registry and identity resolution
modules/fec/module.js         Money tab
modules/legal-record/data.js  legal dataset
modules/legal-record/module.js Legal record tab
content.js                    panel shell, tabs, events
overlay.css                   panel styles
tools/validate-data.mjs       dataset validator
tools/preview.html            offline test page
docs/DATA_POLICY.md           inclusion and sourcing rules
```

## Changes from v9

Modular architecture. All rendered text escaped (v9 inserted API and user text as raw HTML). CSS reset fixed (it was zeroing every panel padding). President candidates labeled correctly. Cycle label read from data. Multi-word name matching. Tabs with arrow-key navigation, labeled input, visible focus, AA text contrast, reduced-motion support.
