/* FILE: cookie-cleanup-v1.2.0.js
   PATH: Snippets/Cookie-Cleanup/cookie-cleanup-v1.2.0.js
   Keeps cookies from piling up past the server's ~8 KB cookie limit
   (nginx "400 Request Header Or Cookie Too Large" on form submits and upsell declines; README.md).
   Load it in the funnel's Head Tracking Code. Does nothing until the page's cookies pass TRIGGER. Then:
   1. deletes ClickFunnels' per-page markers: cf:<page code>=:visited=true, <16 chars>=true and
      <funnel id>_viewed_<n>, keeping this page's marker and this funnel's view counters;
   2. shortens Everflow's click lists (ef_tid_c_o_<offer>, ef_tid_c_a_<advertiser>, ef_tid_i_*: one transaction id
      per click, joined by "|") to the first id plus the last 9: the ids Everflow's SDK sends with a conversion, so
      attribution doesn't change. Same path and 30-day life the SDK gives them; its localStorage copy too.
   3. (v1.2.0) reports to the Team Hub (/t/cookie, report at /funnels/cookies): 1 in 100 page loads sends its cookie
      size; a clean-up sends before/after sizes and counts (once per visitor per site per day); an order-form request
      that comes back with the 400 is reported once per page. Counts and sizes only: no cookie names or values, no
      query string. Add data-report="off" to the script tag to stop reporting.
   Never touches cf_split, cf:visitor_id, cf:aff*, Stripe or analytics cookies.
   Debug: add ?emxcookies=1 to the URL to log what it did. */
(function () {
  'use strict';
  if (window.__emxCookieCleanup) return;
  var TRIGGER = 3000, EF_KEEP = 9, SAMPLE = 0.01, EP = 'https://optimize.entremaxhq.com/t/cookie';
  var report = window.__emxCookieCleanup = { version: '1.2.0', before: 0, after: 0, removed: [], trimmed: [], sent: [] };
  var tag = document.currentScript;
  var reporting = !(tag && tag.getAttribute('data-report') === 'off');
  var path = location.pathname.match(/^\/(\d{6,10})_/);
  var keepFunnel = path ? path[1] : '';

  var send = function (ev) {
    if (!reporting) return;
    try {
      ev.u = location.protocol + '//' + location.host + location.pathname;
      ev.f = keepFunnel; ev.v = report.version;
      var body = JSON.stringify(ev);
      report.sent.push(ev.k);
      var n = navigator;
      if (n.sendBeacon && n.sendBeacon(EP, body)) return;
      if (window.fetch) window.fetch(EP, { method: 'POST', body: body, keepalive: true, mode: 'no-cors' });
    } catch (e) { /* never break the page */ }
  };

  // An order-form request that comes back "400 ... Cookie Too Large": report once per page.
  var caught = false;
  var is400 = function (status, url, text) {
    if (caught || status !== 400 || !/Cookie Too Large/i.test(text || '')) return;
    try { if (new URL(url, location.href).host !== location.host) return; } catch (e) { return; }
    caught = true;
    send({ k: 'err400', b: (document.cookie || '').length });
  };
  try {
    var X = window.XMLHttpRequest && window.XMLHttpRequest.prototype;
    if (X && !X.__emxCk) {
      X.__emxCk = 1;
      var open = X.open, xsend = X.send;
      X.open = function (m, url) { this.__emxU = url; return open.apply(this, arguments); };
      X.send = function () {
        var x = this;
        try {
          x.addEventListener('load', function () {
            try { if (!x.responseType || x.responseType === 'text') is400(x.status, x.__emxU, x.responseText); } catch (e) {}
          });
        } catch (e) {}
        return xsend.apply(this, arguments);
      };
    }
    var f = window.fetch;
    if (f && !f.__emxCk) {
      var wrapped = function (input) {
        var p = f.apply(window, arguments);
        try {
          var url = typeof input === 'string' ? input : (input && input.url) || '';
          p.then(function (r) {
            if (r && r.status === 400 && !caught) r.clone().text().then(function (t) { is400(400, url, t); }, function () {});
          }, function () {});
        } catch (e) {}
        return p;
      };
      wrapped.__emxCk = 1;
      window.fetch = wrapped;
    }
  } catch (e) { /* never break the page */ }

  try {
    var all = document.cookie || '';
    report.before = report.after = all.length;
    if (Math.random() < SAMPLE) send({ k: 'sample', b: all.length });
    if (all.length < TRIGGER) return;

    var meta = document.querySelector('meta[property="cf:page_code"]');
    var keepPage = meta ? 'cf:' + (meta.getAttribute('content') || '').replace(/=+$/, '') : '';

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
        var enc = value.indexOf('%7C') > -1;
        var v = shortEf(enc ? decodeURIComponent(value) : value);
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

    // A clean-up: once per visitor per site per day.
    if (report.removed.length || report.trimmed.length) {
      var day = new Date().toISOString().slice(0, 10), seen = null;
      try { seen = window.localStorage.getItem('emx_ck_day'); window.localStorage.setItem('emx_ck_day', day); } catch (e) {}
      if (seen !== day) send({ k: 'clean', b: report.before, a: report.after, r: report.removed.length, tr: report.trimmed.length });
    }
    if (/[?&]emxcookies=1/.test(location.search) && window.console) {
      console.log('[cookie-cleanup] ' + report.before + ' -> ' + report.after + ' chars, removed ' +
        report.removed.length + ', trimmed ' + report.trimmed.length + ', sent ' + report.sent.join(','));
    }
  } catch (e) { /* never break the page */ }
})();
