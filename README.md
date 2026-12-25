# djset-webtools

A browser extension that improves the experience of listening to DJ sets on YouTube and [1001tracklists.com](https://www.1001tracklists.com).

Supports **Chrome** (Manifest V3) and **Firefox** (Manifest V2).

---

## Features

### YouTube → 1001tracklists indicator
When you open a YouTube video longer than 30 minutes, the extension searches 1001tracklists for a matching tracklist. If one is found, a link appears below the video title so you can open the tracklist without leaving YouTube.

> Results are cached per video ID so subsequent visits are instant and don't hit the network.

### Auto-scroll to current track *(1001tracklists)*
The tracklist automatically scrolls to keep the currently playing track visible. Auto-scroll pauses for 3 seconds after you scroll manually, then resumes.

### Sticky YouTube player *(1001tracklists)*
When you scroll past the YouTube embed at the top of a tracklist page, it reappears as a floating player in the top-right corner of the viewport. Scroll back up to dismiss it.

All features can be toggled independently from the extension's options page.

---

## Development

### Requirements

**Operating system:** macOS, Linux, or Windows.

**Node.js 18 or later**

Download from [nodejs.org](https://nodejs.org) and follow the installer for your platform, or use a version manager:

```bash
# macOS / Linux via nvm
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/HEAD/install.sh | bash
nvm install --lts

# macOS via Homebrew
brew install node
```

**pnpm 8 or later**

```bash
# via npm (cross-platform, after installing Node.js)
npm install -g pnpm

# macOS via Homebrew
brew install pnpm
```

### Setup

```bash
pnpm install
```

### Dev mode (with HMR)

```bash
# Chrome
pnpm dev

# Firefox
pnpm dev:firefox
```

### Build

```bash
# Chrome (outputs to .output/chrome-mv3/)
pnpm build

# Firefox (outputs to .output/firefox-mv2/)
pnpm build:firefox
```

### Tests

```bash
# Unit tests (Vitest)
pnpm test

# Unit tests in watch mode
pnpm test:watch

# E2E tests (Playwright — requires a production build first)
pnpm build && pnpm test:e2e
```

---

## Reproducing the Firefox build (AMO reviewers)

These instructions produce a byte-equivalent copy of the Firefox package submitted to addons.mozilla.org.

**Requirements:** Node.js 18+ and pnpm 8+ — see [installation instructions above](#requirements).

```bash
# 1. Install dependencies
pnpm install

# 2. Build and package the Firefox extension
pnpm zip:firefox
```

The packaged extension is written to `.output/djset-webtools-<version>-firefox.zip`.

All source files in this repository are unminified TypeScript. The build step (`wxt zip`) transpiles them to JavaScript and packages the result — no pre-built or machine-generated source files are included in this repository.

---

## Creating a release

1. **Bump the version** in `package.json` (follows semver, e.g. `0.2.0` → `0.3.0`).

2. **Run the full test suite** to confirm nothing is broken:

   ```bash
   pnpm compile
   pnpm test
   pnpm build && pnpm test:e2e
   ```

3. **Package both browsers:**

   ```bash
   pnpm zip:all
   ```

   This produces three files in `.output/`:

   | File | Purpose |
   |---|---|
   | `djset-webtools-<version>-chrome.zip` | Upload to Chrome Web Store |
   | `djset-webtools-<version>-firefox.zip` | Upload to Firefox Add-on Hub (AMO) |
   | `djset-webtools-<version>-sources.zip` | Source code archive required by AMO |

4. **Chrome Web Store** — go to the [Chrome Developer Dashboard](https://chrome.google.com/webstore/devconsole), select the extension, upload the chrome zip under *Package*, and submit for review.

5. **Firefox AMO** — go to [addons.mozilla.org/developers](https://addons.mozilla.org/developers/), select the extension, upload the firefox zip, and attach the sources zip when prompted (AMO requires source submission for minified extensions).

---

## Loading the extension in your browser

### Chrome / Chromium

1. Run `pnpm build` (or `pnpm dev` to keep it rebuilding on changes)
2. Open `chrome://extensions`
3. Enable **Developer mode** (toggle in the top-right corner)
4. Click **Load unpacked**
5. Select the `.output/chrome-mv3/` folder inside this project

The extension icon appears in the toolbar. Open the options page from the extensions menu to configure features.

### Firefox

1. Run `pnpm build:firefox` (or `pnpm dev:firefox`)
2. Open `about:debugging#/runtime/this-firefox`
3. Click **Load Temporary Add-on…**
4. Select **any file** inside the `.output/firefox-mv2/` folder (e.g. `manifest.json`)

> Temporary add-ons are removed when Firefox restarts. For persistent installation during development, use `pnpm dev:firefox` which keeps the extension loaded via `web-ext`.

---

## Testing the features manually

### YouTube indicator

1. Load the extension
2. Open any YouTube DJ set longer than 30 minutes — for example https://www.youtube.com/watch?v=_jysvzxpb0Q
3. A **"Tracklist found on 1001tracklists"** link should appear below the video title within a few seconds (time depends on network)
4. Short videos (< 30 min) should show nothing

### Auto-scroll

1. On the same tracklist page with a playing set, scroll away from the current track
2. After manual scrolling the autoscroll behavior is disabled for 3 seconds, when the track changes again after the 3 seconds, the page should smoothly scroll back to the new current track

### Sticky YouTube player

1. Open a tracklist page that has a YouTube embed at the top
2. Scroll down past the video player — a small floating player should appear in the top-right corner
3. Scroll back up — the floating player should disappear and the original embed returns to normal
4. Disable **Sticky YouTube player** in the options page — scrolling should no longer produce the floating player

### Options page

- **Chrome**: right-click the extension icon → *Options*, or go to `chrome://extensions` → Details → Extension options
- **Firefox**: right-click the extension icon → *Manage Extension* → Preferences

Toggle each feature and verify the behaviour starts/stops immediately on the open tab.

---

## Project structure

```
djset-webtools/
├── entrypoints/
│   ├── background.ts            # Cross-origin fetch handler (1001tl search)
│   ├── youtube.content.ts       # YouTube: indicator injection
│   ├── tracklists.content.ts    # 1001tl: widget injection + auto-scroll
│   └── options/                 # Settings page
│       ├── index.html
│       └── main.ts
├── utils/
│   ├── messaging.ts             # Typed content ↔ background message protocol
│   ├── storage.ts               # Extension storage items + cache helpers
│   ├── string.ts                # Title normalisation for search queries
│   └── dom.ts                   # DOM helpers
├── tests/                       # Unit tests for entrypoints
├── e2e/                         # Playwright E2E specs
├── public/icon/                 # Extension icons
├── wxt.config.ts                # WXT / manifest configuration
├── vitest.config.ts             # Unit test configuration
└── playwright.config.ts         # E2E test configuration
```

---

## Known selector dependencies

The 1001tracklists features rely on the following live DOM selectors, confirmed by inspection of the site's CSS and JS (March 2026):

| Purpose | Selector |
|---|---|
| Player widget | `#playerWidget` — `position: fixed; bottom: 0` |
| Current track | `.cPlay` (added by site JS to `.trRowN` elements) |
| Track item container | `.bItm` |
| Track action links | `.iRow a`, `.iRow button` |
| YouTube embed (tracklist page) | `iframe[src*="youtube"][src*="/embed/"]` |

If 1001tracklists redesigns their site, these may need updating.

---

## Tech stack

| Tool | Role |
|---|---|
| [WXT](https://wxt.dev) | Extension build framework (Vite-based, cross-browser) |
| TypeScript | Language |
| [Vitest](https://vitest.dev) | Unit tests |
| [Playwright](https://playwright.dev) | E2E tests |
| [@webext-core/messaging](https://webext-core.aklinker1.io/messaging/) | Typed cross-context messaging |
| [@webext-core/fake-browser](https://webext-core.aklinker1.io/fake-browser/) | Browser API mock for unit tests |

## Deterministic PR checks

Use Node 26.13.1, pnpm 10.27.0 and Gitleaks 8.30.1. Run
`pnpm install --frozen-lockfile` in a fresh clone for WXT and Husky.
With a separate hook manager use `HUSKY=0 pnpm install --frozen-lockfile`
and chain `sh .husky/pre-commit` without removing the existing secret
scan (t-ehu). The hook retains lint-staged formatting, scans staged secrets,
then runs WXT preparation, TypeScript and Vitest against an index export.
Fix the reported file, stage it and rerun the hook. WXT needs local
loopback port access. No live site is required.

Run **`pnpm check`** on a clean candidate for the same type and unit
checks plus both production builds and manifest validation. Review new
host patterns, optional permissions and content matches before updating
the expected sets. A synthetic saved results page covers a matching
query and a weak match. Real browser behavior remains separate because
the Playwright suite includes live sites. Public PRs use the standard
Linux runner. The workflow does not publish artifacts or releases.
The check remains advisory until required on the branch (t-klp.27).

Following commandcenter t-klp.21, t-klp.23 and t-klp.1, adding an unexpected
tabs permission failed independently on Chrome and Firefox. Restoring each
manifest passed. A ten-run pilot using pnpm wrappers took 6.51 s median
and 23.73 s worst under concurrent builds. Calling locked tools directly
retained the existing checks and took 4.03 s on the staged change. Budget
extra time under load. Full verification took 5.16 s for 40 tests and
both builds on this Mac. Hosted timings and Firefox runtime behavior
remain unverified.
