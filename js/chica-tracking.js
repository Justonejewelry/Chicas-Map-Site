/* Chica's Map conversion tracking + persistent UTM attribution (GoatCounter).
 *
 * UTM: on first page load of a session, utm_source / utm_medium /
 * utm_campaign / utm_content are captured into sessionStorage ("chica_utm")
 * so internal navigation never loses campaign attribution. First-touch wins:
 * later URLs in the same session never overwrite stored values (a new tab /
 * new session starts fresh). Values are sanitized and length-capped.
 *
 * Events (window.goatcounter.count, event:true):
 *   action/directions-click        [data-track] Get Directions buttons
 *   action/sale-submitted          Worker /submit success only
 *   action/email-signup            Worker /signup success only
 *   action/spotlight-boost-engage  [data-track] boost / hide-seek CTAs
 * Event title format: "<name> sale=<id> detail=<d> source=<utm_source>
 * campaign=<utm_campaign>" (parts omitted when absent). No PII ever:
 * no emails, names, or street addresses go into a title.
 *
 * Usage:
 *   <a data-track="action/directions-click" data-sale-id="esn-123" href="...">Get Directions</a>
 *   <a data-track="action/spotlight-boost-engage" data-track-detail="boost" href="https://square.link/...">Boost My Sale · $5</a>
 *   ChicaTracking.track("action/email-signup");
 *   ChicaTracking.getUtm(); // {utm_source, utm_medium, utm_campaign, utm_content}
 */
(function (w) {
  "use strict";
  if (w.ChicaTracking) return;
  var KEY = "chica_utm";
  var FIELDS = ["utm_source", "utm_medium", "utm_campaign", "utm_content"];
  var memory = null; // fallback when sessionStorage is unavailable

  function clean(v) {
    return String(v == null ? "" : v).replace(/[^\w .+/@:-]/g, "").trim().slice(0, 100);
  }
  function readStored() {
    if (memory) return memory;
    try {
      var raw = w.sessionStorage.getItem(KEY);
      if (raw) { memory = JSON.parse(raw) || {}; return memory; }
    } catch (e) {}
    return null;
  }
  function captureUtm() {
    var stored = readStored();
    if (stored && FIELDS.some(function (f) { return stored[f]; })) return stored; // first-touch
    var found = {}, any = false;
    try {
      var q = new URLSearchParams(w.location.search || "");
      FIELDS.forEach(function (f) {
        var v = clean(q.get(f));
        if (v) { found[f] = v; any = true; }
      });
    } catch (e) {}
    if (!any) return stored || {};
    memory = found;
    try { w.sessionStorage.setItem(KEY, JSON.stringify(found)); } catch (e) {}
    return found;
  }
  function getUtm() {
    var u = captureUtm(), out = {};
    FIELDS.forEach(function (f) { if (u[f]) out[f] = u[f]; });
    return out;
  }

  var queue = [], timer = null, tries = 0;
  function flush() {
    if (!(w.goatcounter && typeof w.goatcounter.count === "function")) {
      if (++tries > 20) { queue = []; timer = null; return; } // bounded ~5s
      timer = setTimeout(flush, 250);
      return;
    }
    timer = null;
    var pending = queue; queue = [];
    pending.forEach(function (ev) {
      try { w.goatcounter.count(ev); } catch (e) {}
    });
  }
  function titleFor(path, opts) {
    opts = opts || {};
    var utm = getUtm();
    var parts = [String(path).replace(/^action\//, "")];
    if (opts.saleId) parts.push("sale=" + clean(opts.saleId).slice(0, 80));
    if (opts.detail) parts.push("detail=" + clean(opts.detail).slice(0, 40));
    if (utm.utm_source) parts.push("source=" + utm.utm_source);
    if (utm.utm_campaign) parts.push("campaign=" + utm.utm_campaign);
    return parts.join(" ").slice(0, 200);
  }
  function track(path, opts) {
    try {
      if (!path) return;
      queue.push({ path: String(path), title: titleFor(path, opts), event: true });
      if (!timer) flush();
    } catch (e) {}
  }

  // Delegated [data-track] clicks — works for build-time and live-rendered cards.
  document.addEventListener("click", function (e) {
    try {
      var el = e.target && e.target.closest ? e.target.closest("[data-track]") : null;
      if (!el) return;
      track(el.getAttribute("data-track"), {
        saleId: el.getAttribute("data-sale-id") || "",
        detail: el.getAttribute("data-track-detail") || ""
      });
    } catch (err) {}
  }, true);

  // Success-only form events: observe Worker responses, never the click/attempt.
  // Covers the React /submit form, weekend-hub signup, and form-intake alike,
  // with a short dedupe window so one success can never count twice.
  var lastFired = {};
  function fireOnce(path) {
    var now = Date.now();
    if (lastFired[path] && now - lastFired[path] < 5000) return;
    lastFired[path] = now;
    track(path);
  }
  document.addEventListener("chicas-submit-ok", function () { fireOnce("action/sale-submitted"); });
  if (typeof w.fetch === "function" && !w.fetch.__chicaTracking) {
    var origFetch = w.fetch;
    var wrapped = function (input, init) {
      var url = "";
      try { url = typeof input === "string" ? input : (input && input.url) || ""; } catch (e) {}
      var p = origFetch.apply(this, arguments);
      try {
        var m = /chicas-submit[^/]*\.workers\.dev\/(submit|signup)\b/.exec(url);
        if (m && p && typeof p.then === "function") {
          p.then(function (res) {
            try {
              if (!res || !res.ok) return;
              res.clone().json().then(function (body) {
                if (body && (body.ok || body.success === true || body.success === "true")) {
                  fireOnce(m[1] === "signup" ? "action/email-signup" : "action/sale-submitted");
                }
              }).catch(function () {});
            } catch (e) {}
          }).catch(function () {});
        }
      } catch (e) {}
      return p;
    };
    wrapped.__chicaTracking = true;
    w.fetch = wrapped;
  }

  captureUtm();
  w.ChicaTracking = { getUtm: getUtm, track: track };
})(window);
