/* 24hr Food Pantry map. Own map. Reads pantry resources only. */
(function (w) {
  var BASE = "";
  var START = [29.42, -98.49];

  function hideBoot() {
    var el = document.getElementById("boot");
    if (el) el.classList.add("done");
  }

  function svgCart() {
    var c = "#c9a227";
    return '<svg viewBox="0 0 32 32" width="28" height="28"><circle cx="16" cy="16" r="14" fill="' + c + '"/><path d="M8.5 11h2.2l1.6 7.2h7.8l1.4-4.2h-9.2" fill="none" stroke="#f5f0e6" stroke-width="1.5" stroke-linejoin="round"/><circle cx="12.8" cy="21.2" r="1.1" fill="#f5f0e6"/><circle cx="18.2" cy="21.2" r="1.1" fill="#f5f0e6"/><path d="M13.5 8.5h1.2v2.2M15.2 7.8v2.2M16.8 8.5h1.2v2.2" stroke="#f5f0e6" stroke-width="1.1" fill="none"/></svg>';
  }

  function iconFor(L) {
    return L.divIcon({
      className: "food-pin",
      html: svgCart(),
      iconSize: [32, 32],
      iconAnchor: [16, 16],
      popupAnchor: [0, -16]
    });
  }

  function buildLegend(map, L, count24, countAll) {
    var Legend = L.Control.extend({
      options: { position: "bottomleft" },
      onAdd: function () {
        var div = L.DomUtil.create("div", "food-legend");
        div.innerHTML = '<div class="legend-title">Find Food</div>' +
          '<div>' + count24 + ' open 24/7</div>' +
          (countAll > count24 ? '<div>' + (countAll - count24) + ' limited hours</div>' : '') +
          '<div style="margin-top:6px;font-size:11px;color:#a0a0a0">Gold cart = food pantry</div>';
        L.DomEvent.disableClickPropagation(div);
        L.DomEvent.disableScrollPropagation(div);
        return div;
      }
    });
    map.addControl(new Legend());
  }

  function boot() {
    var L = w.L;
    if (!L) return;
    var el = document.getElementById("food-map");
    if (!el) return;
    var map = L.map(el, { zoomControl: true, attributionControl: true }).setView(START, 11);
    L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}", {
      attribution: "Tiles © Esri",
      maxZoom: 19
    }).addTo(map);

    fetch(BASE + "/data/resources/san-antonio.json", { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        var resources = (data && data.resources) || [];
        var pantries = resources.filter(function (r) { return r.resource_type === "pantry"; });
        var n24 = 0;
        var nAll = 0;
        pantries.forEach(function (r) {
          var lat = Number(r.latitude);
          var lon = Number(r.longitude);
          if (!isFinite(lat) || !isFinite(lon)) return;
          nAll += 1;
          var is24 = /24\s*\/?\s*7|24hr|24 hour/i.test(String(r.hours || ""));
          if (is24) n24 += 1;
          var mk = L.marker([lat, lon], {
            icon: iconFor(L),
            title: r.name || "Food pantry"
          });
          var popup = "<b>" + (r.name || "Food pantry") + "</b><br>" +
            (r.address || "") + "<br>" +
            (r.hours ? "<b>Hours:</b> " + r.hours + "<br>" : "") +
            (r.description ? r.description + "<br>" : "") +
            (r.google_maps_url ? '<a href="' + r.google_maps_url + '" target="_blank" rel="noopener">Open in Maps</a>' : "");
          mk.bindPopup(popup);
          mk.addTo(map);
        });
        buildLegend(map, L, n24, nAll);
        var copy = document.querySelector("#boot .copy");
        if (copy) copy.textContent = nAll ? nAll + " pantries loaded" : "No pantries in feed";
        hideBoot();
      })
      .catch(function () {
        var copy = document.querySelector("#boot .copy");
        if (copy) copy.textContent = "Feed did not load";
        hideBoot();
      });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})(window);
