/* Chica jetpack fly-through on /map/ and /es/map/. Plays once per page load, then removes itself.
   Requested by Justin 2026-12-12 (t388u). The old retired flyby (chica-fly.js) is unrelated and stays retired.
   t391u (2026-12-13): clip re-encoded at 3x speed (~3.0 s) and drawn about half as big.
   t394u (2026-12-13): sign removed; Chica travels the whole screen from completely off the bottom to completely
   off the top over the ~3 s playback. She is drawn onto a full-screen canvas, so the only edges are the screen edges.
   Video: /media/chica-jetpack.mp4 is a muted H.264 "stacked alpha" clip: top half = Chica (premultiplied color),
   bottom half = her matte. A canvas recombines the two every frame, so transparency works the same in
   Chrome, Firefox, desktop Safari and iOS Safari with no green box. */
(function () {
  "use strict";
  if (window.__chicaJetpack) return;
  window.__chicaJetpack = true;

  var root = document.documentElement;
  var mq = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)");
  var conn = navigator.connection;
  if ((mq && mq.matches) || (conn && conn.saveData)) { root.setAttribute("data-chica-jetpack", "skipped"); return; }

  var SRC = "/media/chica-jetpack.mp4?v=20261213e";
  var FW = 396, FH = 704;          // one half of the stacked video
  var CLIP_S = 3.041667;           // clip length, used until the video reports its duration
  var MAX_PLAY_MS = 6000;         // safety: never linger longer than this once started
  var MAX_START_MS = 6000;         // safety: give up if the video never starts
  var MAX_BOOT_WAIT_MS = 5000;     // wait for the map loading screen to leave, but not forever
  var BOTTOM_FADE = 0.16;          // soften the clip's cut-off exhaust trail at the bottom of the frame

  var box, canvas, ctx, frame, fctx, scratch, sctx, video, out, inv, raf, tmr, bootTimer, done = false, playing = false;
  var dpr = 1, big = false;

  function finish() {
    if (done) return;
    done = true;
    root.setAttribute("data-chica-jetpack", "done");
    clearTimeout(tmr); clearInterval(bootTimer);
    try { if (raf && video && video.cancelVideoFrameCallback) video.cancelVideoFrameCallback(raf); } catch (e) {}
    try { if (raf) cancelAnimationFrame(raf); } catch (e) {}
    var fadeMs = playing ? 300 : 0;
    if (box) box.style.opacity = "0";
    setTimeout(function () {
      try { if (video) { video.pause(); video.removeAttribute("src"); video.load(); } } catch (e) {}
      if (box && box.parentNode) box.parentNode.removeChild(box);
      box = canvas = ctx = frame = fctx = scratch = sctx = video = out = null;
    }, fadeMs + 30);
  }

  function sizeCanvas() {
    if (!canvas) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
  }

  function build() {
    inv = new Uint32Array(256);
    for (var a = 1; a < 256; a++) inv[a] = Math.round(65536 * 255 / a);

    box = document.createElement("div");
    box.id = "chica-jetpack";
    box.setAttribute("aria-hidden", "true");
    box.style.cssText = "position:fixed;left:0;top:0;right:0;bottom:0;z-index:2000;pointer-events:none;overflow:hidden;opacity:1;transition:opacity .3s ease";

    big = !!(window.matchMedia && window.matchMedia("(min-width:900px)").matches);
    canvas = document.createElement("canvas");   // full screen: Chica is drawn small and moved across it
    canvas.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none";
    sizeCanvas();
    ctx = canvas.getContext("2d");
    window.addEventListener("resize", sizeCanvas);

    frame = document.createElement("canvas");    // one keyed frame of Chica
    frame.width = FW; frame.height = FH;
    fctx = frame.getContext("2d");

    scratch = document.createElement("canvas");
    scratch.width = FW; scratch.height = FH * 2;
    sctx = scratch.getContext("2d", { willReadFrequently: true });
    out = ctx.createImageData(FW, FH);

    video = document.createElement("video");
    video.muted = true; video.defaultMuted = true; video.playsInline = true; video.loop = false; video.playbackRate = 1;
    video.setAttribute("muted", ""); video.setAttribute("playsinline", ""); video.setAttribute("webkit-playsinline", "");
    video.setAttribute("aria-hidden", "true"); video.setAttribute("tabindex", "-1");
    video.disablePictureInPicture = true;
    video.preload = "auto";
    video.style.cssText = "position:absolute;left:0;top:0;width:2px;height:2px;opacity:.01;pointer-events:none";
    video.addEventListener("ended", finish);
    video.addEventListener("error", finish);

    box.appendChild(video);
    box.appendChild(canvas);
    document.body.appendChild(box);
    video.src = SRC;
  }

  // 0 at the start of the clip, 1 at the end. Drives the bottom-to-top travel.
  function progress() {
    var dur = video && isFinite(video.duration) && video.duration > 0 ? video.duration : CLIP_S;
    return Math.max(0, Math.min(1, (video ? video.currentTime : 0) / dur));
  }

  function paint() {
    if (done || !video) return;
    try {
      sctx.drawImage(video, 0, 0, FW, FH * 2);
      var d = sctx.getImageData(0, 0, FW, FH * 2).data, o = out.data, n = FW * FH, off = n * 4;
      var fadeFrom = Math.floor(FH * (1 - BOTTOM_FADE));
      for (var i = 0, j = 0; i < n; i++, j += 4) {
        var a = d[off + j];                       // matte (R of the bottom half)
        if (a < 5) { o[j] = o[j + 1] = o[j + 2] = o[j + 3] = 0; continue; }
        var y = (i / FW) | 0;
        if (y >= fadeFrom) a = Math.round(a * (FH - 1 - y) / (FH - 1 - fadeFrom));
        if (a < 5) { o[j] = o[j + 1] = o[j + 2] = o[j + 3] = 0; continue; }
        if (a > 250) { o[j] = d[j]; o[j + 1] = d[j + 1]; o[j + 2] = d[j + 2]; o[j + 3] = 255; continue; }
        var k = inv[a], r = (d[j] * k) >> 16, g = (d[j + 1] * k) >> 16, b = (d[j + 2] * k) >> 16;  // un-premultiply
        o[j] = r > 255 ? 255 : r; o[j + 1] = g > 255 ? 255 : g; o[j + 2] = b > 255 ? 255 : b; o[j + 3] = a;
      }
      fctx.putImageData(out, 0, 0);

      var vw = window.innerWidth, vh = window.innerHeight;
      var dh = vh * (big ? 0.30 : 0.25);          // t391u size: 25% of viewport height on mobile, 30% on desktop
      var dw = dh * FW / FH;
      var p = progress();
      // Top of Chica's frame: starts at vh (whole frame below the bottom edge) and ends at -dh (whole frame above the top).
      var top = vh - p * (vh + dh);
      var left = (vw - dw) / 2;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(frame, left * dpr, top * dpr, dw * dpr, dh * dpr);
      canvas.setAttribute("data-travel", p.toFixed(3));
      canvas.setAttribute("data-top", Math.round(top));
    } catch (e) { finish(); }
  }

  function loop() {
    if (done) return;
    paint();
    if (video && video.requestVideoFrameCallback) raf = video.requestVideoFrameCallback(loop);
    else raf = requestAnimationFrame(loop);
  }

  function start() {
    if (done) return;
    clearInterval(bootTimer);
    tmr = setTimeout(finish, MAX_START_MS);
    var onPlaying = function () {
      if (done || playing) return;
      playing = true;
      root.setAttribute("data-chica-jetpack", "playing");
      clearTimeout(tmr);
      tmr = setTimeout(finish, MAX_PLAY_MS);
      loop();
    };
    video.addEventListener("playing", onPlaying);
    var p;
    try { p = video.play(); } catch (e) { finish(); return; }
    if (p && p.catch) p.catch(finish);
  }

  function boot() {
    if (!document.body) return;
    build();
    var t0 = Date.now();
    // Let the map's loading screen leave first so Chica flies over the map, not a black screen.
    bootTimer = setInterval(function () {
      var b = document.getElementById("chica-map-boot");
      var ready = !b || b.classList.contains("is-done");
      if (ready || Date.now() - t0 > MAX_BOOT_WAIT_MS) start();
    }, 120);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
