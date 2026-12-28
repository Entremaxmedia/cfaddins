/* ============================================================================
   FILE: a11y-fixes.js (same code as a11y-fixes-v1.3.0.js)
   PATH: Snippets/CDN/cfaddins/cdn/a11y-fixes.js (source: Snippets/A11y-Fixes/)
   CDN:  https://cdn.jsdelivr.net/gh/entremaxmedia/cfaddins@main/cdn/a11y-fixes.js
         Funnels load this unversioned file from their Head Tracking Code. It is kept
         in step with the current a11y-fixes-v*.js (Keith, 2026-12-25).
   ----------------------------------------------------------------------------
   Accessibility fixes for ClickFunnels Classic pages (WCAG 2.2 AA), loaded
   once per funnel from the funnel's Head Tracking Code. Fixes the shared
   problems found by the 2026-12-24 top-10 audit
   (Reports/Accessibility Audit/REPORT.md) without touching each page:

     - Text contrast: a short table of the colour pairs our templates use
       (CF 2-step progress tabs, "We Respect Your Privacy", countdown labels,
       grey captions, red-on-yellow / white-on-red banners, grey disclosure
       footers). A fix is applied only when the element fails 4.5:1 (3:1 for
       large text) AND the new colour passes.
     - Buttons: white text on a short list of button colours (our three
       reds, plus the orange-red, green and blue CTA colours found by the
       2026-12-28 top-20 audit) fails AA, so those button backgrounds get the
       same colour a touch darker, just enough to pass 4.5:1. Only those
       exact colours with white text; any other button colour is left alone.
       No background is darkened by more than 6 points of lightness (the
       v1.1.0 "virtually imperceptible" standard); colours that would need
       more are left for the editor.
     - Light tinted sub-text inside a button ("only available through this
       page", "70% DISCOUNT CODE HAS BEEN ACTIVATED") that fails on the
       button colour becomes white, when white passes.
     - Links inside text (Privacy / Terms): underlined.
     - Form controls with no name: CF's shipping_country dropdown, the bump
       selector's quantity dropdown, CF's native bump checkbox.
     - Shared images with no alt text (card logos, money-back banner,
       guarantee seal, next-day shipping, play button), matched by file name.
     - Video iframes with no title; Pack Your Box add buttons with no name.
     - The POWR countdown widget when it is 0 px tall: taken out of the Tab
       order so keyboard focus doesn't land on something invisible.
     - CF progress bars (role="progressbar") with no name: named from their
       text ("75% Complete"), or "Progress".
     - Order-form text fields named only by their placeholder ("Full
       Name..."): given that text as their name, so it is still read once
       the field has a value. CF's required fields (class required1) are
       marked required.
     - Order-form errors: CF shows a bad field only by a red border (the
       .error class or its inline rgb(185,21,23)). Those fields are marked
       invalid, and a hidden alert reads "Please check: Full Name, Email
       Address." when fields turn red. Our phone validator's red border is
       marked invalid too, but not read again (its own alert is read).

   What it never does: change layout (no margin, padding, width, display),
   touch input borders (CF's green/red validation), recolour any other
   button, recolour a button whose animation changes its colour (the
   animation would stop; a pulse is fine), touch the Team Hub smart banner,
   change anything inside an iframe, or run on *.clickfunnels.com (the
   editor). Set window.EMX_A11Y_OFF = true before it loads to turn it off
   on a page. Read window.__emxA11y for what it fixed, and
   window.__emxA11y.explain(element) for why it did or didn't fix one.

   Loads in <head>: waits for the page, then watches for CF re-rendering
   (2-step form steps, lazy sections) and fixes only what changed.

   REVISION HISTORY
   v1.0.0  2026-12-24  First version (Keith: "Let's build the CDN file and
                       its test for one funnel", test funnel Veteran Mystery
                       Box 13691291).
   v1.1.0  2026-12-24  Order buttons on the three button reds darkened just
                       enough to pass 4.5:1 (Keith, after the before/after
                       sample: "Visually, it's virtually imperceptible. Let's
                       go with it.").
   v1.2.0  2026-12-25  Placeholder-only fields named; CF's red-border errors
                       marked invalid and read out (Keith: "Yes" to building
                       v1.2 for these, after /audit-screen-reader found them
                       on the VMB order form).
   v1.3.0  2026-12-28  The colour pairs that still failed on 3+ of the top-20
                       funnels with v1.2.0 running (Reports/Accessibility
                       Audit/2026-12-28_top20-residual/), more button
                       colours, light sub-text inside buttons, backgrounds
                       behind a semi-transparent layer, CF progress bar
                       names, explain(). Buttons: one whose animation
                       changes its colour is left alone (a pulse is still
                       darkened); a button with a CSS transition is judged
                       on its new colour, not mid-fade; the page is looked
                       at again 1.5 s and 5 s after load. Keith: "yes,
                       build a11y-fixes v1.3.0".
============================================================================ */
(function () {
  'use strict';
  var VERSION = '1.3.0';
  if (window.__emxA11y || window.EMX_A11Y_OFF) return;
  if (/(^|\.)clickfunnels\.com$/i.test(location.hostname)) return;

  var STATE = window.__emxA11y = { version: VERSION, passes: 0, errors: 0 };

  /* ---------- colour helpers ---------- */
  function parse(c) {
    var m = /rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)/.exec(c || '');
    if (!m) return null;
    var a = m[4] === undefined ? 1 : (m[4].slice(-1) === '%' ? parseFloat(m[4]) / 100 : parseFloat(m[4]));
    return { r: +m[1], g: +m[2], b: +m[3], a: a };
  }
  function hex(h) { return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16), a: 1 }; }
  function toHex(c) { return [c.r, c.g, c.b].map(function (v) { return ('0' + Math.round(v).toString(16)).slice(-2); }).join(''); }
  function lum(c) {
    function ch(v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
    return 0.2126 * ch(c.r) + 0.7152 * ch(c.g) + 0.0722 * ch(c.b);
  }
  function ratio(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  function over(fg, bg) { // composite a semi-transparent text colour over its background
    if (fg.a >= 1) return fg;
    return { r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a), a: 1 };
  }
  function near(c, h) { var t = hex(h); return Math.abs(c.r - t.r) <= 3 && Math.abs(c.g - t.g) <= 3 && Math.abs(c.b - t.b) <= 3; }
  function neutral(c) { return Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b) <= 6; }

  /* Text colour fixes: [text colour, background ('light' = luminance > 0.8, or a hex), new text colour] */
  var FG_RULES = [
    ['007bff', 'light', '0062cc'],   // 2-step progress tab "Bonuses" (blue)
    ['28a745', 'light', '1e7e34'],   // 2-step progress tab "Order Confirmation" (green)
    ['e43b2c', 'light', 'b8241a'],   // CF red headline text on white / light grey
    ['e80000', 'ffe300', 'b00000'],  // red text on yellow banners
    ['0e8dc7', 'light', '0a6a96'],   // blue form instruction note
    // v1.3.0, from the 2026-12-28 top-20 audit (pair: funnels it failed on)
    ['998800', 'ffe300', '706400'],  // countdown "HOUR / MIN" labels on yellow (14)
    ['e43b2c', 'ffe300', 'bf2618'],  // "These prices are Only Available Here" red on yellow (12)
    ['ff0000', 'light', 'e00000'],   // "LIMITED STOCK!" pure red on white (9)
    ['0075b2', 'e5e5e5', '006ba3'],  // "Once you leave this page" blue on light grey (7)
    ['474747', 'e43b2c', '313131'],  // large dark grey on red popup headline (7)
    ['ff0000', 'fdf107', 'd60000'],  // "BEST DEAL!" red on yellow product row (3)
    ['ff0000', 'fff5a3', 'd60000'],  // "FLASH SALE:" red on pale yellow (3)
    ['007bff', '2d2d2d', '3697ff'],  // dark-theme 2-step tab "Bonuses" (5)
    ['28a745', '2d2d2d', '2dba4e'],  // dark-theme 2-step tab "Order Confirmation" (5)
    ['e31c23', 'fff49e', 'c8161c'],  // Pack Your Box "+ ADD" red on pale yellow (4)
    ['e21c13', 'light', 'c41810'],   // 1st Hour upsell "ONE-TIME OFFER" red on light grey
    ['e21c13', '111111', 'ed332a'],  // 1st Hour upsell "LAST CHANCE" red on near-black
    ['e3161b', 'ffe500', 'c81318'],  // "FREE" red on yellow bar
    ['94a3b8', 'light', '8294ac']    // grey struck-through price (large text only: 3:1)
  ];
  var GREY_FIX = '666666';           // any mid-grey text on a light neutral background
  /* Background fixes, when the text is white and can't be darkened: [text, background, new background] */
  var BG_RULES = [
    ['ffffff', 'ff0000', 'e00000'],  // "THIS IS OUR BEST & FINAL OFFER" style red banners
    ['ffffff', '888888', '6b6b6b'],  // grey marketing-disclosure footers
    // v1.3.0 (each at most 6 points darker)
    ['ffe300', 'e00000', 'ca0000'],  // "ATTENTION:" yellow on red (5)
    ['ffe300', 'da1333', 'c6112e'],  // "ATTENTION:" yellow on crimson (5)
    ['ffe300', 'd70000', 'ca0000'],  // yellow on dark red
    ['ffe500', 'e3161b', 'c81318'],  // "ATTENTION:" yellow on red bar
    ['f0c030', 'bf0a30', 'a6092a'],  // "ONLY 297 FREE BOXES REMAIN" gold on red
    ['f8de09', 'e43b2c', 'e02d1d'],  // large yellow on CF red popup
    ['ffffff', 'ff1500', 'e91300'],  // "SPECIAL OFFER UNLOCKED" white on orange-red (5)
    ['ffffff', 'e43b2c', 'e02d1d'],  // white on CF red banner (3)
    ['ffffff', 'e0313d', 'df2d39'],  // "3 REMAINING TODAY" scarcity chip (3)
    ['ffffff', '17886f', '16846b'],  // white on teal (5)
    ['ffffff', 'f33200', 'e02e00'],  // white on orange-red (3)
    ['ffffff', 'b99a2c', 'ad9029']   // large white on gold (3:1)
  ];

  /* Order button reds, when the button text is white: [button background, darker background] (all 4.6:1 with white) */
  var BTN_RULES = [
    ['ff0000', 'eb0000'],  // "Secure your free ..." CTA buttons, VMB / TGB "Go To Step #2"
    ['ff1500', 'e91300'],  // TGB 2-step "Go To Step #2"
    ['e43b2c', 'd9382a'],  // CF's default button red
    // v1.3.0 (each at most 6 points darker; all 4.5:1 or better with white)
    ['ff2200', 'e71f00'],  // "ADD THE HATCHET TO MY ORDER" upsell buttons (7)
    ['0e9300', '0d8900'],  // "YES, ADD THE MINI SPYCAM" green upsell buttons (6)
    ['0e8dc7', '0c7db0'],  // blue 2-step "Go To Step #2" / "CONTINUE" (4)
    ['f33200', 'e02e00'],  // orange-red CTA (3)
    ['17886f', '16846b'],  // teal CTA
    ['e0313d', 'df2d39']   // red CTA
  ];
  var BTN = 'a.elButton, .elButton, button, [role="button"], input[type="submit"], input[type="button"]';

  var SKIP = '.elButton, button, [role="button"], input, select, textarea, option, svg, iframe, [data-emx-banner], [data-emx-a11y-live], [aria-hidden="true"]';

  function styleOf(el) { return window.getComputedStyle(el); }

  // Solid background behind an element, as the page shows it before our own fixes.
  // A semi-transparent layer (e.g. rgba(255,255,255,0.8)) is blended over the solid colour under it (v1.3.0).
  function bgOf(el) {
    var layers = [];
    for (var e = el; e && e.nodeType === 1; e = e.parentElement) {
      var orig = e.getAttribute('data-emx-a11y-bgorig');
      var cs = styleOf(e);
      if (!orig && cs.backgroundImage && cs.backgroundImage !== 'none') return null; // image or gradient: can't judge
      var c = orig ? hex(orig) : parse(cs.backgroundColor);
      if (c && c.a >= 0.99) return { c: blend(layers, c), el: layers.length ? null : e };
      if (c && c.a > 0.01) layers.push(c);
    }
    return { c: blend(layers, { r: 255, g: 255, b: 255, a: 1 }), el: null };
  }
  function blend(layers, base) {
    for (var i = layers.length - 1; i >= 0; i--) base = over(layers[i], base);
    return base;
  }
  function isLarge(cs) { var px = parseFloat(cs.fontSize) || 16; return px >= 24 || (px >= 18.66 && (parseInt(cs.fontWeight, 10) || 400) >= 700); }
  function ownText(el) {
    for (var n = el.firstChild; n; n = n.nextSibling) if (n.nodeType === 3 && n.nodeValue.trim().length) return true;
    return false;
  }
  function visible(el) { return el.getClientRects().length > 0; }

  // Colour fixes are set inline with !important, so no stylesheet rule can outrank them. The page's own inline
  // value is kept in data-emx-a11y-<x>was and put back when the fix no longer applies (a tab changes state).
  function setColor(el, prop, attr, h) {
    if (!el.hasAttribute(attr + 'was')) el.setAttribute(attr + 'was', el.style.getPropertyValue(prop) + '|' + el.style.getPropertyPriority(prop));
    el.style.setProperty(prop, '#' + h, 'important');
    el.setAttribute(attr, h);
  }
  function clearColor(el, prop, attr) {
    var h = el.getAttribute(attr), was = el.getAttribute(attr + 'was');
    if (h === null) return;
    var cur = parse(el.style.getPropertyValue(prop));
    if (cur && toHex(cur) === h && el.style.getPropertyPriority(prop) === 'important') {  // still ours: put the page's value back
      var p = (was || '|').split('|');
      if (p[0]) el.style.setProperty(prop, p[0], p[1] || ''); else el.style.removeProperty(prop);
    }
    el.removeAttribute(attr); el.removeAttribute(attr + 'was');
  }

  /* ---------- contrast ---------- */
  var WHY = new WeakMap(), WHYB = new WeakMap(); // explain(): the last decision per text element, and per button
  function why(el, r) { WHY.set(el, r); return r; }
  function whyB(el, r) { WHYB.set(el, r); return r; }
  // Light tinted text inside a button that fails on the button's colour (as shown now, after our own button fix): white.
  function fixButtonText(el, btn) {
    clearColor(el, 'color', 'data-emx-a11y-c');
    var bcs = styleOf(btn);
    if (bcs.backgroundImage && bcs.backgroundImage !== 'none') return why(el, 'button text: button has an image/gradient');
    if (animated(btn)) return why(el, 'button text: button animates its colour');
    var bg = parse(bcs.backgroundColor), raw = parse(styleOf(el).color);
    if (!bg || bg.a < 0.99 || !raw) return why(el, 'button text: no solid button colour');
    var fg = over(raw, bg), cs = styleOf(el), need = isLarge(cs) ? 3 : 4.5, white = { r: 255, g: 255, b: 255, a: 1 };
    if (ratio(fg, bg) >= need) return why(el, 'button text: passes');
    if (near(fg, 'ffffff')) return why(el, 'button text: white text (button colour decides)');
    if (lum(fg) < 0.45) return why(el, 'button text: not a light tint');
    if (ratio(white, bg) < need) return why(el, 'button text: white would fail too');
    setColor(el, 'color', 'data-emx-a11y-c', 'ffffff');
    return why(el, 'button text: tint -> white');
  }
  // An animation that changes the colour, background, filter or opacity would be frozen by our inline !important
  // colour, so those buttons are left alone. A pulse or nudge (transform only) is fine to recolour.
  function animated(el) {
    var cs = styleOf(el);
    if (!cs.animationName || cs.animationName === 'none') return false;
    if (!el.getAnimations) return true;
    try {
      return el.getAnimations().some(function (a) {
        if (!a.effect || !a.effect.getKeyframes) return true;
        return a.effect.getKeyframes().some(function (k) {
          for (var p in k) if (/^(background|backgroundColor|backgroundImage|color|filter|opacity)$/.test(p)) return true;
          return false;
        });
      });
    } catch (e) { return true; }
  }

  function fixText(el) {
    if (!visible(el)) return why(el, 'not visible');
    var btn = el.closest(BTN);
    if (btn && !el.closest('input, select, textarea, option, svg, iframe, [data-emx-banner], [data-emx-a11y-live], [aria-hidden="true"]')) return fixButtonText(el, btn);
    if (el.closest(SKIP)) return why(el, 'skipped (form control, banner, hidden or button)');
    clearColor(el, 'color', 'data-emx-a11y-c'); // re-judge from the page's own colour (its state may have changed)
    var cs = styleOf(el);
    var bg = bgOf(el);
    if (!bg) return why(el, 'background is an image, gradient or unknown');
    var raw = parse(cs.color);
    if (!raw) return why(el, 'no text colour');
    var fg = over(raw, bg.c);
    var need = isLarge(cs) ? 3 : 4.5;
    if (ratio(fg, bg.c) >= need) return why(el, 'passes');
    var light = lum(bg.c) > 0.8;
    var target = null;
    for (var i = 0; i < FG_RULES.length && !target; i++) {
      var r = FG_RULES[i];
      if (near(fg, r[0]) && (r[1] === 'light' ? light : near(bg.c, r[1]))) target = r[2];
    }
    if (!target && neutral(fg) && neutral(bg.c) && light && fg.r >= 0x80 && fg.r <= 0xb8) target = GREY_FIX;
    if (target && ratio(hex(target), bg.c) >= need) { setColor(el, 'color', 'data-emx-a11y-c', target); return why(el, 'text -> #' + target); }
    // white text that can't be darkened: darken its background instead, if that is safe for the rest of the block
    for (var j = 0; j < BG_RULES.length; j++) {
      var b = BG_RULES[j];
      if (near(fg, b[0]) && near(bg.c, b[1]) && bg.el && bg.el !== document.body && bg.el !== document.documentElement &&
          !bg.el.closest(SKIP) && ratio(fg, hex(b[2])) >= need && bgSafe(bg.el, bg.c, hex(b[2]))) {
        if (!bg.el.hasAttribute('data-emx-a11y-bgorig')) bg.el.setAttribute('data-emx-a11y-bgorig', toHex(bg.c));
        setColor(bg.el, 'background-color', 'data-emx-a11y-bg', b[2]);
        return why(el, 'background -> #' + b[2]);
      }
    }
    return why(el, 'fails, no rule for #' + toHex(fg) + ' on #' + toHex(bg.c) + (target ? ' (rule colour would not pass)' : ''));
  }
  // Darkening a background must not make other text in that block fail.
  function bgSafe(box, oldBg, newBg) {
    var texts = box.querySelectorAll('*'), n = 0;
    for (var i = 0; i < texts.length && n < 300; i++) {
      var t = texts[i];
      if (!ownText(t) || !visible(t)) continue;
      var b = bgOf(t);
      if (!b || b.el !== box) continue;
      n++;
      var cs = styleOf(t), c = parse(cs.color);
      if (!c) continue;
      var need = isLarge(cs) ? 3 : 4.5;
      var before = ratio(over(c, oldBg), oldBg), after = ratio(over(c, newBg), newBg);
      if (after < before && after < need) return false;
    }
    return true;
  }

  /* ---------- order buttons ---------- */
  // A button with a CSS transition shows its old colour for a moment after the page changes it, and a colour
  // read then is wrong. Transitions are switched off while the button is judged and put back straight after.
  function fixButton(el) {
    if (el.parentElement && el.parentElement.closest(BTN)) return;     // the outer button decides, not its inner span
    if (el.hasAttribute('data-emx-a11y-hov')) return;                  // pointer is on it: the page's hover colour shows
    var tv = el.style.getPropertyValue('transition'), tp = el.style.getPropertyPriority('transition');
    el.style.setProperty('transition', 'none', 'important');
    try { return judgeButton(el); }
    finally {
      void styleOf(el).backgroundColor;                                // apply the new colour with no transition
      if (tv) el.style.setProperty('transition', tv, tp); else el.style.removeProperty('transition');
    }
  }
  function judgeButton(el) {
    clearColor(el, 'background-color', 'data-emx-a11y-btn');           // re-judge from the page's own colour
    el.removeAttribute('data-emx-a11y-bgorig');
    if (!visible(el) || el.closest('[data-emx-banner], iframe')) return whyB(el, 'button: hidden or in banner');
    var cs = styleOf(el);
    if (cs.backgroundImage && cs.backgroundImage !== 'none') return whyB(el, 'button: image/gradient');   // can't judge
    if (animated(el)) return whyB(el, 'button: animates its colour (recolouring would stop it)');
    var bg = parse(cs.backgroundColor), fg = parse(cs.color);
    if (!bg || bg.a < 0.99 || !fg || !near(over(fg, bg), 'ffffff')) return whyB(el, 'button: not white text on a solid colour');
    for (var i = 0; i < BTN_RULES.length; i++) {
      var r = BTN_RULES[i];
      if (near(bg, r[0]) && ratio(over(fg, bg), bg) < 4.5 && ratio(over(fg, hex(r[1])), hex(r[1])) >= 4.5 && bgSafe(el, bg, hex(r[1]))) {
        el.setAttribute('data-emx-a11y-bgorig', toHex(bg));
        setColor(el, 'background-color', 'data-emx-a11y-btn', r[1]);
        return whyB(el, 'button -> #' + r[1]);
      }
    }
    return whyB(el, ratio(over(fg, bg), bg) >= 4.5 ? 'button: passes' : 'button: no rule for #' + toHex(bg));
  }

  // While the pointer is on a recoloured button, the page's own colour (and its :hover colour, e.g. CF's
  // elButtonColor4) shows; the darker red comes back when it leaves. Our own style changes here are not page changes.
  function hoverOn(e) {
    var b = e.target && e.target.closest && e.target.closest('[data-emx-a11y-btn]');
    if (!b || b.hasAttribute('data-emx-a11y-hov')) return;
    b.setAttribute('data-emx-a11y-hov', '1');
    var p = (b.getAttribute('data-emx-a11y-btnwas') || '|').split('|');
    if (p[0]) b.style.setProperty('background-color', p[0], p[1] || ''); else b.style.removeProperty('background-color');
    if (OBS) OBS.takeRecords();
  }
  function hoverOff(e) {
    var b = e.target && e.target.closest && e.target.closest('[data-emx-a11y-hov]');
    if (!b || (e.relatedTarget && b.contains(e.relatedTarget))) return;
    b.removeAttribute('data-emx-a11y-hov');
    var h = b.getAttribute('data-emx-a11y-btn');
    if (h) b.style.setProperty('background-color', '#' + h, 'important');
    if (OBS) OBS.takeRecords();
  }

  /* ---------- links in text ---------- */
  function fixLink(a) {
    if (a.hasAttribute('data-emx-a11y-u') || a.closest(SKIP) || a.closest('nav, header [role="navigation"]')) return;
    var cs = styleOf(a);
    if (cs.display !== 'inline' || /underline/.test(cs.textDecorationLine || cs.textDecoration)) return;
    var block = a.parentElement;
    while (block && styleOf(block).display === 'inline') block = block.parentElement;
    if (!block) return;
    var own = (a.textContent || '').trim().length, all = (block.textContent || '').trim().length;
    if (own && all > own + 3) { a.style.setProperty('text-decoration-line', 'underline', 'important'); a.setAttribute('data-emx-a11y-u', ''); }
  }

  /* ---------- names for controls ---------- */
  // Visible text only: innerText leaves out <style>/<script> contents and hidden parts.
  function txt(el) { return (el ? (el.innerText || '') : '').replace(/\s+/g, ' ').trim(); }
  function hasName(el) {
    if ((el.getAttribute('aria-label') || '').trim() || el.getAttribute('aria-labelledby') || (el.getAttribute('title') || '').trim()) return true;
    if (el.labels) for (var i = 0; i < el.labels.length; i++) {
      var l = el.labels[i], alts = '';
      l.querySelectorAll('img[alt]').forEach(function (im) { alts += im.getAttribute('alt'); });
      if (txt(l) || alts.trim()) return true;
    }
    return false;
  }
  function name(el, label, kind) {
    label = (label || '').replace(/\s+/g, ' ').replace(/^[\s:*-]+|[\s:*-]+$/g, '').slice(0, 150);
    if (!label) return;
    el.setAttribute('aria-label', label);
    el.setAttribute('data-emx-a11y-n', kind);
  }
  var SELECT_NAMES = { shipping_country: 'Country', country: 'Country', billing_country: 'Billing country',
    shipping_state: 'State / Province', state: 'State / Province', billing_state: 'Billing state / Province' };
  // Only visible controls are named: screen readers skip hidden ones, and a hidden popup is
  // named when it opens (the class/style change that shows it brings it back through process()).
  function fixSelect(s) {
    if (!visible(s) || hasName(s)) return;
    var n = SELECT_NAMES[(s.getAttribute('name') || '').toLowerCase()];
    if (n) return name(s, n, 'select');
    var prev = s.previousElementSibling;                       // bump selector: <label>Select Quantity:</label><select>
    if (prev && prev.tagName === 'LABEL' && !prev.htmlFor && txt(prev)) return name(s, txt(prev), 'select');
    var first = s.options && s.options[0] ? txt(s.options[0]) : '';
    if (/select|choose/i.test(first)) name(s, first.replace(/-{2,}.*$/, ''), 'select');
  }
  function fixCheck(c) {
    if (!visible(c) || hasName(c)) return;
    var head = c.closest('.bump-headline') || c.closest('.orderFormBump, .elOrderProductOptinBump');
    var label = head ? txt(head) : '';
    if (!label) {   // nearest short text around it; a whole paragraph or section is not a label
      for (var e = c.parentElement, i = 0; e && i < 3 && !label; e = e.parentElement, i++) { var t = txt(e); if (t && t.length <= 150) label = t; }
    }
    name(c, label, 'checkbox');
  }
  function fixPyb(btn) {
    if (!visible(btn) || hasName(btn) || (btn.innerText || '').trim()) return;
    var card = btn.parentElement;
    for (var i = 0; card && i < 5 && !card.querySelector('.pyb-title'); i++) card = card.parentElement;
    var t = card && card.querySelector('.pyb-title');
    if (t) name(btn, 'Add ' + txt(t), 'button');
  }

  function fixProgress(p) {
    if (!visible(p) || hasName(p)) return;
    name(p, txt(p) || 'Progress', 'progressbar');
  }

  /* ---------- images and frames ---------- */
  var IMG_ALT = [
    [/credit-only\.png/i, 'We accept Visa, Mastercard, American Express and Discover'],
    [/money-back-banner/i, '100% money back: 30 day money back guarantee'],
    [/20627de2a3449cbdbf4e9300f51569\/guarantee\.png/i, '100% satisfaction guaranteed'],
    [/nextday shipping icon/i, 'Next day shipping'],
    [/playbutton\.png/i, 'Play video'],
    [/arrow-flash-small\.gif/i, '']
  ];
  function fixImg(im) {
    if (im.hasAttribute('alt') || (im.getAttribute('aria-label') || '').trim()) return;
    var src = '';
    try { src = decodeURIComponent((im.getAttribute('src') || '') + ' ' + (im.getAttribute('data-src') || '')); } catch (e) { src = im.getAttribute('src') || ''; }
    for (var i = 0; i < IMG_ALT.length; i++) {
      if (IMG_ALT[i][0].test(src)) { im.setAttribute('alt', IMG_ALT[i][1]); im.setAttribute('data-emx-a11y-n', 'img'); return; }
    }
  }
  function fixFrame(f) {
    if ((f.getAttribute('title') || '').trim() || (f.getAttribute('aria-label') || '').trim()) return;
    var src = f.getAttribute('src') || f.getAttribute('data-src') || '';
    if (/stripe|paypal|braintree|recaptcha|google\.com\/recaptcha/i.test(src)) return; // payment and captcha frames: leave alone
    if (/vimeo|youtube|youtu\.be|wistia|vidalytics|loom/i.test(src)) f.setAttribute('title', 'Video');
    else if (visible(f) && src) f.setAttribute('title', 'Embedded content');
    else return;
    f.setAttribute('data-emx-a11y-n', 'iframe');
  }

  /* ---------- invisible focus stops (POWR countdown widget) ---------- */
  function fixHiddenFocus(el) {
    var r = el.getBoundingClientRect(), hidden = r.width === 0 || r.height === 0;
    var ours = el.getAttribute('data-emx-a11y-tab');
    if (hidden && ours === null) {
      el.setAttribute('data-emx-a11y-tab', el.hasAttribute('tabindex') ? el.getAttribute('tabindex') : '');
      el.setAttribute('tabindex', '-1');
      el.querySelectorAll('iframe, a[href], button').forEach(function (x) { x.setAttribute('tabindex', '-1'); });
    } else if (!hidden && ours !== null) {                     // it became visible: give focus back
      if (ours === '') el.removeAttribute('tabindex'); else el.setAttribute('tabindex', ours);
      el.removeAttribute('data-emx-a11y-tab');
      el.querySelectorAll('iframe, a[href], button').forEach(function (x) { x.removeAttribute('tabindex'); });
    }
  }

  /* ---------- order-form fields: names, required, errors ---------- */
  var FIELD = 'input:not([type]), input[type="text"], input[type="email"], input[type="tel"], input[type="number"], input[type="search"], input[type="url"], textarea';
  function clean(s) { return (s || '').replace(/\s+/g, ' ').replace(/[.\u2026]+\s*$/, '').replace(/^[\s:*-]+|[\s:*-]+$/g, '').trim(); }
  function fixField(f) {
    if (f.closest('[data-emx-banner]')) return;
    if (visible(f) && !hasName(f)) {
      var ph = clean(f.getAttribute('placeholder'));
      if (ph) name(f, ph, 'field');
    }
    if (/(^|\s)required1(\s|$)/.test(f.className) && !f.required && !f.hasAttribute('aria-required')) {
      f.setAttribute('aria-required', 'true'); f.setAttribute('data-emx-a11y-req', '');
    }
    fixInvalid(f);
  }
  // What the field is called, for the spoken error list.
  function fieldName(f) {
    var n = (f.getAttribute('aria-label') || '').trim();
    if (!n && f.labels && f.labels[0]) n = txt(f.labels[0]);
    return clean(n || f.getAttribute('placeholder') || SELECT_NAMES[(f.getAttribute('name') || '').toLowerCase()] || f.getAttribute('name') || 'a field');
  }
  // CF marks a bad field with the .error class or an inline red border, a good one with an inline green border.
  // Our phone validator uses its own red (#cc0000) and shows an alert(), which screen readers already read.
  function invalidKind(f) {
    var st = f.getAttribute('style') || '';
    if (f.classList.contains('error') || /185,\s*21,\s*23/.test(st)) return 'cf';
    if (/204,\s*0,\s*0|#cc0000/i.test(st)) return 'pv';
    return '';
  }
  var READY = false, lastTry = 0, toSay = [], sayTimer = null, LIVE = null;
  function fixInvalid(f) {
    var kind = invalidKind(f), ours = f.getAttribute('data-emx-a11y-inv');
    if (kind) {
      if (ours === kind) return;                                                  // already marked
      if (ours === null && f.getAttribute('aria-invalid') === 'true') return;     // the page handles it itself
      f.setAttribute('aria-invalid', 'true'); f.setAttribute('data-emx-a11y-inv', kind);
      // read out fields CF turns red right after an order attempt (not ones that turn red as you Tab past them)
      if (kind === 'cf' && READY && Date.now() - lastTry < 2500 && visible(f)) say(fieldName(f));
    } else if (!kind && ours !== null) {
      f.removeAttribute('aria-invalid'); f.removeAttribute('data-emx-a11y-inv');
    }
  }
  function say(n) {
    if (toSay.indexOf(n) < 0) toSay.push(n);
    if (!sayTimer) sayTimer = setTimeout(function () {
      sayTimer = null;
      var msg = 'Please check: ' + toSay.join(', ') + '.'; toSay = [];
      if (!LIVE || !LIVE.isConnected) return;
      LIVE.textContent = '';                                         // clear first so the same message is read again
      setTimeout(function () { LIVE.textContent = msg; STATE.announced = (STATE.announced || 0) + 1; STATE.lastMessage = msg; if (OBS) OBS.takeRecords(); }, 60);
    }, 300);
  }
  function makeLive() {
    LIVE = document.createElement('div');
    LIVE.setAttribute('role', 'alert');
    LIVE.setAttribute('aria-live', 'assertive');
    LIVE.setAttribute('data-emx-a11y-live', '');
    // visually hidden, out of the page flow: nothing on the page moves
    LIVE.style.cssText = 'position:absolute!important;width:1px!important;height:1px!important;margin:-1px!important;padding:0!important;overflow:hidden!important;clip:rect(0 0 0 0)!important;clip-path:inset(50%)!important;white-space:nowrap!important;border:0!important;';
    document.body.appendChild(LIVE);
  }
  function noteTry(e) {
    var t = e.target && e.target.closest && e.target.closest(BTN + ', a[href="#submit-form"], a[href="#"]');
    if (e.type === 'keydown' && e.key !== 'Enter') return;
    if (t || (e.type === 'keydown' && e.target && e.target.matches && e.target.matches(FIELD))) lastTry = Date.now();
  }

  /* ---------- run ---------- */
  function each(root, sel, fn) {
    if (root.nodeType !== 1) return;
    if (root.matches && root.matches(sel)) safe(fn, root);
    var list = root.querySelectorAll(sel);
    for (var i = 0; i < list.length; i++) safe(fn, list[i]);
  }
  function safe(fn, el) { try { fn(el); } catch (e) { STATE.errors++; } }

  function textElements(root) {
    var out = [], seen = new Set();
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    for (var n = w.nextNode(); n; n = w.nextNode()) {
      var p = n.parentElement;
      if (p && !seen.has(p) && n.nodeValue.trim().length && !/^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE)$/.test(p.tagName)) { seen.add(p); out.push(p); }
    }
    if (root.nodeType === 1 && ownText(root) && !seen.has(root)) out.push(root);
    return out;
  }

  function process(root) {
    if (!root || root.nodeType !== 1 || !root.isConnected) return;
    each(root, 'select', fixSelect);
    each(root, FIELD, fixField);
    each(root, 'input[type="checkbox"], input[type="radio"]', fixCheck);
    each(root, 'button.pyb-btn', fixPyb);
    each(root, 'img', fixImg);
    each(root, 'iframe', fixFrame);
    each(root, 'web-component-embed', fixHiddenFocus);
    each(root, '[role="progressbar"]', fixProgress);
    each(root, 'a[href]', fixLink);
    each(root, BTN, fixButton);
    if (root.nodeType === 1 && root.matches(BTN)) safe(fixButton, root);
    textElements(root).forEach(function (el) { safe(fixText, el); });
  }

  function counts() {
    var q = function (s) { return document.querySelectorAll(s).length; };
    return {
      contrastText: q('[data-emx-a11y-c]'), contrastBackground: q('[data-emx-a11y-bg]'), buttonsRecoloured: q('[data-emx-a11y-btn]'), linksUnderlined: q('[data-emx-a11y-u]'),
      selects: q('[data-emx-a11y-n="select"]'), checkboxes: q('[data-emx-a11y-n="checkbox"]'), buttons: q('[data-emx-a11y-n="button"]'),
      images: q('[data-emx-a11y-n="img"]'), iframes: q('[data-emx-a11y-n="iframe"]'), hiddenFocus: q('[data-emx-a11y-tab]'), progressbars: q('[data-emx-a11y-n="progressbar"]'),
      fieldsNamed: q('[data-emx-a11y-n="field"]'), required: q('[data-emx-a11y-req]'), invalid: q('[data-emx-a11y-inv]'), errorsRead: STATE.announced || 0
    };
  }
  STATE.counts = counts;
  // Why an element was or wasn't fixed (read only; for testing and support). Text: the element holding the text.
  STATE.explain = function (el) {
    if (!el || el.nodeType !== 1) return 'not an element';
    var b = el.closest(BTN);
    return { text: WHY.get(el) || 'not judged yet (no own text, or not processed)', button: b ? (WHYB.get(b) || 'not judged') : null,
      color: styleOf(el).color, background: (bgOf(el) || {}).c ? '#' + toHex(bgOf(el).c) : 'unknown' };
  };

  var pending = new Set(), timer = null, OBS = null;
  function schedule(el) {
    pending.add(el);
    if (!timer) timer = setTimeout(flush, 200);
  }
  function flush() {
    timer = null;
    var roots = Array.from(pending); pending.clear();
    roots.forEach(function (r) { if (!roots.some(function (o) { return o !== r && o.contains && o.contains(r); })) process(r); });
    if (OBS) OBS.takeRecords();  // our own style/attribute changes from this pass: not page changes, don't re-run on them
    STATE.passes++;
  }

  function start() {
    try {
      OBS = new MutationObserver(function (muts) {
        for (var i = 0; i < muts.length; i++) {
          var m = muts[i];
          if (m.type === 'attributes') schedule(m.target);
          else for (var j = 0; j < m.addedNodes.length; j++) { var n = m.addedNodes[j]; schedule(n.nodeType === 1 ? n : m.target); }
        }
      });
      OBS.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'style', 'src', 'data-src'] });
      makeLive();
      process(document.body);
      OBS.takeRecords();
      STATE.passes++;
      READY = true;   // fields already red when the page loads are marked, not read out
      document.addEventListener('click', function (e) { try { noteTry(e); } catch (x) { STATE.errors++; } }, true);
      document.addEventListener('keydown', function (e) { try { noteTry(e); } catch (x) { STATE.errors++; } }, true);
      // Stylesheets and fonts that arrive after load change colours without any DOM change: look again twice.
      window.addEventListener('load', function () {
        schedule(document.body);
        setTimeout(function () { schedule(document.body); }, 1500);
        setTimeout(function () { schedule(document.body); }, 5000);
      });
      document.addEventListener('mouseover', function (e) { try { hoverOn(e); } catch (x) { STATE.errors++; } }, true);
      document.addEventListener('mouseout', function (e) { try { hoverOff(e); } catch (x) { STATE.errors++; } }, true);
    } catch (e) { STATE.errors++; }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
