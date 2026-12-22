/* ============================================================================
   FILE: Page-Guard-v1.1.0.js
   PATH: Snippets/Page-Guard/Page-Guard-v1.1.0.js (acelib source; served as cdn/page-guard-v1.1.0.js)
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

   CLONE REPORT (v1.1.0+; Keith 2026-12-22, report only)
     When the page loads on a domain that isn't ours (someone saved a funnel
     and is hosting the copy), it sends the Team Hub one small report per
     visit: the page address WITHOUT its query string, the title, the funnel
     id the copy still carries, the referring page's domain and this version.
     Nothing about the visitor, and the copy's visitors see nothing different.
     The hub double-checks the domain against every funnel domain in the
     nightly CF scan, lists clones on /funnels/clones and emails the first
     report from a new domain. Sent with sendBeacon to
       https://optimize.entremaxhq.com/t/clone
     Skipped on our domains (OWN list below), local pages (file:, localhost,
     .test) and under automation. It runs even for staff, in an iframe and
     with the off flag: a copy can't turn it off that way.

   NEVER RUNS (the right-click / shortcut blocking)
     - inside an iframe (CF editor preview, Team Hub Compare/Preflight)
     - on app.clickfunnels.com / *.clickfunnels.com editor hosts
     - under automation (navigator.webdriver: our Playwright screenshot,
       Proof and audit tools)
     - when window.EMX_PAGE_GUARD_OFF === true is set before it loads

   USAGE (funnel Head Tracking Code or a page's Footer Code): one script tag
   whose src is
     https://cdn.jsdelivr.net/gh/entremaxmedia/cfaddins@main/cdn/page-guard-v1.0.0.js
   (no tags in this comment on purpose: a quoted closing script tag ends an
   inline paste early). v1.0.0 stays on the CDN for pages already on it.

   REVISION HISTORY
     v1.0.0  2026-12-21  First version (Keith's PC session, for Alec's review).
     v1.1.0  2026-12-22  Clone report to the Team Hub (Alec asked how far we
                         can go; Keith chose report only). Blocking unchanged.
============================================================================ */
(function () {
  'use strict';
  if (window.__emxPageGuard) return; // load once
  var VERSION = '1.1.0';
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

  // ---- Clone report: a page of ours loaded on a domain that isn't ours -------
  // Our domains (and every subdomain of them). The hub also checks the nightly
  // CF scan, so a domain missing here only costs one report the hub drops.
  var OWN = ['mytacticalpromos.com', '1sthour.com', '1sthourprotocols.com',
    'freetrumpcommemorative.com', 'apesurvival.com', 'defensepromos.com',
    '2apromos.com', 'mysurvivalpromos.com', 'patriotaddict.com',
    'thetraumakit.com', 'tacticalbox.com', 'mtp-images.com', 'clickfunnels.com',
    'myclickfunnels.com', 'funnel-preview.com', 'entremaxhq.com', 'entremax.media'];
  var REPORT_URL = 'https://optimize.entremaxhq.com/t/clone';

  function isOurs(host) {
    host = host.toLowerCase().replace(/^www\./, '').replace(/\.$/, '');
    for (var i = 0; i < OWN.length; i++) {
      var d = OWN[i];
      if (host === d || host.slice(-(d.length + 1)) === '.' + d) return true;
    }
    return false;
  }

  function funnelId() {
    try { var f = String(window.fid || ''); if (/^\d{4,12}$/.test(f)) return f; } catch (e) {}
    var m = /^\/(\d{6,12})_/.exec(location.pathname);
    return m ? m[1] : '';
  }

  function reportClone() {
    try {
      if (!/^https?:$/.test(location.protocol)) return;
      var host = location.hostname;
      if (!host || host.indexOf('.') < 0 || isOurs(host)) return;
      if (/^(localhost|127\.|10\.|192\.168\.)|\.(localhost|test|local)$/i.test(host)) return;
      if (navigator.webdriver) return;
      var mark = 'emx_clone_rep';
      try { if (sessionStorage.getItem(mark) === host) return; sessionStorage.setItem(mark, host); } catch (e) {}
      var ref = '';
      try { ref = document.referrer ? new URL(document.referrer).origin + '/' : ''; } catch (e) {}
      var body = JSON.stringify({
        u: location.protocol + '//' + location.host + location.pathname,
        r: ref,
        t: String(document.title || '').slice(0, 200),
        f: funnelId(),
        v: VERSION
      });
      if (navigator.sendBeacon && navigator.sendBeacon(REPORT_URL, body)) return;
      if (window.fetch) fetch(REPORT_URL, { method: 'POST', body: body, keepalive: true, mode: 'no-cors' }).catch(function () {});
    } catch (e) {}
  }
  // After the page has loaded, so the title is set and it never slows the page.
  if (document.readyState === 'complete') setTimeout(reportClone, 0);
  else window.addEventListener('load', function () { setTimeout(reportClone, 0); });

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
