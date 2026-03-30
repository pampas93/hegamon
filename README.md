# Hegemon

A Chrome extension that records user interactions on any website and replays them as interactive step-by-step tooltip guides.

## What it does

**Record** — Click "Start Recording" in the extension, then interact with any website normally. Every click, button press, and form interaction is captured with rich metadata (element selectors, surrounding context, section headings, sibling labels).

**Edit** — After stopping, a sidebar lets you review all recorded steps, edit tooltip descriptions, delete unwanted steps, and name your guide.

**Replay** — Click "Guide Me" on any saved guide. The extension navigates to the correct page and shows tooltip overlays highlighting each element in sequence, guiding a user through the exact same flow.

## Features

- **Multi-strategy element finding** — ID, CSS selector, XPath, aria-label, placeholder, name attribute, text content, and surrounding context scoring. Falls back gracefully when selectors break.
- **Context-aware disambiguation** — Records section headings, sibling labels, and container text to distinguish between identical elements (e.g., multiple toggle switches on a settings page).
- **Cross-page navigation** — Guides work across page navigations. The extension auto-advances past completed pages when navigating.
- **Smart input handling** — Text fields show a "Done" button instead of auto-advancing, so users can type before moving to the next step.
- **Step editor sidebar** — Review, reorder descriptions, and delete steps before saving a guide.
- **Custom tooltip descriptions** — Authors can add descriptions to each step that appear during playback.

## Install (development)

1. Clone this repo
2. Open Chrome and go to `chrome://extensions`
3. Enable **Developer mode** (top right)
4. Click **Load unpacked** and select the `extension/` directory

## Extension structure

```
extension/
├── manifest.json              # Chrome Extension Manifest V3
├── background/
│   └── service-worker.js      # State management, message routing
├── content/
│   ├── recorder.js            # Captures clicks/keypresses with metadata
│   ├── player.js              # Renders tooltips, finds elements, manages playback
│   └── step-editor.js         # Sidebar UI for editing recorded steps
├── popup/
│   ├── popup.html             # Extension popup UI
│   ├── popup.js               # Popup logic (start/stop recording, guide list)
│   └── popup.css              # Popup styles
├── styles/
│   └── overlay.css            # Tooltip, highlight, sidebar, and badge styles
└── icons/                     # Extension icons
```

## Running tests

The test suite uses Playwright to launch Chrome with the extension loaded, record a guide on the included test app, and replay it — verifying that every tooltip appears on the correct element.

```bash
# Install dependencies
npm install
cd test-app && npm install && cd ..

# Install Playwright's Chromium
npx playwright install chromium

# Run the E2E test (opens a real Chrome window)
npm test
```

The test app (`test-app/`) is a Next.js site mimicking a video platform with buttons, toggles, dropdowns, radio groups, and text inputs across multiple pages — designed to exercise all of the extension's element-finding strategies.

## How element finding works

During recording, each interaction captures multiple selectors and context:

| Signal | Used for |
|---|---|
| Element ID | Direct lookup |
| CSS selector path | Structural match |
| XPath | Structural match (fallback) |
| `aria-label` | Accessible interactive elements |
| `placeholder` | Text inputs |
| `name` attribute | Form elements |
| `type` + tag | Input type matching |
| Text content | Buttons, links, menu items |
| Surrounding context | Section headings, sibling labels, container text |
| Recorded position | Proximity tiebreaker |

During playback, all strategies run in parallel. Each candidate element is scored, invisible elements are filtered out, and the highest-scoring visible element wins. Context scoring is weighted heavily for generic elements (toggles, checkboxes) that have no unique text or ID.

## License

MIT
