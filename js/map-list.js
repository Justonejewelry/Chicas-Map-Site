/* Accessible list/table view for the live map (WCAG 2.2: keyboard + screen-reader alternative to the pins).
   Mirrors the exact rows the map shows: hunt-bar filters (day, type, miles, search), KEY layer toggles,
   and ended-sale hiding. Updates live on the "chica-filter" / "chica-sales" events. EN/ES. */
(function () {
  var p = location.pathname || "";
  if (!(/\/map\/?$/.test(p) || p.indexOf("/map/") !== -1 || /map\.html$/.test(p))) return;
  var w = window, d = document;
  var KEY = "chicas-map-list-open";
  var COPY = {
    en: {
      toggle: "List", title: "Sales on the map", close: "Close list",
      caption: "Sales matching the current map filters. Choose a sale to show it on the map.",
      sale: "Sale", where: "Where", when: "When", type: "Type",
      showing: "Showing {n} of {t} sales", showing1: "Showing 1 of {t} sales",
      none: "No sales match these filters. Clear a filter to see more.",
      loading: "Loading sales…", filters: "Filters", noFilters: "No filters: every sale on the map",
      today: "Today", tomorrow: "Tomorrow", weekend: "This weekend", within: "within {m} mi",
      search: "search “{q}”", show: "Show {t} on the map", full: "Full sale list page",
      types: { garage: "Garage sale", estate: "Estate sale", moving: "Moving sale", multifamily: "Multi-family sale", community: "Community sale", permit: "City permit", pet: "Pet event", sale: "Sale" },
      mi: "{m} mi away"
    },
    es: {
      toggle: "Lista", title: "Ventas en el mapa", close: "Cerrar lista",
      caption: "Ventas que coinciden con los filtros actuales del mapa. Elige una venta para verla en el mapa.",
      sale: "Venta", where: "Dónde", when: "Cuándo", type: "Tipo",
      showing: "Mostrando {n} de {t} ventas", showing1: "Mostrando 1 de {t} ventas",
      none: "Ninguna venta coincide con estos filtros. Quita un filtro para ver más.",
      loading: "Cargando ventas…", filters: "Filtros", noFilters: "Sin filtros: todas las ventas del mapa",
      today: "Hoy", tomorrow: "Mañana", weekend: "Este fin de semana", within: "a menos de {m} mi",
      search: "búsqueda “{q}”", show: "Ver {t} en el mapa", full: "Página con la lista completa",
      types: { garage: "Venta de garaje", estate: "Venta de bienes", moving: "Venta de mudanza", multifamily: "Venta multifamiliar", community: "Venta comunitaria", permit: "Permiso de la ciudad", pet: "Evento de mascotas", sale: "Venta" },
      mi: "a {m} mi"
    }
  };
  function lang() {
    var l = "";
    try { l = localStorage.getItem("chicas-map-locale") || ""; } catch (e) {}
    if (!l) l = d.documentElement.lang || "en";
    return String(l).toLowerCase().indexOf("es") === 0 ? "es" : "en";
  }
  function t(k, vars) {
    var s = (COPY[lang()] || COPY.en)[k];
    if (s == null) s = COPY.en[k];
    if (vars) for (var v in vars) s = String(s).split("{" + v + "}").join(vars[v]);
    return s;
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return c === "&" ? "&amp;" : c === "<" ? "&lt;" : c === ">" ? "&gt;" : "&quot;"; });
  }
  function base() { return location.pathname.indexOf("") === 0 ? "" : ""; }

  // Pet events are pins on the map but not sales: the counts say how many SALES are on the map,
  // the same number /stats/ "Upcoming pins" and /list/ show (sales-clean.json public). Pets are named separately.
  function isPet(s) { return !!s && String(s.type || "").toLowerCase() === "pet"; }
  function isPermit(s) { return !!s && String(s.type || "").toLowerCase() === "permit"; }
  function splitCounts(rows) {
    var sales = 0, pets = 0, permits = 0;
    (rows || []).forEach(function (s) { if (isPet(s)) pets++; else if (isPermit(s)) permits++; else sales++; });
    return { sales: sales, pets: pets, permits: permits, rows: (rows || []).length };
  }
  function petsSuffix(p) {
    if (!p) return "";
    if (lang() === "es") return " y " + p + (p === 1 ? " evento de mascotas" : " eventos de mascotas");
    return " and " + p + (p === 1 ? " pet event" : " pet events");
  }
  function kindOf(type) { return type === "estate" || type === "permit" || type === "pet" ? type : "garage"; }
  function typeLabel(type) {
    var k = String(type || "sale").toLowerCase().replace(/[\s_-]+/g, "");
    var T = t("types");
    return T[k] || (k === "yard" || k === "garagesale" ? T.garage : T[kindOf(k)] || T.sale);
  }
  var MONTHS = { en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], es: ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"] };
  var DAYS = { en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], es: ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"] };
  function fmtDay(ymd) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(ymd || ""));
    if (!m) return "";
    var dt = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    var L = lang();
    return L === "es" ? DAYS.es[dt.getDay()] + " " + dt.getDate() + " " + MONTHS.es[dt.getMonth()] : DAYS.en[dt.getDay()] + ", " + MONTHS.en[dt.getMonth()] + " " + dt.getDate();
  }
  function fmtWhen(s) {
    var a = fmtDay(s.date_start), b = fmtDay(s.date_end);
    var out = a ? (b && b !== a ? a + " – " + b : a) : String(s.dates || "");
    if (s.hours) out += " · " + s.hours;
    return out;
  }
  function fmtWhere(s) {
    var addr = String(s.address || s.source_address || "").trim();
    var hood = String(s.neighborhood || "").trim();
    var city = String(s.city || s.locality || "").trim();
    var out = addr;
    if (!out) out = [hood, city].filter(Boolean).join(", ");
    else if (hood && addr.toLowerCase().indexOf(hood.toLowerCase()) === -1) out += " (" + hood + ")";
    return out;
  }

  // Same rows as the pins: filtered rows from hunt-bar, minus hidden KEY layers and ended sales.
  function currentRows() {
    var rows = w.__chicaFilteredRows;
    if (!Array.isArray(rows)) {
      if (typeof w.__chicaVisibleSales === "function") rows = w.__chicaVisibleSales(w.__chicaFilter || {});
      else rows = w.__chicaSales || null;
    }
    if (!Array.isArray(rows)) return null;
    var cls = d.documentElement.classList, now = typeof w.__chicaCtNow === "function" ? w.__chicaCtNow() : null;
    return rows.filter(function (s) {
      if (!s) return false;
      if (cls.contains("chica-hide-" + kindOf(s.type))) return false;
      if (typeof w.__chicaIsEnded === "function" ? w.__chicaIsEnded(s, now) : (w.ChicaDates && w.ChicaDates.isEnded(s))) return false;
      return true;
    });
  }
  function totalShown() {
    var all = w.__chicaSales || [];
    var now = typeof w.__chicaCtNow === "function" ? w.__chicaCtNow() : null;
    var cls = d.documentElement.classList;
    return all.filter(function (s) {
      return !cls.contains("chica-hide-" + kindOf(s.type)) && !(typeof w.__chicaIsEnded === "function" ? w.__chicaIsEnded(s, now) : (w.ChicaDates && w.ChicaDates.isEnded(s)));
    }).length;
  }
  function filterText() {
    var f = w.__chicaFilter || {};
    var parts = [];
    if (f.day) {
      var label = "";
      if (w.ChicaDates && w.ChicaDates.range) {
        ["today", "tomorrow", "weekend"].forEach(function (k) {
          try { var r = w.ChicaDates.range(k); if (r[0] === f.day && r[1] === (f.dayTo || f.day)) label = t(k); } catch (e) {}
        });
      }
      parts.push(label || (fmtDay(f.day) + (f.dayTo && f.dayTo !== f.day ? " – " + fmtDay(f.dayTo) : "")));
    }
    if (f.type) parts.push(typeLabel(f.type));
    if (f.miles) parts.push(t("within", { m: f.miles }));
    if (f.q) parts.push(t("search", { q: f.q }));
    return parts.length ? t("filters") + ": " + parts.join(", ") : t("noFilters");
  }
  function milesText(s) {
    if (typeof w.__chicaMiles !== "function") return "";
    var n = w.__chicaMiles(s.lat, s.lon);
    if (n == null) return "";
    return t("mi", { m: n < 10 ? n.toFixed(1) : String(Math.round(n)) });
  }

  var btn, panel, live, lastSig = "", rowsById = {};
  function css() {
    if (d.getElementById("chica-list-css")) return;
    var s = d.createElement("style");
    s.id = "chica-list-css";
    s.textContent =
      "#map-seo>summary{display:none!important}" +
      "#chica-list-toggle{position:fixed;right:10px;bottom:216px;z-index:2147480500;min-height:44px;min-width:44px;padding:0 14px;border-radius:12px;background:#1a1714;color:#f3eee4;border:1px solid #6b645c;font:700 13px/1 Inter,system-ui,sans-serif;cursor:pointer;display:inline-flex;align-items:center;gap:6px;box-shadow:0 8px 18px rgba(0,0,0,.28)}" +
      "#chica-list-toggle[aria-expanded=true]{background:#c513af;color:#fff;border-color:#fffdf8}" +
      "#chica-list-panel{position:fixed;left:10px;top:150px;bottom:76px;width:min(440px,calc(100vw - 20px));z-index:2147482500;display:flex;flex-direction:column;background:#1a1714;color:#f3eee4;border:1px solid #6b645c;border-radius:14px;box-shadow:0 18px 40px rgba(0,0,0,.45);font:14px/1.4 Inter,system-ui,sans-serif}" +
      "#chica-list-panel[hidden]{display:none!important}" +
      "#chica-list-panel .hd{display:flex;align-items:flex-start;gap:8px;padding:12px 12px 8px;border-bottom:1px solid #3a342e}" +
      "#chica-list-panel h2{margin:0;font:800 16px/1.25 Inter,system-ui,sans-serif;flex:1}" +
      "#chica-list-panel h2:focus{outline:none}#chica-list-panel h2:focus-visible{outline:3px solid #ed65dc;outline-offset:2px}" +
      "#chica-list-panel .st{margin:4px 0 0;font:600 12px/1.35 Inter,system-ui,sans-serif;color:#d6cfc4}" +
      "#chica-list-panel .x{flex:0 0 auto;min-width:44px;min-height:44px;border-radius:10px;border:1px solid #6b645c;background:#121212;color:#fff;font:800 18px/1 Inter,system-ui,sans-serif;cursor:pointer}" +
      "#chica-list-panel .bd{overflow:auto;padding:4px 8px 10px;flex:1}" +
      "#chica-list-panel table{width:100%;border-collapse:collapse}" +
      "#chica-list-panel caption{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap}" +
      "#chica-list-panel th{position:sticky;top:0;background:#1a1714;text-align:left;font:800 11px/1.2 Inter,system-ui,sans-serif;letter-spacing:.04em;text-transform:uppercase;color:#d6cfc4;padding:8px 6px;border-bottom:1px solid #3a342e}" +
      "#chica-list-panel td{vertical-align:top;padding:8px 6px;border-bottom:1px solid #2e2a26;font:500 13px/1.35 Inter,system-ui,sans-serif}" +
      "#chica-list-panel td.ty{white-space:nowrap;color:#d6cfc4}" +
      "#chica-list-panel .go{display:block;width:100%;min-height:44px;text-align:left;background:none;border:0;padding:4px 2px;color:#ffb8f2;font:800 14px/1.3 Inter,system-ui,sans-serif;text-decoration:underline;text-underline-offset:3px;cursor:pointer}" +
      "#chica-list-panel .mi{display:block;font:600 12px/1.3 Inter,system-ui,sans-serif;color:#d6cfc4}" +
      "#chica-list-panel .empty{padding:14px 6px;font-weight:600}" +
      "#chica-list-panel .ft{padding:8px 12px 12px;border-top:1px solid #3a342e}#chica-list-panel .ft a{color:#ffb8f2;font-weight:700;display:inline-flex;align-items:center;min-height:44px}" +
      /* The KEY sits on top of everything at the bottom left; tuck it away while the list covers that corner. */
      "html.chica-list-open #chica-force-key{visibility:hidden!important}" +
      "@media (max-width:720px){#chica-list-toggle{bottom:206px}" +
        "#chica-list-panel{left:0;right:0;top:auto;bottom:0;width:auto;height:min(62dvh,560px);border-radius:16px 16px 0 0;border-left:0;border-right:0;border-bottom:0}" +
        "html.chica-list-open #chica-list-fab,html.chica-list-open #chica-list-toggle,html.chica-list-open #chica-listit-btn,html.chica-list-open #chica-share-dock{display:none!important}" +
        "#chica-list-panel thead{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}" +
        "#chica-list-panel table,#chica-list-panel tbody,#chica-list-panel tr,#chica-list-panel td{display:block;width:auto}" +
        "#chica-list-panel tr{border-bottom:1px solid #3a342e;padding:6px 0}#chica-list-panel td{border:0;padding:2px 6px}" +
        "#chica-list-panel td[data-l]::before{content:attr(data-l) \": \";font-weight:800;color:#d6cfc4}}";
    (d.head || d.documentElement).appendChild(s);
  }

  function mount() {
    if (d.getElementById("chica-list-toggle")) return true;
    var mapEl = d.getElementById("chica-live-map");
    if (!mapEl || !mapEl.parentNode) return false;
    css();
    btn = d.createElement("button");
    btn.type = "button";
    btn.id = "chica-list-toggle";
    btn.setAttribute("aria-controls", "chica-list-panel");
    btn.setAttribute("aria-expanded", "false");
    btn.innerHTML = '<span aria-hidden="true">📋</span><span class="lbl"></span>';
    panel = d.createElement("section");
    panel.id = "chica-list-panel";
    panel.hidden = true;
    panel.setAttribute("aria-labelledby", "chica-list-h");
    panel.innerHTML =
      '<div class="hd"><div style="flex:1"><h2 id="chica-list-h" tabindex="-1"></h2><p class="st" id="chica-list-status" role="status" aria-live="polite"></p></div>' +
      '<button type="button" class="x" aria-label=""><span aria-hidden="true">✕</span></button></div>' +
      '<div class="bd" id="chica-list-body"></div>' +
      '<div class="ft"><a id="chica-list-full" href="#"></a></div>';
    live = panel.querySelector("#chica-list-status");
    // DOM order: after the search/filters dock, before the map, so Tab reaches the list before the pins.
    var dock = d.getElementById("chica-hunt-dock");
    var anchor = dock && dock.parentNode === mapEl.parentNode ? dock.nextSibling : mapEl;
    mapEl.parentNode.insertBefore(btn, anchor);
    mapEl.parentNode.insertBefore(panel, anchor);
    btn.addEventListener("click", function () { setOpen(panel.hidden, true); });
    panel.querySelector(".x").addEventListener("click", function () { setOpen(false, true); btn.focus(); });
    panel.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") { ev.stopPropagation(); setOpen(false, true); btn.focus(); }
    });
    panel.addEventListener("click", function (ev) {
      var go = ev.target.closest && ev.target.closest("button.go");
      if (!go) return;
      var s = rowsById[go.getAttribute("data-id")];
      if (s) showOnMap(s);
    });
    paint();
    var want = false;
    try { want = localStorage.getItem(KEY) === "1"; } catch (e) {}
    if (want || /[?&]list=1\b/.test(location.search)) setOpen(true, false);
    return true;
  }

  function setOpen(open, user) {
    if (!panel) return;
    panel.hidden = !open;
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    d.documentElement.classList.toggle("chica-list-open", !!open);
    if (user) { try { localStorage.setItem(KEY, open ? "1" : "0"); } catch (e) {} }
    if (open) { render(true); if (user) { var h = panel.querySelector("#chica-list-h"); if (h) h.focus(); } }
  }

  function showOnMap(s) {
    var map = typeof w.__chicaFindMap === "function" ? w.__chicaFindMap() : w.__chicaLeaflet;
    if (w.matchMedia && w.matchMedia("(max-width:720px)").matches) setOpen(false, false);
    try { if (map && map.flyTo) map.flyTo([s.lat, s.lon], Math.max(map.getZoom ? map.getZoom() : 14, 15), { duration: 0.6 }); } catch (e) {}
    try { if (typeof w.__chicaOpenIntel === "function") w.__chicaOpenIntel(s); } catch (e) {}
    // Keyboard users land in the sale details; closing them returns focus to where they were.
    var opener = d.activeElement;
    setTimeout(function () {
      var card = d.getElementById("chica-intel-card");
      if (!card || card.offsetParent === null && getComputedStyle(card).position !== "fixed") return;
      var x = card.querySelector(".x") || card.querySelector("a,button");
      if (!x) return;
      x.focus();
      if (card.__chicaListKeys) return;
      card.__chicaListKeys = 1;
      card.addEventListener("keydown", function (e) {
        if (e.key !== "Escape") return;
        var cx = card.querySelector(".x"); if (cx) cx.click();
      });
      // pin-details closes the card in a capturing document listener that stops propagation,
      // so listen on the document too (same node, so it still runs).
      d.addEventListener("click", function (e) {
        if (!e.target || !e.target.closest || !e.target.closest("#chica-intel-card .x")) return;
        var back = card.__chicaOpener;
        if (!back) return;
        card.__chicaOpener = null;
        setTimeout(function () {
          if (back && d.contains(back) && back.offsetParent !== null) back.focus();
          else if (btn) btn.focus();
        }, 30);
      }, true);
    }, 120);
    setTimeout(function () { var c = d.getElementById("chica-intel-card"); if (c) c.__chicaOpener = opener; }, 0);
  }

  // Keep keyboard focus off pins that the filters faded out, so Tab only walks matching pins.
  function syncPins(rows) {
    var on = {};
    rows.forEach(function (s) { on[s.id] = 1; });
    (w.__chicaMarkers || []).forEach(function (mk) {
      var el = mk && mk._icon, s = mk && mk.__chicaSale;
      if (!el || !s) return;
      if (on[s.id]) { el.setAttribute("tabindex", "0"); el.removeAttribute("aria-hidden"); }
      else { el.setAttribute("tabindex", "-1"); el.setAttribute("aria-hidden", "true"); }
    });
  }

  function paint() {
    if (!btn) return;
    var rows = currentRows();
    var c = rows ? splitCounts(rows) : null;
    btn.querySelector(".lbl").textContent = t("toggle") + (c ? " (" + c.sales + ")" : "");
    btn.setAttribute("aria-label", c ? t("toggle") + " (" + c.sales + ")" + petsSuffix(c.pets) : t("toggle"));
    var h = panel.querySelector("#chica-list-h"); if (h) h.textContent = t("title");
    var x = panel.querySelector(".x"); if (x) x.setAttribute("aria-label", t("close"));
    var full = panel.querySelector("#chica-list-full");
    if (full) { full.textContent = t("full"); full.href = base() + (lang() === "es" ? "/es" : "") + "/list/"; }
  }

  function render(force) {
    if (!panel) return;
    var rows = currentRows();
    paint();
    if (!rows) { panel.querySelector("#chica-list-body").innerHTML = '<p class="empty">' + esc(t("loading")) + "</p>"; return; }
    syncPins(rows);
    var sig = lang() + "|" + filterText() + "|" + rows.map(function (s) { return s.id; }).join(",");
    if (!force && sig === lastSig) return;
    lastSig = sig;
    var shown = splitCounts(rows), all = splitCounts((function () {
      var a = w.__chicaSales || [], cls = d.documentElement.classList, now = typeof w.__chicaCtNow === "function" ? w.__chicaCtNow() : null;
      return a.filter(function (s) { return s && !cls.contains("chica-hide-" + kindOf(s.type)) && !(typeof w.__chicaIsEnded === "function" ? w.__chicaIsEnded(s, now) : (w.ChicaDates && w.ChicaDates.isEnded(s))); });
    })());
    var petsShown = shown.pets ? petsSuffix(shown.pets) : "";
    var f = w.__chicaFilter || {};
    var filtered = !!(f.q || f.day || f.dayTo || f.type || f.miles);
    var scope = filtered ? filterText().replace(/^[^:]+: /, "") : "";
    var base = w.ChicaDates
      ? w.ChicaDates.scopeLabel(shown.sales, all.sales, scope, lang() === "es")
      : (shown.sales === 1 && !shown.pets ? t("showing1", { t: all.sales }) : t("showing", { n: shown.sales, t: all.sales }));
    live.textContent = base + petsShown + ".";
    if (panel.hidden) return;
    rowsById = {};
    var html;
    if (!rows.length) html = '<p class="empty">' + esc(t("none")) + "</p>";
    else {
      html = "<table><caption>" + esc(t("caption")) + "</caption><thead><tr>" +
        '<th scope="col">' + esc(t("sale")) + '</th><th scope="col">' + esc(t("where")) + '</th><th scope="col">' + esc(t("when")) + '</th><th scope="col">' + esc(t("type")) + "</th></tr></thead><tbody>";
      for (var i = 0; i < rows.length; i++) {
        var s = rows[i], id = String(s.id);
        rowsById[id] = s;
        var mi = milesText(s);
        html += "<tr>" +
          '<td><button type="button" class="go" data-id="' + esc(id) + '" aria-label="' + esc(t("show", { t: s.title })) + '">' + esc(s.title) + "</button>" + (mi ? '<span class="mi">' + esc(mi) + "</span>" : "") + "</td>" +
          '<td data-l="' + esc(t("where")) + '">' + esc(fmtWhere(s)) + "</td>" +
          '<td data-l="' + esc(t("when")) + '">' + esc(fmtWhen(s)) + "</td>" +
          '<td class="ty" data-l="' + esc(t("type")) + '">' + esc(typeLabel(s.type)) + "</td></tr>";
      }
      html += "</tbody></table>";
    }
    panel.querySelector("#chica-list-body").innerHTML = html;
  }

  function onChange() { if (mount()) render(false); }
  w.addEventListener("chica-filter", onChange);
  w.addEventListener("chica-sales", onChange);
  w.addEventListener("chica-locale", function () { lastSig = ""; onChange(); });
  w.addEventListener("storage", function (ev) { if (!ev || ev.key === "chicas-map-locale") { lastSig = ""; onChange(); } });
  // KEY layer toggles flip classes on <html>; ended-sale hiding changes over time.
  try { new MutationObserver(function () { onChange(); }).observe(d.documentElement, { attributes: true, attributeFilter: ["class", "lang"] }); } catch (e) {}
  setInterval(onChange, 2000);
  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", onChange); else onChange();
})();
