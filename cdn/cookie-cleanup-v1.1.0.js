/* FILE: cookie-cleanup-v1.1.0.js
   PATH: Snippets/Cookie-Cleanup/cookie-cleanup-v1.1.0.js
   Keeps cookies from piling up past the server's ~8 KB cookie limit
   (nginx "400 Request Header Or Cookie Too Large" on form submits and upsell declines; README.md).
   Load it in the funnel's Head Tracking Code. Does nothing until the page's cookies pass TRIGGER. Then:
   1. deletes ClickFunnels' per-page markers: cf:<page code>=:visited=true, <16 chars>=true and
      <funnel id>_viewed_<n>, keeping this page's marker and this funnel's view counters;
   2. (v1.1.0) shortens Everflow's click lists (ef_tid_c_o_<offer>, ef_tid_c_a_<advertiser>, ef_tid_i_*: one
      transaction id per click, joined by "|", up to 1,650 chars each) to the first id plus the last 9: exactly
      what Everflow's SDK sends with a conversion, so attribution doesn't change. Same path and 30-day life
      the SDK gives them; the SDK's localStorage copy is shortened too.
   Never touches cf_split, cf:visitor_id, cf:aff*, Stripe or analytics cookies.
   Debug: add ?emxcookies=1 to the URL to log what it did. */
(function () {
  'use strict';
  if (window.__emxCookieCleanup) return;
  var TRIGGER = 3000, EF_KEEP = 9;
  var report = window.__emxCookieCleanup = { version: '1.1.0', before: 0, after: 0, removed: [], trimmed: [] };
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

    // Everflow: first id + last EF_KEEP ids (its SDK's conversion call sends value[0..33] + value[-297..]).
    var shortEf = function (value) {
      var ids = value.split('|');
      if (ids.length <= EF_KEEP + 1) return null;
      for (var j = 0; j < ids.length; j++) if (!/^[A-Za-z0-9_-]{8,64}$/.test(ids[j])) return null;
      return ids[0] + '|' + ids.slice(-EF_KEEP).join('|');
    };

    var pairs = all.split(/;\s*/);
    for (var i = 0; i < pairs.length; i++) {
      var eq = pairs[i].indexOf('=');
      if (eq < 1) continue;
      var name = pairs[i].slice(0, eq), value = pairs[i].slice(eq + 1), m;
      if (/^ef_tid_[ci]_[oa]_\d+$/.test(name)) {
        var raw = value, enc = raw.indexOf('%7C') > -1;
        var v = shortEf(enc ? decodeURIComponent(raw) : raw);
        if (v) {
          document.cookie = name + '=' + (enc ? encodeURIComponent(v) : v) + '; expires=' +
            new Date(Date.now() + 720 * 3600 * 1000).toUTCString() + '; path=/';
          try {
            var ls = JSON.parse(window.localStorage.getItem(name) || 'null');
            if (ls && typeof ls.value === 'string') { ls.value = v; window.localStorage.setItem(name, JSON.stringify(ls)); }
          } catch (e) { /* no storage */ }
          report.trimmed.push(name);
        }
        continue;
      }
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
      console.log('[cookie-cleanup] ' + report.before + ' -> ' + report.after + ' chars, removed ' +
        report.removed.length + ', trimmed ' + report.trimmed.length);
    }
  } catch (e) { /* never break the page */ }
})();
