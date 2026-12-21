/* ============================================================================
   FILE: Page-Guard-v1.0.0.js
   PATH: Snippets/Page-Guard/Page-Guard-v1.0.0.js (acelib source; served as cdn/page-guard-v1.0.0.js)
   ----------------------------------------------------------------------------
   Page Guard: blocks right-click and the DevTools / view-source / save-page
   keyboard shortcuts for outside visitors. Our own team unlocks it per browser.

   ClickUp: 1k5yupgy2vf "Build script to block right-click & inspect on our
   pages for outside users" (requested by Alec; Alec reviews).

   WHAT IT IS: a deterrent. It stops the casual copier (right-click > Inspect,
   F12, Ctrl+U). It cannot stop someone who opens DevTools from the browser
   menu, turns off JavaScript, or downloads the HTML with curl. No page script
   can; anything the browser shows, the visitor can save.

   WHAT IT BLOCKS (outside visitors only)
     - Right-click menu, everywhere EXCEPT form fields (input, textarea,
       select, contenteditable), so customers can still paste an address.
     - F12; Ctrl+Shift+I / J / C / K (Windows/Linux); Cmd+Opt+I / J / C (Mac)
     - Ctrl+U / Cmd+Opt+U (view source); Ctrl+S / Cmd+S (save page)
   It leaves copy/paste, text selection and every other key alone.

   It deliberately does NOT use "DevTools detection" tricks (debugger loops,
   window-size checks, console traps): they slow the page, misfire on real
   customers (docked side panels, zoom, some phones) and can freeze checkout.

   STAFF UNLOCK (per browser, per domain; lasts 1 year)
     Open any page with  ?emxstaff=<team key>   -> guard off in this browser
     Open any page with  ?emxstaff=off           -> guard back on (to test)
     The key itself is not in this file, only its FNV-1a hash, so reading the
     source does not give it away. The team key lives in
     Snippets/Page-Guard/README.md. Cookie: emx_staff=1 (+ localStorage copy).

   NEVER RUNS
     - inside an iframe (CF editor preview, Team Hub Compare/Preflight)
     - on app.clickfunnels.com / *.clickfunnels.com editor hosts
     - under automation (navigator.webdriver: our Playwright screenshot,
       Proof and audit tools)
     - when window.EMX_PAGE_GUARD_OFF === true is set before it loads

   USAGE (funnel Head Tracking Code or a page's Footer Code): one script tag
   whose src is
     https://cdn.jsdelivr.net/gh/entremaxmedia/cfaddins@main/cdn/page-guard-v1.0.0.js
   (no tags in this comment on purpose: a quoted closing script tag ends an
   inline paste early)

   REVISION HISTORY
     v1.0.0  2026-12-21  First version (Keith's PC session, for Alec's review).
============================================================================ */
(function () {
  'use strict';
  if (window.__emxPageGuard) return; // load once
  var VERSION = '1.0.0';
  var KEY_HASH = '9fbc3750';           // FNV-1a 32-bit of the team key
  var COOKIE = 'emx_staff';
  var state = { version: VERSION, active: false, reason: '' };
  window.__emxPageGuard = state;

  function fnv1a(s) {
    var h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return ('0000000' + h.toString(16)).slice(-8);
  }

  function setStaff(on) {
    try {
      var exp = on ? 'max-age=31536000' : 'max-age=0';
      document.cookie = COOKIE + '=1; path=/; ' + exp + '; SameSite=Lax';
    } catch (e) {}
    try {
      if (on) localStorage.setItem(COOKIE, '1');
      else localStorage.removeItem(COOKIE);
    } catch (e) {}
  }

  function isStaff() {
    try { if (/(?:^|;\s*)emx_staff=1(?:;|$)/.test(document.cookie)) return true; } catch (e) {}
    try { if (localStorage.getItem(COOKIE) === '1') return true; } catch (e) {}
    return false;
  }

  // Handle ?emxstaff=... and strip it from the address bar.
  try {
    var params = new URLSearchParams(location.search);
    var val = params.get('emxstaff');
    if (val !== null) {
      if (val === 'off') setStaff(false);
      else if (fnv1a(val) === KEY_HASH) setStaff(true);
      params.delete('emxstaff');
      if (history.replaceState) {
        var qs = params.toString();
        history.replaceState(history.state, '', location.pathname + (qs ? '?' + qs : '') + location.hash);
      }
    }
  } catch (e) {}

  function skipReason() {
    if (window.EMX_PAGE_GUARD_OFF === true) return 'off-flag';
    try { if (window.self !== window.top) return 'iframe'; } catch (e) { return 'iframe'; }
    if (/(^|\.)clickfunnels\.com$/i.test(location.hostname)) return 'cf-host';
    if (navigator.webdriver) return 'automation';
    if (isStaff()) return 'staff';
    return '';
  }

  var why = skipReason();
  if (why) { state.reason = why; return; }

  function isField(el) {
    for (; el && el.nodeType === 1; el = el.parentElement) {
      var tag = el.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
      if (el.isContentEditable) return true;
    }
    return false;
  }

  function onContextMenu(e) {
    if (isField(e.target)) return;
    e.preventDefault();
  }

  function onKeyDown(e) {
    var k = (e.key || '').toLowerCase();
    var code = e.keyCode || e.which;
    var ctrl = e.ctrlKey, meta = e.metaKey, shift = e.shiftKey, alt = e.altKey;
    var block =
      k === 'f12' || code === 123 ||
      (ctrl && shift && (k === 'i' || k === 'j' || k === 'c' || k === 'k')) ||
      (meta && alt && (k === 'i' || k === 'j' || k === 'c' || k === 'u' ||
                       code === 73 || code === 74 || code === 67 || code === 85)) ||
      (ctrl && !shift && !alt && k === 'u') ||
      ((ctrl || meta) && !shift && !alt && k === 's');
    if (block) {
      e.preventDefault();
      e.stopPropagation();
    }
  }

  window.addEventListener('contextmenu', onContextMenu, true);
  window.addEventListener('keydown', onKeyDown, true);
  state.active = true;
})();
