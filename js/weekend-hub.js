/* Weekend Hub (/this-weekend/): area pills + resilient sale cards + signup.
   Pure logic (area classification, cluster badges, filtering) is exported for
   tests and reused by scripts/landing_pages.mjs at build time, so build-time
   cards and client-side refresh can never disagree. Canonical active set and
   weekend window come from ChicaDates (webapp/js/chica-dates.js): public,
   deduped, not ended in America/Chicago; weekend = Fri–Sun.
   Area slugs (stable, for Reels/corridor links): all, stone-oak,
   alamo-heights-central, helotes-nw, southtown-downtown, schertz-cibolo.
   See docs/weekend-hub.md for the ZIP/city mapping. Hub v1. */
(function (root) {
  "use strict";
  var AREAS = [
    { slug: "all", label: "All SA", labelEs: "Todo SA" },
    { slug: "stone-oak", label: "Northside / Stone Oak", labelEs: "Norte / Stone Oak",
      zips: ["78258","78259","78260","78261","78230","78231","78232","78248","78217","78247"],
      cities: [], words: ["stone oak","canyon springs","shavano","castle hills","north central"],
      box: [29.52, -98.62, 29.72, -98.38] },
    { slug: "alamo-heights-central", label: "Alamo Heights / Central", labelEs: "Alamo Heights / Centro",
      zips: ["78209","78212","78201","78213","78216"],
      cities: ["Alamo Heights","Olmos Park","Terrell Hills"],
      words: ["alamo heights","olmos","terrell hills","monte vista","tobin hill","midtown"],
      box: [29.42, -98.55, 29.52, -98.42] },
    { slug: "helotes-nw", label: "Helotes / NW", labelEs: "Helotes / Noroeste",
      zips: ["78023","78229","78240","78249","78238","78245","78251","78250","78252","78253","78254","78006","78015","78255","78256","78257"],
      cities: ["Helotes","Boerne","Fair Oaks Ranch","Leon Valley"],
      words: ["helotes","alamo ranch","westover","medical center","leon valley","boerne"],
      box: [29.42, -98.85, 29.80, -98.56] },
    { slug: "southtown-downtown", label: "Southtown / Downtown", labelEs: "Southtown / Centro",
      zips: ["78202","78203","78204","78205","78208","78210","78215","78207","78237","78227","78228","78211","78214","78221","78223","78224","78225","78226","78264","78112","78073","78236","78242"],
      cities: [],
      words: ["southtown","downtown","king william","lavaca","west side","south side","lackland"],
      box: [29.28, -98.68, 29.44, -98.42] },
    { slug: "schertz-cibolo", label: "NE / Schertz / Cibolo", labelEs: "Noreste / Schertz / Cibolo",
      zips: ["78233","78239","78109","78148","78150","78234","78133","78154","78108","78124","78130","78132","78266","78666","78623","78070","78218","78219","78220","78222","78244","78263"],
      cities: ["Schertz","Cibolo","Live Oak","Converse","Universal City","New Braunfels","Garden Ridge","Selma"],
      words: ["schertz","cibolo","live oak","converse","universal city","new braunfels","garden ridge","northeast","east side"],
      box: [29.40, -98.42, 29.75, -98.05] }
  ];
  var SLUGS = AREAS.map(function (a) { return a.slug; });
  function areaBySlug(slug) { for (var i = 0; i < AREAS.length; i++) if (AREAS[i].slug === slug) return AREAS[i]; return AREAS[0]; }
  function zipOf(s) {
    var z = String((s && (s._zip || s.zip)) || "").match(/\b7\d{4}\b/) || String((s && s.address) || "").match(/\b7\d{4}\b/);
    return z ? z[0] : "";
  }
  function cityOf(s) {
    if (s && s.city) return String(s.city);
    var parts = String((s && s.address) || "").split(",").map(function (x) { return x.trim(); }).filter(Boolean);
    for (var i = 1; i < parts.length; i++) if (!/^(TX|Texas)\b/i.test(parts[i]) && !/^\d{5}/.test(parts[i])) return parts[i].replace(/\s+TX.*$/i, "");
    return "";
  }
  /* Classify into one pill slug, or "" (All SA only). ZIP first (same ZIP sets
     as the /garage-sales/<area>/ pages), then city, then neighborhood words,
     then a coarse lat/lng box. Never invents a neighborhood. */
  function classify(s) {
    if (!s) return "";
    var zip = zipOf(s), i, a;
    if (zip) for (i = 1; i < AREAS.length; i++) if (AREAS[i].zips.indexOf(zip) !== -1) return AREAS[i].slug;
    var city = cityOf(s).toLowerCase();
    if (city) for (i = 1; i < AREAS.length; i++) {
      a = AREAS[i];
      for (var j = 0; j < a.cities.length; j++) if (a.cities[j].toLowerCase() === city) return a.slug;
    }
    var blob = [s.neighborhood, s.area, s.address].filter(Boolean).join(" ").toLowerCase();
    if (blob) for (i = 1; i < AREAS.length; i++) {
      a = AREAS[i];
      for (var k = 0; k < a.words.length; k++) if (blob.indexOf(a.words[k]) !== -1) return a.slug;
    }
    var lat = Number(s.lat != null ? s.lat : s.latitude), lon = Number(s.lon != null ? s.lon : (s.lng != null ? s.lng : s.longitude));
    if (isFinite(lat) && isFinite(lon)) for (i = 1; i < AREAS.length; i++) {
      var b = AREAS[i].box;
      if (lat >= b[0] && lon >= b[1] && lat <= b[2] && lon <= b[3]) return AREAS[i].slug;
    }
    return "";
  }
  function startOf(s) { return String((s && (s.date_start || s.date_from)) || "").slice(0, 10); }
  function endOf(s) { return String((s && (s.date_end || s.end_date || s.date_to || startOf(s))) || "").slice(0, 10); }
  function openOn(s, day) { var a = startOf(s), b = endOf(s); return /^\d{4}-\d{2}-\d{2}$/.test(a) && a <= day && day <= (b || a); }
  function clusterKey(s) {
    var zip = zipOf(s);
    if (zip) return "zip:" + zip;
    var hood = String((s && (s.neighborhood || s.area)) || "").trim().toLowerCase();
    if (hood) return "hood:" + hood;
    var city = cityOf(s).toLowerCase();
    return city ? "city:" + city : "";
  }
  /* Map saleKey -> cluster size when >=3 weekend sales share neighborhood/ZIP
     on the same day (largest such day for that sale). */
  function clusters(sales, days, keyFn) {
    var out = {};
    (days || []).forEach(function (day) {
      var groups = {};
      (sales || []).forEach(function (s) {
        if (!openOn(s, day)) return;
        var k = clusterKey(s); if (!k) return;
        (groups[k] = groups[k] || []).push(s);
      });
      Object.keys(groups).forEach(function (k) {
        if (groups[k].length < 3) return;
        groups[k].forEach(function (s) {
          var id = keyFn(s);
          if (!out[id] || groups[k].length > out[id]) out[id] = groups[k].length;
        });
      });
    });
    return out;
  }
  function filterArea(sales, slug) {
    if (!slug || slug === "all") return (sales || []).slice();
    return (sales || []).filter(function (s) { return classify(s) === slug; });
  }
  function highlight(s) {
    var d = String((s && (s.details || s.description)) || "")
      .replace(/https?:\/\/\S+/gi, " ")
      .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, " ")
      .replace(/(\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}/g, " ")
      .replace(/\s+/g, " ").trim();
    var t = String((s && s.title) || "").trim().toLowerCase();
    if (!d || d.toLowerCase() === t) return "";
    if (d.length > 110) d = d.slice(0, 107).replace(/\s+\S*$/, "") + "…";
    return d;
  }
  function photoOf(s) {
    var p = s && (s.photo_url || s.image_url || s.thumbnail || s.photo || s.image);
    if (typeof p === "string" && /^https:\/\//.test(p)) return p;
    var arr = s && (Array.isArray(s.photos) ? s.photos : (Array.isArray(s.photo_urls) ? s.photo_urls : (Array.isArray(s.images) ? s.images : null)));
    if (arr) for (var i = 0; i < arr.length; i++) if (typeof arr[i] === "string" && /^https:\/\//.test(arr[i])) return arr[i];
    return "";
  }
  function saleId(s) {
    var lat = Number(s && (s.lat != null ? s.lat : s.latitude)), lon = Number(s && (s.lon != null ? s.lon : (s.lng != null ? s.lng : s.longitude)));
    return (s && (s.external_id || s.id || s.sale_id)) || (isFinite(lat) && isFinite(lon) ? lat.toFixed(5) + "," + lon.toFixed(5) + "|" + ((s && (s.title || s.address)) || "") : String((s && (s.title || s.address)) || ""));
  }
  function slugify(id) {
    return String(id).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80) || "sale";
  }
  function saleSlug(s) { return (s && s._slug) || slugify(saleId(s)); }
  function destOf(s) {
    var lat = Number(s && (s.lat != null ? s.lat : s.latitude)), lon = Number(s && (s.lon != null ? s.lon : (s.lng != null ? s.lng : s.longitude)));
    if (s && s.address) return String(s.address);
    return isFinite(lat) && isFinite(lon) ? lat + "," + lon : "San Antonio, TX";
  }
  function directionsUrl(s, apple) {
    var dest = encodeURIComponent(destOf(s));
    return apple ? "https://maps.apple.com/?daddr=" + dest
                 : "https://www.google.com/maps/dir/?api=1&destination=" + dest;
  }
  var api = { AREAS: AREAS, SLUGS: SLUGS, areaBySlug: areaBySlug, zipOf: zipOf, cityOf: cityOf,
    classify: classify, openOn: openOn, clusterKey: clusterKey, clusters: clusters,
    filterArea: filterArea, highlight: highlight, photoOf: photoOf, saleId: saleId,
    slugify: slugify, saleSlug: saleSlug, directionsUrl: directionsUrl };
  if (typeof module === "object" && module.exports) module.exports = api;
  root.ChicaWeekendHub = api;

  /* ---------------- browser wiring (hub page only) ---------------- */
  if (typeof document === "undefined") return;
  var d = document;
  function init() {
    var feedEl = d.getElementById("hub-feed");
    if (!feedEl || feedEl.getAttribute("data-hub-wired") === "1") return;
    feedEl.setAttribute("data-hub-wired", "1");
    var es = String(d.documentElement.lang || "").toLowerCase().indexOf("es") === 0;
    var base = location.pathname.indexOf("") === 0 ? "" : "";
    var pre = es ? "/es" : "";
    var apple = /iPhone|iPad|iPod|Macintosh/i.test(navigator.userAgent || "") && "ontouchend" in d || /iPhone|iPad|iPod/i.test(navigator.userAgent || "");
    var state = { area: "all", view: "list", sales: null, total: null, days: [] };
    var signupEl = d.getElementById("hub-signup");
    var scopeEl = d.getElementById("hub-scope");
    var trustEl = d.getElementById("hub-trust-count");
    var mapWrap = d.getElementById("hub-map-wrap");
    var emptyEl = d.getElementById("hub-empty");

    function esc(x) { return String(x == null ? "" : x).replace(/[&<>\"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
    function fmtDay(iso) {
      var p = iso.split("-").map(Number);
      return new Intl.DateTimeFormat(es ? "es-US" : "en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(p[0], p[1] - 1, p[2])));
    }
    function whenOf(s) {
      var a = startOf(s), b = endOf(s), t = "";
      if (/^\d{4}-\d{2}-\d{2}$/.test(a)) t = a === b || !/^\d{4}-\d{2}-\d{2}$/.test(b) ? fmtDay(a) : fmtDay(a) + " – " + fmtDay(b);
      else t = String(s.dates || "");
      return [t, s.hours].filter(Boolean).join(" · ");
    }
    function cardHtml(s, clusterN, idx) {
      var zip = zipOf(s), area = areaBySlug(classify(s) || "all");
      var hood = s.neighborhood || s.area || (area.slug !== "all" ? (es ? area.labelEs : area.label) : cityOf(s));
      var where = [hood, zip].filter(Boolean).join(" · ");
      var photo = photoOf(s);
      var hl = highlight(s);
      return '<article class="hub-card" data-area="' + esc(classify(s)) + '" data-zip="' + esc(zip) + '">' +
        '<span class="hub-thumb-wrap"><img class="hub-thumb" src="' + esc(photo || (base + "/images/chica-logo-72.png")) + '" alt="' + esc(photo ? (s.title || "Garage sale") : (es ? "Chica, la mascota de Chica's Map" : "Chica, the Chica's Map mascot")) + '" ' + (idx === 0 ? 'loading="eager" fetchpriority="high"' : 'loading="lazy"') + ' decoding="async" width="72" height="72"/>' +
        (photo ? '<img class="chica-badge" src="' + base + '/images/chica-logo-72.png" alt="' + esc(es ? "Chica, la mascota de Chica\'s Map" : "Chica, the Chica\'s Map mascot") + '" loading="lazy" decoding="async" width="72" height="72"/>' : "") + "</span>" +
        '<div class="hub-card-body">' +
        (clusterN ? '<span class="hub-cluster">' + (es ? "Grupo en la cuadra: " + clusterN + " ventas cerca" : "Block Cluster: " + clusterN + " Sales Nearby") + "</span>" : "") +
        "<h3>" + esc(s.title || (es ? "Venta de garaje" : "Garage sale")) + "</h3>" +
        '<p class="hub-when">' + esc(whenOf(s)) + "</p>" +
        (where ? '<p class="hub-where">' + esc(where) + (s.address ? " · " + esc(s.address) : "") + "</p>" : (s.address ? '<p class="hub-where">' + esc(s.address) + "</p>" : "")) +
        (hl ? '<p class="hub-hl">' + esc(hl) + "</p>" : "") +
        '<p class="hub-actions"><a class="hub-details" href="' + base + pre + "/sales/" + saleSlug(s) + '/">' + (es ? "Ver detalles" : "View Details") + "</a>" +
        '<a class="hub-directions" data-track="action/directions-click" data-sale-id="' + esc(saleSlug(s)) + '" target="_blank" rel="noopener" href="' + esc(directionsUrl(s, apple)) + '">' + (es ? "Cómo llegar" : "Get Directions") + "</a></p>" +
        "</div></article>";
    }
    function render() {
      var list = state.sales ? filterArea(state.sales, state.area) : null;
      // Pills + toggle pressed state
      [].forEach.call(d.querySelectorAll("[data-hub-area]"), function (b) {
        var on = b.getAttribute("data-hub-area") === state.area;
        b.setAttribute("aria-pressed", on ? "true" : "false");
        b.classList.toggle("on", on);
      });
      [].forEach.call(d.querySelectorAll("[data-hub-view]"), function (b) {
        var on = b.getAttribute("data-hub-view") === state.view;
        b.setAttribute("aria-pressed", on ? "true" : "false");
        b.classList.toggle("on", on);
      });
      if (mapWrap) {
        mapWrap.hidden = state.view !== "map";
        if (state.view === "map") {
          var frame = mapWrap.querySelector("iframe");
          if (frame && !frame.getAttribute("src")) frame.setAttribute("src", frame.getAttribute("data-src"));
        }
      }
      feedEl.hidden = state.view === "map";
      if (!list) return; // build-time cards stay until live feed lands
      var cl = clusters(state.sales, state.days, saleId);
      var cards = list.map(function (s, i) { return cardHtml(s, cl[saleId(s)] || 0, i); });
      var mid = Math.min(4, Math.ceil(cards.length / 2));
      feedEl.innerHTML = cards.slice(0, mid).join("");
      if (signupEl) feedEl.appendChild(signupEl);
      feedEl.insertAdjacentHTML("beforeend", cards.slice(mid).join(""));
      if (emptyEl) emptyEl.hidden = list.length > 0;
      var area = areaBySlug(state.area);
      var scopeName = state.area === "all" ? (es ? "este fin de semana" : "this weekend") : (es ? area.labelEs : area.label);
      if (scopeEl && root.ChicaDates) scopeEl.textContent = root.ChicaDates.scopeLabel(list.length, state.total != null ? state.total : state.sales.length, scopeName, es);
      if (trustEl) trustEl.textContent = String(state.sales.length);
    }
    function syncUrl(push) {
      var q = new URLSearchParams(location.search);
      if (state.area === "all") q.delete("area"); else q.set("area", state.area);
      if (state.view === "list") q.delete("view"); else q.set("view", state.view);
      var url = location.pathname + (q.toString() ? "?" + q.toString() : "") + location.hash;
      try { history[push ? "pushState" : "replaceState"]({ area: state.area, view: state.view }, "", url); } catch (e) {}
    }
    function fromUrl() {
      var q = new URLSearchParams(location.search);
      var a = q.get("area") || "all";
      state.area = SLUGS.indexOf(a) !== -1 ? a : "all";
      state.view = q.get("view") === "map" ? "map" : "list";
    }
    [].forEach.call(d.querySelectorAll("[data-hub-area]"), function (b) {
      b.addEventListener("click", function () { state.area = b.getAttribute("data-hub-area"); syncUrl(true); render(); });
    });
    [].forEach.call(d.querySelectorAll("[data-hub-view]"), function (b) {
      b.addEventListener("click", function () { state.view = b.getAttribute("data-hub-view"); syncUrl(true); render(); });
    });
    window.addEventListener("popstate", function () { fromUrl(); render(); });
    fromUrl();
    render();

    // Live refresh: canonical active set, this Fri–Sun, ended filtered at view time.
    fetch(base + "/data/sales-clean.json?v=" + Date.now(), { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (feed) {
        if (!root.ChicaDates) return;
        var active = root.ChicaDates.activeSales(feed);
        var range = root.ChicaDates.weekendRange(root.ChicaDates.ctToday());
        var days = [range[0], root.ChicaDates.addDays(range[0], 1), range[1]];
        state.days = days;
        state.total = active.length;
        state.sales = active.filter(function (s) { return days.some(function (day) { return openOn(s, day); }); })
          .sort(function (a, b) { return startOf(a).localeCompare(startOf(b)) || String(a.title || "").localeCompare(String(b.title || "")); });
        render();
      }).catch(function () { /* build-time cards remain */ });

    // Signup -> existing Worker (kind signup), inline success/error.
    var form = d.getElementById("hub-signup-form");
    if (form) form.addEventListener("submit", function (e) {
      e.preventDefault();
      var status = d.getElementById("hub-signup-status");
      var fd = new FormData(form);
      var data = Object.fromEntries(fd.entries());
      if (typeof data._honey === "string" && data._honey.trim() !== "") return;
      data.kind = "signup";
      data._subject = "[Chicas Map] Pack email signup";
      data.source = "weekend-hub";
      data.source_url = location.href;
      data.captured_at = new Date().toISOString();
      var btn = form.querySelector("button[type=submit]");
      if (btn) btn.disabled = true;
      if (status) status.textContent = es ? "Enviando…" : "Sending…";
      fetch("https://chicas-submit.mr-jsciaraffa.workers.dev/signup", {
        method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(data)
      }).then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (body) {
          if (res.ok && body && (body.ok || body.success)) {
            if (status) status.textContent = es ? "¡Listo! Chica te manda la caza del tesoro el viernes. 🐾" : "You're in! Chica will send the Friday Treasure Hunt. 🐾";
            form.reset();
          } else {
            if (status) status.textContent = es ? "No se pudo enviar. Revisa tu correo e inténtalo otra vez." : "That didn't go through — check your email and try again.";
          }
        });
      }).catch(function () {
        if (status) status.textContent = es ? "Sin conexión. Inténtalo otra vez." : "Network error — please try again.";
      }).then(function () { if (btn) btn.disabled = false; });
    });
  }
  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", init); else init();
})(typeof window !== "undefined" ? window : globalThis);
