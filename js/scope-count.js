/* Client-side expiration + count reconciliation for build-time pages (weekend/area/estate/list
   hubs and per-sale pages). Build counts go stale between deploys, so at view time this:
   - hides sale cards whose end date/time (CT, via ChicaDates) has passed,
   - rewrites [data-scope-label] with the canonical scope label using live-feed totals when
     reachable (falling back to the build-time total in data-scope-total),
   - on a per-sale page that has ended since the build, injects the ended banner + noindex.
   Canonical active definition: docs/sales-quality.md (public, deduped, not ended CT). */
(function () {
  var d = document;
  var es = String(d.documentElement.lang || "").toLowerCase().indexOf("es") === 0;
  function base() { return location.pathname.indexOf("") === 0 ? "" : ""; }
  function ended(el) {
    if (!window.ChicaDates) return false;
    return window.ChicaDates.isEnded({ date_end: el.getAttribute("data-sale-end") || "", hours: el.getAttribute("data-sale-hours") || "" });
  }
  function hideEndedCards() {
    var hidden = 0;
    [].forEach.call(d.querySelectorAll("a.sale[data-sale-end]"), function (a) {
      if (ended(a)) { a.hidden = true; a.setAttribute("aria-hidden", "true"); a.tabIndex = -1; hidden++; }
    });
    return hidden;
  }
  function visibleUnique() {
    var seen = {}, n = 0;
    [].forEach.call(d.querySelectorAll("a.sale[data-sale-end]:not([hidden])"), function (a) {
      var href = (a.getAttribute("href") || "").split("?")[0];
      if (href && !seen[href]) { seen[href] = 1; n++; }
    });
    return n;
  }
  function paintLabels(total) {
    [].forEach.call(d.querySelectorAll("[data-scope-label]"), function (el) {
      var scope = el.getAttribute("data-scope-label") || "";
      var shown = visibleUnique();
      var t = total != null ? total : Number(el.getAttribute("data-scope-total") || shown);
      el.textContent = window.ChicaDates ? window.ChicaDates.scopeLabel(shown, t, scope, es)
        : (scope ? "Showing " + shown + " active sales in " + scope + " (" + t + " total across San Antonio)"
                 : shown + " active sales across San Antonio");
    });
  }
  function endedBanner() {
    var main = d.querySelector("main[data-sale-end]");
    if (!main || d.querySelector(".ended-banner") || !ended(main)) return;
    var meta = d.querySelector('meta[name="robots"]');
    if (meta) meta.setAttribute("content", "noindex,follow");
    var div = d.createElement("div");
    div.className = "ended-banner";
    div.setAttribute("role", "alert");
    div.style.cssText = "background:#fff3cd;color:#3d2e00;border:2px solid #c513af;border-radius:12px;padding:16px;margin:16px 0;font:700 16px/1.4 Inter,system-ui,sans-serif";
    var p = d.createElement("p");
    p.style.margin = "0 0 12px";
    p.textContent = es ? "Esta venta ya terminó — Mira las ventas activas en San Antonio"
                       : "This sale has ended — Browse Active San Antonio Sales";
    var a = d.createElement("a");
    a.href = base() + (es ? "/es" : "") + "/this-weekend/";
    a.textContent = es ? "Ver ventas de este fin de semana" : "Browse Active San Antonio Sales";
    a.style.cssText = "display:inline-flex;align-items:center;min-height:44px;padding:0 18px;border-radius:999px;background:#c513af;color:#fff;font-weight:800;text-decoration:none";
    div.appendChild(p); div.appendChild(a);
    var h1 = main.querySelector("h1");
    if (h1 && h1.nextSibling) main.insertBefore(div, h1.nextSibling); else main.insertBefore(div, main.firstChild);
  }
  function run() {
    hideEndedCards();
    endedBanner();
    paintLabels(null);
    if (!d.querySelector("[data-scope-label]")) return;
    fetch(base() + "/data/sales-clean.json?v=" + Date.now(), { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (feed) {
        if (window.ChicaDates) paintLabels(window.ChicaDates.activeSales(feed).length);
      }).catch(function () { /* build-time total already painted */ });
  }
  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", run); else run();
})();
