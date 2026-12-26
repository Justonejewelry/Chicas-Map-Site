/* Chica's Vendor Trail (2026-12-21): vendor profiles + market/festival appearances.
   Shared logic for the map layer, /vendors/ hub, profile pages, submit/edit/follow forms.
   Vendor pins are exempt from the 6 PM sale-pins-off rule (public venues, evening
   markets) but hide once the appearance end time passes. Contact emails and edit
   tokens never appear in the public feed. */
(function (w) {
  "use strict";
  var BASE = (typeof location !== "undefined" && location.pathname.indexOf("") === 0) ? "" : "";
  var WORKER = "https://chicas-submit.mr-jsciaraffa.workers.dev/submit";
  var CATEGORIES = ["food", "baked-goods", "crafts", "art", "vintage", "plants", "jewelry", "clothing", "kids", "pets", "home", "other"];
  var CAT_LABEL = {
    en: { food: "Food & drink", "baked-goods": "Baked goods", crafts: "Crafts & handmade", art: "Art", vintage: "Vintage & resale", plants: "Plants & garden", jewelry: "Jewelry", clothing: "Clothing", kids: "Kids", pets: "Pet goods", home: "Home goods", other: "Other" },
    es: { food: "Comida y bebidas", "baked-goods": "Panadería y dulces", crafts: "Artesanías", art: "Arte", vintage: "Vintage y reventa", plants: "Plantas y jardín", jewelry: "Joyería", clothing: "Ropa", kids: "Niños", pets: "Mascotas", home: "Hogar", other: "Otro" }
  };
  function lang() {
    try {
      if (typeof location !== "undefined" && /^\/(Chicas-Map\/)?es(\/|$)/.test(location.pathname)) return "es";
      var l = localStorage.getItem("chicas-map-locale");
      if (l === "es" || l === "en") return l;
    } catch (e) {}
    return (typeof document !== "undefined" && document.documentElement.lang || "en").indexOf("es") === 0 ? "es" : "en";
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function slugify(text) {
    return String(text || "").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48).replace(/-+$/g, "") || "vendor";
  }
  function ctNow() {
    try {
      var parts = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false, weekday: "short" }).formatToParts(new Date());
      var o = {}; parts.forEach(function (p) { o[p.type] = p.value; });
      return { ymd: o.year + "-" + o.month + "-" + o.day, mins: (Number(o.hour) % 24) * 60 + Number(o.minute) };
    } catch (e) {
      var d = new Date();
      return { ymd: d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()), mins: d.getHours() * 60 + d.getMinutes() };
    }
  }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function parseYmd(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || "").slice(0, 10));
    return m ? { y: +m[1], mo: +m[2], d: +m[3] } : null;
  }
  function ymdOf(dt) { return dt.getUTCFullYear() + "-" + pad(dt.getUTCMonth() + 1) + "-" + pad(dt.getUTCDate()); }
  function addDays(ymd, n) {
    var p = parseYmd(ymd); if (!p) return null;
    return ymdOf(new Date(Date.UTC(p.y, p.mo - 1, p.d + n)));
  }
  function weekdayOf(ymd) { var p = parseYmd(ymd); return p ? new Date(Date.UTC(p.y, p.mo - 1, p.d)).getUTCDay() : null; }
  function timeMins(t) {
    var m = /^(\d{1,2}):(\d{2})$/.exec(String(t || "").trim());
    return m ? (+m[1]) * 60 + (+m[2]) : null;
  }
  /* Next occurrence date (YYYY-MM-DD) for an appearance, or null if it has passed.
     Recurring: {weekday:0-6, until:"YYYY-MM-DD"|""} resolves to the next such weekday
     (today counts while the appearance hasn't ended today). */
  function nextDate(app, now) {
    now = now || ctNow();
    var endMins = timeMins(app.end_time);
    function stillToday(ymd) { return ymd > now.ymd || (ymd === now.ymd && (endMins == null || now.mins < endMins)); }
    if (app.recurring && typeof app.recurring.weekday === "number") {
      var until = app.recurring.until || "";
      var start = app.date && app.date > now.ymd ? app.date : now.ymd;
      for (var i = 0; i < 8; i++) {
        var cand = addDays(start, i);
        if (weekdayOf(cand) !== app.recurring.weekday) continue;
        if (until && cand > until) return null;
        if (cand === now.ymd && !stillToday(cand)) continue;
        return cand;
      }
      return null;
    }
    var d = String(app.date || "").slice(0, 10);
    if (!parseYmd(d)) return null;
    var last = String(app.date_end || d).slice(0, 10);
    if (last < now.ymd) return null;
    if (last === now.ymd && endMins != null && now.mins >= endMins) return null;
    return d < now.ymd ? now.ymd : d;
  }
  function upcoming(vendor, now) {
    now = now || ctNow();
    return (vendor.appearances || []).map(function (a) {
      var d = nextDate(a, now);
      return d ? Object.assign({}, a, { next_date: d }) : null;
    }).filter(Boolean).sort(function (a, b) { return a.next_date < b.next_date ? -1 : 1; });
  }
  function fmtDate(ymd, lng) {
    var p = parseYmd(ymd); if (!p) return ymd || "";
    try {
      return new Intl.DateTimeFormat(lng === "es" ? "es-MX" : "en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" })
        .format(new Date(Date.UTC(p.y, p.mo - 1, p.d)));
    } catch (e) { return ymd; }
  }
  function fmtTime(t, lng) {
    var mins = timeMins(t); if (mins == null) return t || "";
    var h = Math.floor(mins / 60), m = mins % 60, ap = h >= 12 ? "PM" : "AM";
    var h12 = h % 12 || 12;
    return h12 + (m ? ":" + pad(m) : "") + " " + ap;
  }
  function hoursLabel(app, lng) {
    if (!app.start_time && !app.end_time) return "";
    return fmtTime(app.start_time, lng) + (app.end_time ? "–" + fmtTime(app.end_time, lng) : "");
  }
  function vendorUrl(slug, lng) { return BASE + (lng === "es" ? "/es" : "") + "/vendors/" + slug + "/"; }
  function directionsUrl(app) {
    var q = encodeURIComponent([app.venue, app.address].filter(Boolean).join(", ") || (app.lat + "," + app.lng));
    var ios = typeof navigator !== "undefined" && /iPhone|iPad|iPod/.test(navigator.userAgent || "");
    return ios ? "https://maps.apple.com/?q=" + q : "https://www.google.com/maps/search/?api=1&query=" + q;
  }
  /* Map pins: one per vendor appearance whose next occurrence is today or within
     the next 7 days (so shoppers can plan the weekend), with a real geocode. */
  function pins(data, now) {
    now = now || ctNow();
    var horizon = addDays(now.ymd, 7);
    var out = [];
    ((data && data.vendors) || []).forEach(function (v) {
      upcoming(v, now).forEach(function (a) {
        if (a.next_date > horizon) return;
        var lat = Number(a.lat), lng = Number(a.lng);
        if (!isFinite(lat) || !isFinite(lng)) return;
        out.push({
          id: "vendor-" + v.slug + "-" + (a.id || a.next_date),
          external_id: "vendor-" + v.slug + "-" + (a.id || a.next_date),
          type: "vendor",
          title: v.name + " @ " + (a.event || a.venue || "Market"),
          address: [a.venue, a.address].filter(Boolean).join(" · "),
          lat: lat, lon: lng,
          date_start: a.next_date, date_end: a.next_date,
          dates: fmtDate(a.next_date, lang()),
          hours: hoursLabel(a, lang()),
          details: [CAT_LABEL[lang()][v.category] || v.category, a.booth ? (lang() === "es" ? "Puesto " : "Booth ") + a.booth : "", a.admission === "free" ? (lang() === "es" ? "Entrada gratis" : "Free admission") : ""].filter(Boolean).join(" · "),
          categories: ["vendor", v.category],
          vendor_slug: v.slug, vendor_name: v.name, vendor_category: v.category,
          event: a.event || "", venue: a.venue || "", booth: a.booth || "",
          confidence_label: "community_submitted"
        });
      });
    });
    return out;
  }
  function track(path, detail) {
    try { if (w.ChicaTracking && w.ChicaTracking.track) w.ChicaTracking.track(path, { detail: detail || "" }); } catch (e) {}
  }
  function post(payload) {
    return fetch(WORKER, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) })
      .then(function (r) { return r.json().catch(function () { return { ok: false }; }).then(function (b) { return { status: r.status, body: b }; }); });
  }

  var api = { BASE: BASE, CATEGORIES: CATEGORIES, CAT_LABEL: CAT_LABEL, lang: lang, esc: esc, slugify: slugify,
    ctNow: ctNow, nextDate: nextDate, upcoming: upcoming, fmtDate: fmtDate, hoursLabel: hoursLabel,
    vendorUrl: vendorUrl, directionsUrl: directionsUrl, pins: pins, track: track, post: post, WORKER: WORKER };
  w.ChicaVendors = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof document === "undefined") return;

  /* ---------- Hub (/vendors/) ---------- */
  function initHub() {
    var root = document.getElementById("vendor-hub");
    if (!root) return;
    var lng = lang(), es = lng === "es";
    var catSel = document.getElementById("vendor-cat"), dateSel = document.getElementById("vendor-when"), list = document.getElementById("vendor-list");
    CATEGORIES.forEach(function (c) {
      var o = document.createElement("option"); o.value = c; o.textContent = CAT_LABEL[lng][c]; catSel.appendChild(o);
    });
    fetch(BASE + "/data/vendors.json", { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (data) {
      var now = ctNow();
      function render() {
        var cat = catSel.value, when = dateSel.value;
        var rows = [];
        (data.vendors || []).forEach(function (v) {
          if (cat && v.category !== cat) return;
          var ups = upcoming(v, now);
          var first = ups[0] || null;
          if (when === "today" && (!first || first.next_date !== now.ymd)) return;
          if (when === "weekend") {
            var sat = addDays(now.ymd, (6 - weekdayOf(now.ymd) + 7) % 7), sun = addDays(sat, 1);
            if (!ups.some(function (a) { return a.next_date === sat || a.next_date === sun || (weekdayOf(now.ymd) === 0 && a.next_date === now.ymd); })) return;
          }
          rows.push({ v: v, first: first });
        });
        rows.sort(function (a, b) {
          var da = a.first ? a.first.next_date : "9999", db = b.first ? b.first.next_date : "9999";
          return da < db ? -1 : da > db ? 1 : a.v.name.localeCompare(b.v.name);
        });
        if (!rows.length) {
          list.innerHTML = '<div class="v-empty"><p>' + (es
            ? "🐾 Todavía no hay vendedores aquí — ¡sé el primero en el Vendor Trail!"
            : "🐾 No vendors here yet — be the first vendor on the Trail!") + '</p><a class="v-cta" href="' + BASE + (es ? "/es" : "") + '/vendors/submit/">' +
            (es ? "Publica tu puesto — gratis" : "List Your Booth — Free") + "</a></div>";
          return;
        }
        list.innerHTML = rows.map(function (r) {
          var v = r.v, a = r.first;
          return '<article class="v-card">' +
            (v.photo ? '<img class="v-photo" src="' + esc(v.photo) + '" alt="" loading="lazy">' : '<div class="v-photo v-photo-none" aria-hidden="true">⛺</div>') +
            '<div class="v-body"><h3><a href="' + vendorUrl(v.slug, lng) + '">' + esc(v.name) + "</a></h3>" +
            '<p class="v-cat">' + esc(CAT_LABEL[lng][v.category] || v.category) + "</p>" +
            (v.description ? '<p class="v-desc">' + esc(v.description) + "</p>" : "") +
            (a ? '<p class="v-next">📍 <strong>' + esc(a.event || a.venue) + "</strong> · " + esc(fmtDate(a.next_date, lng)) +
              (hoursLabel(a, lng) ? " · " + esc(hoursLabel(a, lng)) : "") + "<br>" + esc([a.venue, a.address].filter(Boolean).join(" · ")) + "</p>" +
              '<p class="v-actions"><a data-track="action/vendor-directions-click" data-track-detail="' + esc(v.slug) + '" href="' + directionsUrl(a) + '" target="_blank" rel="noopener">' + (es ? "Cómo llegar" : "Get Directions") + '</a> · <a href="' + vendorUrl(v.slug, lng) + '">' + (es ? "Ver perfil y seguir" : "Profile & follow") + "</a></p>"
              : '<p class="v-next">' + (es ? "Sin fechas próximas por ahora — síguelo para enterarte." : "No upcoming dates yet — follow to hear about the next one.") + "</p>") +
            "</div></article>";
        }).join("");
      }
      catSel.addEventListener("change", render);
      dateSel.addEventListener("change", render);
      render();
    }).catch(function () {
      list.innerHTML = "<p>" + (es ? "No se pudo cargar la lista de vendedores. Inténtalo de nuevo." : "Couldn't load the vendor list. Please try again.") + "</p>";
    });
  }

  /* ---------- QR booth sign (canvas, reuses /js/vendor/qrcode.js) ---------- */
  function loadQr() {
    if (w.qrcode) return Promise.resolve(w.qrcode);
    return new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = BASE + "/js/vendor/qrcode.js?v=1";
      s.onload = function () { w.qrcode ? resolve(w.qrcode) : reject(new Error("qr")); };
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }
  function drawBoothSign(name, slug) {
    var es = lang() === "es";
    return loadQr().then(function (qrcode) {
      var url = "https://www.chicasmap.com/vendors/" + slug + "/?utm_source=booth_sign&utm_medium=qr&utm_campaign=vendor_trail";
      var qr = qrcode(0, "M"); qr.addData(url); qr.make();
      var W = 1700, H = 1100, cv = document.createElement("canvas");
      cv.width = W; cv.height = H;
      var ctx = cv.getContext("2d");
      ctx.fillStyle = "#fff8ec"; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#7c3aed"; ctx.fillRect(0, 0, W, 190);
      ctx.fillStyle = "#fff"; ctx.textAlign = "center";
      ctx.font = "800 92px Inter, system-ui, sans-serif";
      ctx.fillText(es ? "¡SÍGUENOS! 🐾" : "FOLLOW US! 🐾", W / 2, 128);
      ctx.fillStyle = "#1a1714"; ctx.font = "800 84px Inter, system-ui, sans-serif";
      var label = name.length > 26 ? name.slice(0, 25) + "…" : name;
      ctx.fillText(label, W / 2, 320);
      ctx.font = "600 44px Inter, system-ui, sans-serif"; ctx.fillStyle = "#55445a";
      ctx.fillText(es ? "Escanea para ver dónde estaremos" : "Scan to see where we'll be next", W / 2, 395);
      var n = qr.getModuleCount(), size = 520, cell = size / n, x0 = (W - size) / 2, y0 = 450;
      ctx.fillStyle = "#fff"; ctx.fillRect(x0 - 24, y0 - 24, size + 48, size + 48);
      ctx.strokeStyle = "#7c3aed"; ctx.lineWidth = 10; ctx.strokeRect(x0 - 24, y0 - 24, size + 48, size + 48);
      ctx.fillStyle = "#1a1714";
      for (var r = 0; r < n; r++) for (var c = 0; c < n; c++)
        if (qr.isDark(r, c)) ctx.fillRect(x0 + c * cell, y0 + r * cell, Math.ceil(cell), Math.ceil(cell));
      ctx.font = "800 46px Inter, system-ui, sans-serif"; ctx.fillStyle = "#c513af";
      ctx.fillText("ChicasMap.com/vendors", W / 2, H - 42);
      return cv;
    });
  }
  api.drawBoothSign = drawBoothSign;

  /* ---------- Submit / edit / follow forms ---------- */
  function field(form, name) { var el = form.elements[name]; return el ? String(el.value || "").trim() : ""; }
  function appearanceFrom(form) {
    var recurring = field(form, "recurring") === "weekly";
    return {
      event: field(form, "event"), venue: field(form, "venue"), address: field(form, "address"),
      date: field(form, "date"), date_end: field(form, "date_end"),
      recurring: recurring ? { weekday: Number(field(form, "weekday")), until: field(form, "until") } : null,
      start_time: field(form, "start_time"), end_time: field(form, "end_time"),
      booth: field(form, "booth"), admission: field(form, "admission"), setting: field(form, "setting")
    };
  }
  function wireRecurring(form) {
    var sel = form.elements.recurring;
    if (!sel) return;
    function sync() {
      var weekly = sel.value === "weekly";
      ["weekday-wrap", "until-wrap"].forEach(function (id) {
        var el = document.getElementById(id); if (el) el.style.display = weekly ? "" : "none";
      });
    }
    sel.addEventListener("change", sync); sync();
  }
  function initSubmit() {
    var form = document.getElementById("vendor-submit-form");
    if (!form) return;
    var es = lang() === "es";
    var catSel = form.elements.category;
    CATEGORIES.forEach(function (c) {
      var o = document.createElement("option"); o.value = c; o.textContent = CAT_LABEL[lang()][c]; catSel.appendChild(o);
    });
    wireRecurring(form);
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var btn = form.querySelector("[type=submit]"), msg = document.getElementById("vendor-form-msg");
      var name = field(form, "business_name"), slug = slugify(name);
      var payload = {
        kind: "vendor", _subject: "[Chicas Map] New vendor: " + name,
        business_name: name, slug: slug, category: field(form, "category"),
        description: field(form, "description"), photo: field(form, "photo"),
        website: field(form, "website"), socials: field(form, "socials"),
        email: field(form, "email"), appearance: appearanceFrom(form),
        _honey: field(form, "_honey"), source_url: location.href
      };
      btn.disabled = true; msg.textContent = es ? "Enviando…" : "Sending…";
      post(payload).then(function (res) {
        if (res.body && res.body.ok) {
          track("action/vendor-submitted", slug);
          form.style.display = "none";
          var done = document.getElementById("vendor-done");
          done.style.display = "";
          document.getElementById("vendor-done-link").innerHTML =
            '<a href="' + vendorUrl(slug, lang()) + '">chicasmap.com/vendors/' + esc(slug) + "/</a>";
          var dl = document.getElementById("vendor-sign-download");
          dl.addEventListener("click", function () {
            drawBoothSign(name, slug).then(function (cv) {
              track("action/vendor-sign-download", slug);
              var a = document.createElement("a");
              a.href = cv.toDataURL("image/png");
              a.download = "chicas-vendor-booth-sign-" + slug + ".png";
              a.click();
            }).catch(function () { msg.textContent = es ? "No se pudo crear el letrero." : "Couldn't build the sign — try again."; });
          });
        } else {
          btn.disabled = false;
          msg.textContent = (res.body && res.body.error) || (es ? "Algo salió mal — inténtalo de nuevo." : "Something went wrong — please try again.");
        }
      }).catch(function () {
        btn.disabled = false;
        msg.textContent = es ? "Sin conexión — inténtalo de nuevo." : "Couldn't reach the server — please try again.";
      });
    });
  }
  function initEdit() {
    var form = document.getElementById("vendor-edit-form");
    if (!form) return;
    var es = lang() === "es";
    var q = new URLSearchParams(location.search);
    if (q.get("slug")) form.elements.slug.value = q.get("slug");
    if (q.get("token")) form.elements.token.value = q.get("token");
    wireRecurring(form);
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var btn = form.querySelector("[type=submit]"), msg = document.getElementById("vendor-form-msg");
      btn.disabled = true; msg.textContent = es ? "Enviando…" : "Sending…";
      post({
        kind: "vendor-appearance", _subject: "[Chicas Map] Vendor appearance update: " + field(form, "slug"),
        slug: field(form, "slug"), token: field(form, "token"), email: field(form, "email"),
        appearance: appearanceFrom(form), _honey: field(form, "_honey"), source_url: location.href
      }).then(function (res) {
        if (res.body && res.body.ok) {
          msg.textContent = es
            ? "🐾 ¡Recibido! Verificaremos el lugar y publicaremos tu fecha; tus seguidores recibirán un correo."
            : "🐾 Got it! We'll verify the venue, publish your date, and email your followers.";
          form.reset();
          if (q.get("slug")) form.elements.slug.value = q.get("slug");
          if (q.get("token")) form.elements.token.value = q.get("token");
        } else {
          msg.textContent = (res.body && res.body.error) || (es ? "Algo salió mal — inténtalo de nuevo." : "Something went wrong — please try again.");
        }
        btn.disabled = false;
      }).catch(function () {
        btn.disabled = false;
        msg.textContent = es ? "Sin conexión — inténtalo de nuevo." : "Couldn't reach the server — please try again.";
      });
    });
  }
  function initFollow() {
    document.querySelectorAll("form.vendor-follow").forEach(function (form) {
      form.addEventListener("submit", function (ev) {
        ev.preventDefault();
        var es = lang() === "es", msg = form.querySelector(".follow-msg"), btn = form.querySelector("[type=submit]");
        btn.disabled = true;
        post({
          kind: "vendor-follow", _subject: "[Chicas Map] Vendor follow: " + form.dataset.slug,
          slug: form.dataset.slug, email: field(form, "email"), _honey: field(form, "_honey"), source_url: location.href
        }).then(function (res) {
          if (res.body && res.body.ok) {
            track("action/vendor-follow", form.dataset.slug);
            msg.textContent = es ? "🐾 ¡Listo! Te avisaremos de su próxima fecha." : "🐾 You're in! We'll email you their next market date.";
            form.reset();
          } else {
            msg.textContent = (res.body && res.body.error) || (es ? "Algo salió mal — inténtalo de nuevo." : "Something went wrong — please try again.");
          }
          btn.disabled = false;
        }).catch(function () {
          btn.disabled = false;
          msg.textContent = es ? "Sin conexión — inténtalo de nuevo." : "Couldn't reach the server — please try again.";
        });
      });
    });
  }
  function init() { initHub(); initSubmit(); initEdit(); initFollow(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})(typeof window !== "undefined" ? window : globalThis);
