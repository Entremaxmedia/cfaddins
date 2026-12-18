/* FILE: cookie-cleanup-v1.0.0.js
   PATH: Snippets/Cookie-Cleanup/cookie-cleanup-v1.0.0.js
   Keeps ClickFunnels' per-page cookies from piling up past the server's ~8 KB cookie limit
   (nginx "400 Request Header Or Cookie Too Large" on form submits and upsell declines; README.md).
   Load it in the funnel's Head Tracking Code. Does nothing until the page's cookies pass TRIGGER.
   Then it deletes only CF's per-page markers: cf:<page code>=:visited=true, <16 chars>=true and
   <funnel id>_viewed_<n>, keeping this page's marker and this funnel's view counters.
   Never touches cf_split, cf:visitor_id, cf:aff*, Stripe, Everflow or analytics cookies.
   Debug: add ?emxcookies=1 to the URL to log what it did. */
(function () {
  'use strict';
  if (window.__emxCookieCleanup) return;
  var TRIGGER = 3000;
  var report = window.__emxCookieCleanup = { version: '1.0.0', before: 0, after: 0, removed: [] };
  try {
    var all = document.cookie || '';
    report.before = report.after = all.length;
    if (all.length < TRIGGER) return;

    var meta = document.querySelector('meta[property="cf:page_code"]');
    var keepPage = meta ? 'cf:' + (meta.getAttribute('content') || '').replace(/=+$/, '') : '';
    var path = location.pathname.match(/^\/(\d{6,10})_/);
    var keepFunnel = path ? path[1] : '';

    var isPageCode = function (code) {
      try {
        while (code.length % 4) code += '=';
        return /^\d{6,10}$/.test(window.atob(code));
      } catch (e) { return false; }
    };

    var pairs = all.split(/;\s*/);
    for (var i = 0; i < pairs.length; i++) {
      var eq = pairs[i].indexOf('=');
      if (eq < 1) continue;
      var name = pairs[i].slice(0, eq), value = pairs[i].slice(eq + 1), m;
      var drop =
        (/^cf:[A-Za-z0-9+\/]{8,}$/.test(name) && name !== keepPage &&
          /visited/.test(value) && isPageCode(name.slice(3))) ||
        (/^[a-z0-9]{16}$/.test(name) && value === 'true') ||
        ((m = name.match(/^(\d{6,10})_viewed_\d+$/)) !== null && m[1] !== keepFunnel);
      if (drop) {
        document.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
        report.removed.push(name);
      }
    }
    report.after = (document.cookie || '').length;
    if (/[?&]emxcookies=1/.test(location.search) && window.console) {
      console.log('[cookie-cleanup] ' + report.before + ' -> ' + report.after + ' chars, removed ' + report.removed.length);
    }
  } catch (e) { /* never break the page */ }
})();
