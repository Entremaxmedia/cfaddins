# Bump Selector v1.2.10 — Documentation Index

**Latest:** August 25, 2026 (v1.2.10) — see [Recent Changes](#-recent-changes)  
**Status:** ✅ Production Ready  
**Repository:** https://github.com/kratner/ace-media-cfaddins

---

## 📚 Documentation Files

### 🚀 [QUICK_START.md](QUICK_START.md) — **START HERE**
Perfect for getting up and running with bump selector in your funnel.
- Copy-paste footer code template
- Find your product IDs
- Configure BUMP_CONFIG
- Common scenarios & troubleshooting

**Best for:** New funnels, quick implementation

---

### 📖 [BUMP_SELECTOR_README.md](BUMP_SELECTOR_README.md) — Comprehensive Reference
Complete technical documentation covering all aspects.

**Sections:**
- Architecture & file structure
- Module responsibilities
- Configuration reference
- Load order (critical!)
- Features & behavior details
- Public API reference
- Styling customization
- Troubleshooting with solutions
- Version history

**Best for:** Understanding the system, advanced customization, troubleshooting

---

### 📝 [REFACTORING_SUMMARY.md](REFACTORING_SUMMARY.md) — Implementation Details
Overview of what changed and why.

**Sections:**
- Refactoring overview
- Before/after comparison
- Files created & modified
- Technical architecture
- Code metrics & improvements
- Testing recommendations
- Deployment checklist
- Future improvements

**Best for:** Understanding the refactor, code review, implementation details

---

## 🪧 Sales banner loader

**Current:** `sales-banner-v1.0.0.js` (2026-11-17). Loads the brand's live sales banner from the Team Hub
(`/banner/<brand>.js`); the banners are designed and switched on in the hub's `/banners` page, which also gives the
snippets. Use it in a funnel's Tracking Code:

```html
<script async src="https://cdn.jsdelivr.net/gh/entremaxmedia/cfaddins@main/cdn/sales-banner-v1.0.0.js" data-brand="mytacticalpromos"></script>
```

| Version | Date | What changed |
|---|---|---|
| v1.0.0 | 2026-11-17 | First version. |

---

## 📞 Phone validator

**Current:** `Phone-Validation-v1.1.0.js` (2026-12-11). Block 0 of every order-form Footer Code. Blocks a bad or fake
US phone number and saves a good one as `+1XXXXXXXXXX`. Works on the 2-Step form (`.elS1Phone` / `.elButtonStep1`,
phone required) and, from v1.1.0, on 1-Step forms (`input[name="phone"]` / `a[href="#submit-form"]`; an optional
phone may stay empty, anything typed must be valid). A page with no order form is left alone.

The footers load the **unversioned** `Phone-Validation.js`, which is kept identical to the current versioned file, so
a new version reaches every funnel without re-pasting:

```html
<!-- Load Phone-Validation.js -->
<script src="https://cdn.jsdelivr.net/gh/entremaxmedia/cfaddins@main/cdn/Phone-Validation.js"></script>
```

Source and tests: acelib `Snippets/Phone-Validation/` (`REVISIONS.md`, `Tests/`).

| Version | Date | What changed |
|---|---|---|
| v1.1.0 | 2026-12-11 | 1-Step form support (capture-phase check ahead of CF's submit handler; optional phone may stay empty). 2-Step checks unchanged; the block also calls `stopImmediatePropagation`. Runs once per page, safe after DOMContentLoaded. `Phone-Validation.js` updated to the same code. |
| v1.0 | 2026-02-03 | `Phone-Validation.js`: 2-Step form only. |

---

## 🍪 Cookie clean-up

**Current:** `cookie-cleanup-v1.2.0.js` (2026-12-18). Keeps ClickFunnels' per-page cookies and Everflow's click lists from piling up past the
server's ~8 KB cookie limit. Past that limit, CF's nginx answers "400 Request Header Or Cookie Too Large": form
submissions and upsell declines fail and the Stripe order button spins forever. CF leaves 3 cookies per page viewed for
a year, and many funnels share a few domains, so repeat visitors build them up.

The script does nothing until the page's cookies pass 3,000 characters. Then it deletes only CF's per-page markers
(`cf:<page code>=:visited=true`, a 16-character name `=true`, `<funnel id>_viewed_<n>`), keeping this page's marker and
this funnel's counters. Since v1.1.0 it also shortens Everflow's click lists (`ef_tid_c_o_<offer>`, `ef_tid_c_a_<advertiser>`,
`ef_tid_i_*`: one 32-character transaction id per click, up to 1,650 characters each, kept 30 days) to the first id plus
the last 9. Those are the ids Everflow's SDK sends with a conversion, and the SDK still reads the same latest id, so
attribution doesn't change. It never touches `cf_split`, `cf:visitor_id`, `cf:aff*`, Stripe or analytics cookies.
It can't rescue a browser that is already over the limit, because that browser's page never loads; it keeps browsers
from getting there.

Since v1.2.0 it reports to the Team Hub (`/t/cookie`; report at **/funnels/cookies**): 1 in 100 page loads sends its
cookie size, a clean-up sends its before and after sizes and counts (at most once per visitor per site per day), and an
order-form request that comes back with the cookie 400 is reported once per page. Counts and sizes only: no cookie names
or values, no query string. Add `data-report="off"` to the script tag to stop reporting on a page. About 4.8 KB of code
(7.2 KB with comments).

Add one line at the top of each funnel's **Head Tracking Code**. Not `async`, so it runs before a form can be
submitted. It loads the **unversioned** `cookie-cleanup.js`, which is kept identical to the current versioned file:

```html
<!-- Cookie clean-up --><script src="https://cdn.jsdelivr.net/gh/entremaxmedia/cfaddins@main/cdn/cookie-cleanup.js"></script>
```

To check a live page, read `window.__emxCookieCleanup` (version, before and after size, what was removed and trimmed, what it reported); add
`?emxcookies=1` to the URL to log it. Source and tests: acelib `Snippets/Cookie-Cleanup/` (`README.md`,
`REVISIONS.md`, `Tests/`).

| Version | Date | What changed |
|---|---|---|
| v1.2.0 | 2026-12-18 | Reports to the Team Hub (needs team-hub PR #209 for the report page): 1% size samples, clean-ups (once per visitor per site per day), and the cookie 400 on order-form requests (XHR and fetch, same site only; the page still gets its response). `data-report="off"` stops reporting. Tests 50/50, including a read-only live run (6,441 -> 1,848 chars; reports captured, not sent). `cookie-cleanup.js` updated to the same code (no funnel loaded it yet). |
| v1.1.0 | 2026-12-18 | Also shortens Everflow's click lists to the first id plus the last 9 (the ids its SDK sends with a conversion; checked by reading them back through the real SDK). Five long lists alone came to 9,185 chars, over the limit; trimmed to 2,585. Tests 34/34, including a read-only live run with Everflow blocked (6,644 -> 2,051 chars, `cf_split` kept). `cookie-cleanup.js` updated to the same code (no funnel loaded it yet). |
| v1.0.0 | 2026-12-18 | First version. Tests 20/20, including a read-only run on a live 1st Hour page (4,720 -> 1,367 chars, `cf_split` kept). `cookie-cleanup.js` is the same code. |

---

## 🛡️ Page guard (right-click / inspect deterrent)

**Current:** `page-guard-v1.1.0.js` (2026-12-22). **On every funnel with sales** (277 funnels, in each funnel's Head
Tracking Code beside the cookie clean-up; rolled out by Locke's team, done 2026-12-23, ClickUp 1k5yupgyd9x). Blocks
right-click (form fields still allowed, so customers can paste) and the F12 / Ctrl+Shift+I/J/C/K / Ctrl+U / Ctrl+S
shortcuts (plus Mac Cmd+Opt) for outside visitors. A deterrent only: it can't stop DevTools opened from the browser menu,
JS turned off, or curl. Never runs in iframes (CF editor, Team Hub Compare), on `*.clickfunnels.com`, or under
automation. Staff unlock per browser and domain with `?emxstaff=<team key>` (`?emxstaff=off` re-locks); the key is in
acelib `Snippets/Page-Guard/README.md`. Pages can read `window.__emxPageGuard` (`{version, active, reason}`).

**v1.1.0 adds the clone report:** on a domain that isn't ours (a saved, re-hosted copy of a funnel) it sends the Team Hub one
report per visit (address without query string, title, funnel id; nothing about the visitor) to
`optimize.entremaxhq.com/t/clone`. Listed on the hub's Cloned pages (`/funnels/clones`). The hub drops every domain in
the nightly ClickFunnels scan and its own `OWN_DOMAINS` list, so a new funnel domain needs no new script version. Report
only: the copy's visitors see nothing different. New-domain emails are off for now (no `CLONE_ALERT_EMAILS`; Keith
2026-12-23: keep monitoring the list).

```html
<script src="https://cdn.jsdelivr.net/gh/entremaxmedia/cfaddins@main/cdn/page-guard-v1.1.0.js"></script>
```

`page-guard-v1.0.0.js` (2026-12-21, blocking only) stays live on the CDN for anything still pointed at it; no funnel is
known to use it (Launch Test 13566984 moved to v1.1.0 on 2026-12-22). An older inline DMCA right-click alert on some Ape
Survival pages was replaced with `DMCA-Notice_v1.html` (acelib `Snippets/Page-Guard/`), which defers to the guard.

Source and tests: acelib `Snippets/Page-Guard/` (`REVISIONS.md`, `Tests/`, 25/25 pass).

| Version | Date | Change |
|---|---|---|
| v1.0.0 | 2026-12-21 | First version. |
| v1.1.0 | 2026-12-22 | Clone report to the Team Hub (report only). Blocking unchanged. |

---

## ♿ Accessibility fixes (A11y Fixes)

**Paste the unversioned `a11y-fixes.js`** (Keith, 2026-12-25). It holds the same code as the current versioned file,
**`a11y-fixes-v1.2.0.js`** (2026-12-25), so a new version reaches every funnel with no re-pasting. v1.1.0 and v1.0.0
stay on the CDN. **`a11y-fixes-v1.3.0.js`** (2026-12-28) is on the CDN for testing; `a11y-fixes.js` moves to it in a
separate PR after Keith's go, because Veteran Mystery Box 13691291 (the one-funnel test) loads `a11y-fixes.js` since
2026-12-28. The bulk rollout to every funnel waits on Alec and the tech team.

Goes in each funnel's Head Tracking Code,
below the tracking, banner, cookie clean-up and page guard blocks, and runs on every step. Fixes the shared
accessibility problems from the 2026-12-24 top-10 audit (WCAG 2.2 AA): text contrast on a short list of template colours
(only where text fails and only to a colour that passes), darkens order buttons on our three button reds just enough to
pass with white text (`#ff0000`→`#eb0000`, `#ff1500`→`#e91300`, `#e43b2c`→`#d9382a`; the page's hover colour still
shows; any other button colour is left alone), underlines links inside text, names
CF's country dropdown, the bump selector dropdown and CF's native bump checkbox, adds alt text to the shared images
(card logos, money-back banner, guarantee seal, next-day shipping, play button), titles video iframes, names Pack Your
Box buttons, takes the 0 px POWR countdown out of the Tab order, names order-form fields that only have a placeholder,
and reads CF's red-border errors out to screen readers ("Please check: Full Name, Email Address."). Never changes
layout, input borders (CF validation) or anything in an iframe; doesn't run on `*.clickfunnels.com`. Off on a page:
`window.EMX_A11Y_OFF = true` before it loads. `window.__emxA11y.version` gives the running version and
`window.__emxA11y.counts()` lists what it fixed.

```html
<!-- Accessibility fixes (A11y Fixes) -->
<script src="https://cdn.jsdelivr.net/gh/entremaxmedia/cfaddins@main/cdn/a11y-fixes.js"></script>
```

**Releasing a new version:** add `a11y-fixes-vX.Y.Z.js` and put the same code in `a11y-fixes.js` (only the header's
FILE/PATH/CDN lines differ) in one PR. After the merge, purge
`https://purge.jsdelivr.net/gh/entremaxmedia/cfaddins@main/cdn/a11y-fixes.js` and check the jsdelivr copy matches.
jsdelivr keeps a file 12 hours (the purge clears that); visitors' browsers keep it up to 7 days, so a returning visitor
can run the previous version for a few days. Keep every change additive and safe next to the version before it. A fix
that must reach everyone at once needs the versioned file name pasted into those funnels.

Tested on Veteran Mystery Box (13691291), 34 pages, desktop + mobile. Source, tests and rollout plan: acelib
`Snippets/A11y-Fixes/` (`README.md`, `REVISIONS.md`, `Tests/`).

| Version | Date | Change |
|---|---|---|
| v1.0.0 | 2026-12-24 | First version. |
| v1.1.0 | 2026-12-24 | Order buttons on the three button reds darkened just enough to pass 4.5:1 with white text. |
| v1.2.0 | 2026-12-25 | Placeholder-only order-form fields get a name; CF's red-border errors are read out to screen readers. |
| unversioned | 2026-12-25 | `a11y-fixes.js` added, same code as v1.2.0. |
| v1.3.0 | 2026-12-28 | Colour pairs still failing on 3+ of the top-20 funnels (text darkened up to ~12 points of lightness, backgrounds at most 6); more CTA button colours (orange-red, green, blue, teal, red); light sub-text inside a button becomes white when white passes; backgrounds behind a semi-transparent layer judged; CF progress bars named; `__emxA11y.explain(el)`. A button whose animation changes its colour is left alone; a button with a CSS transition is judged on its new colour; the page is checked again 1.5 s and 5 s after load. `a11y-fixes.js` not yet moved to it. |

---

## 🎁 Bonus row (free bonus on an order form)

**Current:** `bonus-row-v1.4.0.js` (2026-12-04). Most bonuses now need no install at all: the Team Hub's
**/bonuses** page builds a bonus's look and places it on funnels (or a banner picks it), and the brand's banner script
already in each funnel's head code writes the settings and loads this file. Hand pastes below still work. Shows a free **bonus** (e.g. "FREE $50 Mystery Gift + $25 Gift Card
in every order") on a CF Classic order form: an extra pre-selected, locked line under the product rows with its bonus
items side by side (picture / name / crossed-out value), and a FREE line in the order summary. On a 2-step form a slim row above the "1 Shipping / 2 Your Info" header shows it on step 1 too. **Display only**: it
never touches the form's inputs or totals. **Tied to the sales banner** above: shown only while the brand's banner is
live and the hub's daily count (`/banner/count/<brand>`, checked every 15 s) isn't reached; it disappears when the
banner sells out. One bonus per page.

Install = the page's **Footer Code**, settings `<div>` first, then the script. Don't hand-write the `<div>`: every
bonus has a ready snippet in acelib, `Bonuses/<slug>/Paste/<slug>_Bonus_v<N>_CDN.html`.

```html
<!-- <slug>_Bonus_v<N>_CDN.html -->
<div data-emx-sale-gift data-bonus="<slug>" data-brand="1sthour" data-items='[…]' … style="display:none"></div>
<script src="https://cdn.jsdelivr.net/gh/entremaxmedia/cfaddins@main/cdn/bonus-row-v1.4.0.js" defer></script>
```

The page must also load the sales banner (funnel head code) with the same `data-brand`; each bonus has one ready snippet per brand (`…_CDN_<brand>.html`). Settings, the bonus library,
installing on another form, and testing: acelib `Bonuses/README.md` (catalog: `Bonuses/CATALOG.md`). Source of
truth: acelib `Bonuses/_engine/emx-bonus-row.js` (each file = an engine version + a header).

| Version | Date | What changed |
|---|---|---|
| v1.4.0 | 2026-12-04 | Engine e15: `data-section="on"` draws a bonus section above the order form, one card per item (picture, value, a line and up to five points from `data-items` `kind` / `desc` / `points`), with `data-section-title` / `-sub` / `-foot` / `-fine`, in the bonus's theme and fonts, gated like the row. Off by default (an e14 settings div renders identically). Use this one. |
| v1.3.0 | 2026-12-04 | Engine e14: `data-summary-split="on"` gives each bonus item its own FREE line in the order summary ("FREE 2nd Amendment Bar X 3", "FREE Family Survival Medical Handbook", …); an item with `"qty": false` in `data-items` gets no count. Off by default (an e13 settings div renders identically). |
| v1.2.0 | 2026-12-03 | Engine e13: `data-summary-qty="on"` adds " X <qty>" to the order-summary line, the leading number of the selected core product's name ("FREE Gift Set (…) X 3" with 3 kits picked), and follows the selection. Off by default (an e12 settings div renders identically). |
| v1.1.0 | 2026-11-28 | Engine e12: theme colors, fonts, `data-layout` (card / compact / coupon) and `data-count-url` (a bonus's own goal, `data-gate="hub"`), for the Team Hub's saved bonuses. Every default is the e11 look (an older settings div renders identically). |
| v1.0.5 | 2026-11-27 | Engine e11: `data-row="off"` / `data-summary="off"` panel switches; the Team Hub banner's bonus loads it. |
| v1.0.4 | 2026-11-27 | Engine e10: on forms without the order-form enhancer the row sits under the product rows (not CF's order summary) and a FREE line goes into CF's native summary. |
| v1.0.3 | 2026-11-27 | Engine e9: in a very narrow form column (< 240px box) the value pill and the items label wrap instead of spilling out. |
| v1.0.2 | 2026-11-27 | Engine e8: on a 2-step form, a strip above the step header (thumbnail, name, "Included with every order", value pill) so the bonus is seen on step 1. |
| v1.0.1 | 2026-11-27 | Engine e7: the order-summary line no longer flickers when the order-form enhancer rebuilds the summary (every counter update / kit switch). |
| v1.0.0 | 2026-11-27 | First version (engine e6). Its summary line blinks off briefly on each summary rebuild: move pages to v1.0.1. |

---

## 📦 Source Files

### Core Engine
**File:** `bump-selector-v1.2.10.js` (~615 lines) — current version. `bump-selector-v1.2.9.js`, `bump-selector-v1.2.8.js`, and `bump-selector-v1.2.7.js` remain for funnels already pointed at them (never delete/rename live CDN files).

**Responsibilities:**
- Read configuration from `window.BUMP_CONFIG`
- Create dropdown UI for bumps with variants
- Handle checkbox toggles & select changes
- Manage product selection state
- Monitor order summary for consistency
- Provide public API

**Key Functions:**
- `initFromConfig()` - Initialize from configuration
- `activateBump(cfg)` - Check bump & select variant
- `deactivateBump(cfg)` - Uncheck bump
- `saveCurrentSelections()` - Save state
- `restoreSelections()` - Restore state

**Public API:**
```javascript
BumpSelector.init(configArray)        // Initialize with custom config
BumpSelector.getState()                // Get current bump selections
BumpSelector.setState(state)           // Restore saved state
```

---

### Base Styles
**File:** `bump-selector-base.css` (~60 lines)

**Covers:**
- `.bump-selector-wrap` - Wrapper container
- `select` - Dropdown input styling
- `.quantity-selector-label` - Label styling
- Focus & default states
- Basic colors & spacing

**Colors:**
- Border: `#DAA520` (gold)
- Background: `#FFFACD` (light yellow)
- Text: `#8B4513` (saddle brown)

---

### Enhanced Effects
**File:** `bump-selector-fx.css` (~200 lines)

**Features:**
- Animated gold borders
- Continuous sheen effect
- Micro-bounce animation
- Label nudge animation
- Error shake animation
- `:has()` selector support
- Fallback `.attention-pulse` class
- `prefers-reduced-motion` support

**Note:** Already exists in repo, included in this refactor unchanged

---

<!-- protocols:start -->
## 🩹 1st Hour Protocols Upsell (`cdn/protocols/`)

The 15-book Protocols OTO. The page holds one fixed mount element; the step's **Footer Code** sets `window.P3_CONFIG` (the step's 16 product ids) and loads the engine below, which draws the whole ordering section. Generated per step by the Team Hub Protocols workbench. Details: [protocols/README.md](protocols/README.md).

| Version | File | Status |
|---|---|---|
| 3.1.0 | [`1st-hour-protocols-v3.1.0.js`](https://cdn.jsdelivr.net/gh/entremaxmedia/cfaddins@main/cdn/protocols/1st-hour-protocols-v3.1.0.js) | **current** |

Source, build and SOP: acelib `Upsells/1st Hour/Protocols Upsell/`. Versioned files are never edited; a change is a new version.
<!-- protocols:end -->

---

## 🧾 Other Order-Form Scripts

### `cc-exp-formatter-v1.0.0.js` — Card expiry auto-format (EasyPayDirect) — added Nov 23, 2026
CF's `lander.js` only formats the card expiry box on **Recurly** forms. On **EasyPayDirect** nothing inserts the "/", but CF splits the value on "/" at submit, so a customer who types `630` is declined. This script formats `input[name="purchase[credit_card_exp_date_month_year]"]` as `MM/YY` while typing and normalizes on blur/submit (`630`, `0630`, `6/30`, `06/2030` → `06/30`). It does nothing on Recurly or Stripe forms and nothing if loaded twice.

Footer Code, right after Phone-Validation:
```html
<!-- Card expiry auto-format (EasyPayDirect) -->
<script src="https://cdn.jsdelivr.net/gh/entremaxmedia/cfaddins@main/cdn/cc-exp-formatter-v1.0.0.js"></script>
```
Source, tests and the read-only audit script: acelib `Snippets/cc-exp-formatter/`.

---

## 🎯 Quick Navigation

| Need | Go To |
|------|-------|
| Get started quickly | [QUICK_START.md](QUICK_START.md) |
| Understand the architecture | [BUMP_SELECTOR_README.md](BUMP_SELECTOR_README.md) |
| Learn what changed | [REFACTORING_SUMMARY.md](REFACTORING_SUMMARY.md) |
| Find a solution | BUMP_SELECTOR_README.md → Troubleshooting |
| Customize colors | QUICK_START.md → CSS Customization |
| Configure bumps | QUICK_START.md → Configuration Options |
| See the API | BUMP_SELECTOR_README.md → Public API |
| Migrate from old code | BUMP_SELECTOR_README.md → Migration |

---

## 🔧 Common Tasks

### Add Bump Selector to a New Funnel

1. Open [QUICK_START.md](QUICK_START.md)
2. Copy footer code template
3. Find your product IDs
4. Update `window.BUMP_CONFIG`
5. Save & test

**Time:** ~5 minutes

---

### Customize Bump Styles

1. Open [QUICK_START.md](QUICK_START.md) → CSS Customization
2. Add custom CSS to your funnel
3. Override base colors/sizes as needed

**Customizable:**
- Border colors
- Background colors
- Text colors & fonts
- Animation speeds
- Spacing & sizing

---

### Troubleshoot Issues

1. Open [BUMP_SELECTOR_README.md](BUMP_SELECTOR_README.md) → Troubleshooting
2. Find your issue
3. Follow the solution steps

**Common Issues:**
- Bumps not appearing
- Dropdowns not working
- Variants showing in product list
- Order summary not updating
- Animations not smooth

---

### Understand the Architecture

1. Read [REFACTORING_SUMMARY.md](REFACTORING_SUMMARY.md) → Overview
2. Check [BUMP_SELECTOR_README.md](BUMP_SELECTOR_README.md) → Module Responsibilities
3. Review source code with JSDoc comments

---

## 📋 Configuration Template

```javascript
<script>
window.BUMP_CONFIG = [
  {
    mainProductId: 'YOUR_PRODUCT_ID',
    associatedIds: ['VARIANT_1', 'VARIANT_2'],
    includeMainInDropdown: true,
    defaultIndex: 0,
    featuredText: '*BONUS!*',
    preSelected: false
  }
];
</script>
<script src="https://cdn.jsdelivr.net/gh/kratner/ace-media-cfaddins@main/cdn/bump-selector-v1.2.10.js"></script>
```

**Note:** `window.BUMP_CONFIG` array order no longer needs to match the live DOM order of the bump blocks (fixed in v1.2.8 — see [Recent Changes](#-recent-changes)). v1.2.9 and v1.2.10 each fix a different race that could leave two variants of the same bump checked and charged together — see [Recent Changes](#-recent-changes).

---

## 🚦 Load Order (Critical!)

```html
<!-- 1. Hide variants -->
<script>window.FORCE_HIDE_PRODS = [...]; </script>
<script src="product-row-hider.js"></script>

<!-- 2. Load CSS -->
<link href="bump-selector-base.css">
<link href="bump-selector-fx.css">

<!-- 3. Define config -->
<script>window.BUMP_CONFIG = [...]; </script>

<!-- 4. Load engine -->
<script src="bump-selector-v1.2.10.js"></script>

<!-- 5. CF Pro Tools -->
<script src="cfptaddons.com/...js" defer></script>
```

---

## 📊 Project Statistics

| Metric | Value |
|--------|-------|
| Total Files | 6 (2 JS, 2 CSS, 2 Markdown, 1 HTML) |
| JavaScript Engine | 600 lines |
| Base CSS | 60 lines |
| FX CSS | 200 lines (existing) |
| Documentation | 1,200+ lines |
| HTML Footer Reduction | 60% (831 → 331 lines) |
| Reusability | Universal (all funnels) |
| Browser Support | All modern browsers |
| Dependencies | jQuery, ClickFunnels |
| CDN URLs | 3 (js, base.css, fx.css) |

---

## ✅ Checklist for New Funnels

- [ ] Copy footer code template from QUICK_START.md
- [ ] Find your product IDs in ClickFunnels
- [ ] Update mainProductId in BUMP_CONFIG
- [ ] Update associatedIds with your variants
- [ ] Adjust defaultIndex if needed
- [ ] Update featuredText with your badge (optional)
- [ ] Save footer code
- [ ] Test bump selector functionality
- [ ] Test form validation
- [ ] Check order summary updates
- [ ] Test on mobile
- [ ] Customize colors if desired (optional)

---

## 🐛 Getting Help

### For Configuration Issues
→ See [QUICK_START.md](QUICK_START.md) Configuration Options

### For Technical Questions
→ See [BUMP_SELECTOR_README.md](BUMP_SELECTOR_README.md) Architecture Section

### For Troubleshooting
→ See [BUMP_SELECTOR_README.md](BUMP_SELECTOR_README.md) Troubleshooting Section

### For Refactoring Details
→ See [REFACTORING_SUMMARY.md](REFACTORING_SUMMARY.md)

### For Development Issues
→ Check GitHub repo: https://github.com/kratner/ace-media-cfaddins

---

## 🔗 External Resources

| Resource | URL |
|----------|-----|
| GitHub Repository | https://github.com/kratner/ace-media-cfaddins |
| CDN (bump-selector-v1.2.10.js) | https://cdn.jsdelivr.net/gh/kratner/ace-media-cfaddins@main/cdn/bump-selector-v1.2.10.js |
| CDN (bump-selector-v1.2.9.js, legacy) | https://cdn.jsdelivr.net/gh/kratner/ace-media-cfaddins@main/cdn/bump-selector-v1.2.9.js |
| CDN (bump-selector-v1.2.8.js, legacy) | https://cdn.jsdelivr.net/gh/kratner/ace-media-cfaddins@main/cdn/bump-selector-v1.2.8.js |
| CDN (bump-selector-v1.2.7.js, legacy) | https://cdn.jsdelivr.net/gh/kratner/ace-media-cfaddins@main/cdn/bump-selector-v1.2.7.js |
| CDN (bump-selector-base.css) | https://cdn.jsdelivr.net/gh/kratner/ace-media-cfaddins@main/cdn/bump-selector-base.css |
| CDN (bump-selector-fx.css) | https://cdn.jsdelivr.net/gh/kratner/ace-media-cfaddins@main/cdn/bump-selector-fx.css |
| ClickFunnels Docs | https://www.clickfunnels.com/help |
| CF Pro Tools | https://cfptaddons.com |

---

## 📅 Version Information

| Version | Date | Status | Notes |
|---------|------|--------|-------|
| v1.2.10 | Aug 25, 2026 | ✅ Production (current) | Fixed the "notify CF Pro Tools" change-trigger (in initFromConfig + restoreSelections) re-checking a bump's mainProductId on top of the selected variant |
| v1.2.9 | Aug 17, 2026 | 📦 Legacy | Fixed restoreSelections() leaving two variants of the same bump checked/charged after a main-product change — still live for funnels pointed at it |
| v1.2.8 | Jul 24, 2026 | 📦 Legacy | Bump containers matched by product ID (data-title), no longer order-dependent — still live for funnels pointed at it |
| v1.2.7 | Jan 27, 2026 | 📦 Legacy | Modularized refactor — still live for funnels pointed at it |
| v1.2.6 | Earlier | 📦 Legacy | Available in GitHub history |
| v1.2.5 | Earlier | 📦 Legacy | Available in GitHub history |

---

## 📝 Recent Changes

### v1.2.10 Fixed Duplicate Variant Charge on the CFPT Notify-Trigger (Aug 25, 2026)

**Bug fixed:** v1.2.9 (below) closed one duplicate-charge race but left a
second, related one. Both `initFromConfig()`'s startup pass and
`restoreSelections()` end by calling `cfg.$visibleChk.trigger('change')` on
each checked bump's native visible checkbox — necessary so CF Pro Tools'
"Multiple Bumps" add-in registers the bump as active in its own bookkeeping.

Inspecting CF Pro Tools' actual source confirmed the mechanism: at page
load, "Multiple Bumps" hardcodes that checkbox's `value` attribute to the
bump's `mainProductId` (`.find('[name="purchase[product_ids][]"]').val(bumpId)`),
independent of whatever variant our dropdown has selected, and binds
`.orderFormBump input[type="checkbox"][name="purchase[product_ids][]"]`'s
`change` event to unconditionally set `#cfAR`'s mirror checkbox for that
`value` to `checked` — with no clearing of sibling variant checkboxes. Our
notify-trigger fires this handler **after** we'd already correctly enforced
single-variant exclusivity, so CF Pro Tools re-checked the base/mainProductId
variant on top of the one we'd just set, with nothing downstream to correct
it — both got submitted.

**Real order affected:** 1st Hour Trauma First Aid Kit funnel (13688167),
Launch - Long Copy step, reported 8/25/2026 — shopper was charged for both
"1 Expert Survivalist Kit" ($29.00) + "2 Expert Survivalist Kits, 15% Off"
($49.30), and both "1 Water Filter Straw" ($19.95) + "2 Water Filter Straws,
15% Off" ($33.92), in the same transaction after switching the main product
tier to "3 Trauma First Aid Kit."

**Fix:** new `enforceExclusivityAfterNotify()` re-runs
`uncheckAllVariantIds(cfg, cfg.currentValue)` + re-checks `cfg.currentValue`
immediately after the notify-trigger loop, in both `initFromConfig()` and
`restoreSelections()`, so our selection is always the last word before the
final order-summary rebuild.

✅ **Backwards compatible:** no `BUMP_CONFIG` changes required. Affects any
funnel with a variant-dropdown bump and the CF Pro Tools "Multiple Bumps" /
"Bump Content" add-ins — broader than the v1.2.9 case, since it doesn't
require a main-product-tier change to trigger on initial page load (though
the 1st Hour report did involve one).

**Not yet independently verified live** — this fix is grounded in reading CF
Pro Tools' actual "Multiple Bumps" source (`cdn.cfptaddons.com/...`) rather
than a reproduced browser test. **Test on the 1st Hour Launch - Long Copy
order form before rolling to other funnels.**

**Existing funnels:** stay on `bump-selector-v1.2.9.js` or earlier unless
switched to v1.2.10 — nothing was renamed or removed. Prioritize any funnel
combining a variant-dropdown bump with CF Pro Tools' "Multiple Bumps" /
"Bump Content" add-ins for the upgrade.

### v1.2.9 Fixed Duplicate Variant Charge on Main-Product Change (Aug 17, 2026)

**Bug fixed:** Every code path that checks a bump variant — `activateBump()` and
the dropdown's `change` handler — calls `uncheckAllVariantIds()` first to make
sure only one variant of a bump (e.g. "1 CPR Car Kit" vs. "2 CPR Car Kits, 15%
Off") is ever checked at a time. `restoreSelections()` — fired ~600ms after the
shopper changes the **main product/tier** (`bindCoreProductChange`) — was the
one path that skipped this step. It re-checked the previously-saved variant
directly, without clearing sibling variant IDs first.

CF Pro Tools' "Bump Content" / "Multiple Bumps" add-ins re-render and
re-default a bump's native checkbox whenever the main product changes. When
that happened inside the 600ms window between `saveCurrentSelections()` and
`restoreSelections()`, the saved variant got checked **on top of** the add-in's
own default checkbox instead of replacing it — leaving both checked, and both
submitted as separate paid line items.

**Real order affected:** 1st Hour Trauma First Aid Kit funnel (13688167),
Launch - Long Copy step, 8/11/2026 — shopper switched the main product to the
5-Kit Full Family Bundle tier and was charged for both "1 CPR Car Kit"
($29.99) and "2 CPR Car Kits, 15% Off" ($50.98) in the same transaction.

**Fix:** `restoreSelections()` now calls `uncheckAllVariantIds()` before
re-checking the saved value, matching `activateBump()` and the select
`change` handler.

✅ **Backwards compatible:** no `BUMP_CONFIG` changes required. Only affects
the restore-after-main-product-change path; funnels without multiple main
product tiers, or without a variant-dropdown bump, were never exposed to this.

**Existing funnels:** stay on `bump-selector-v1.2.8.js` or `v1.2.7.js` unless
switched to v1.2.9 — nothing was renamed or removed. Any funnel that offers
more than one main-product tier **and** a quantity/variant bump dropdown
should be prioritized for the upgrade, since that's the exact combination that
triggers the bug.

### v1.2.8 Order-Independent Bump Matching (Jul 24, 2026)

**Bug fixed:** `findBumpContainerByCfg()` located each bump's `.orderFormBump`
wrapper by first searching for a `<input type="radio" value="{productId}">`
and walking up to `.closest('.orderFormBump')`. On pages where CF's bump
checkboxes carry no product ID (they're often just a generic, non-unique
`id="bump-offer"`), that lookup always failed and matching silently fell back
to pairing `window.BUMP_CONFIG` array position with `.orderFormBump` DOM
position. If CF Pro Tools' "Multiple Bumps"/"Bump Content" add-ins rendered
the bump blocks in a different order than the config array listed them, a
bump's dropdown/badge got injected into a *different* bump's header —
e.g. two variant bumps' quantity dropdowns and discount badges swapping with
each other, and the order summary showing the wrong line item for what was
checked.

**Fix:** container lookup now tries `[data-title="cf-multi-bump-{productId}"]`
first — the wrapper CF Pro Tools' "Multiple Bumps" add-in already tags with
the real product ID, independent of DOM order — before falling back to the
old radio-lookup and positional-index behavior. `window.BUMP_CONFIG` entries
no longer need to be listed in the same order the bumps render on the page.

✅ **Backwards compatible:** the v1.2.7 radio-lookup and positional-index
fallbacks are unchanged and still run if the data-title match finds nothing,
so any funnel without CF Pro Tools' "Multiple Bumps" markup behaves exactly
as before. No BUMP_CONFIG changes required to adopt v1.2.8.

**Existing funnels:** stay on `bump-selector-v1.2.7.js` unless/until you
switch them to v1.2.8 — per the CDN safety rules, nothing was renamed or
removed.

### v1.2.7 Modularization (Jan 27, 2026)
✅ **NEW:**
- Separate JavaScript engine file
- Separate base CSS file
- Configuration-driven design
- Public API (init, getState, setState)
- Comprehensive documentation
- Quick start guide

✅ **IMPROVED:**
- Code organization & maintainability
- Reusability across funnels
- HTML footer reduced by 60%
- Better caching (external files)
- Easier to update & test

✅ **UNCHANGED:**
- All v1.2.6 features preserved
- All functionality intact
- Compatible with CF Pro Tools
- Same behavior & animations

---

## 🎓 Learning Path

**New to Bump Selector?**
1. Read: [QUICK_START.md](QUICK_START.md) (5 min)
2. Copy: Footer code template
3. Configure: Your BUMP_CONFIG
4. Test: In your funnel

**Want to understand it better?**
1. Read: [BUMP_SELECTOR_README.md](BUMP_SELECTOR_README.md) (15 min)
2. Review: Architecture & modules
3. Explore: Configuration options
4. Customize: Colors & styling

**Integrating with other tools?**
1. Check: CF Pro Tools compatibility
2. Review: Load order requirements
3. Test: Integration scenarios
4. Troubleshoot: Any issues

---

## 📞 Support & Feedback

For bugs, feature requests, or documentation improvements:

**GitHub Issues:** https://github.com/kratner/ace-media-cfaddins/issues

Include:
- Your ClickFunnels order form name
- Product IDs you're using
- Description of issue
- Browser/device info
- Steps to reproduce

---

**Last Updated:** August 25, 2026  
**Maintainer:** Keith Ratner / Entremax Media  
**License:** © 2026 Entremax Media
