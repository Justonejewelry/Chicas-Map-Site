/* Chica Canvas Frame-Blend Animation
   Blends between sprite frames on canvas for smoother motion.
   On-screen time doubled. Background fully transparent; Chica opaque.
*/
(function () {
  if (window.__chicaAnimLoaded) return;
  window.__chicaAnimLoaded = true;

  const SHEET_URL = "/images/chica-sprite.png";
  const FRAME_H = 400;
  const FRAMES = [
    { x: 0, w: 400 },
    { x: 400, w: 400 },
    { x: 800, w: 400 },
    { x: 1200, w: 400 },
    { x: 1600, w: 711 },
    { x: 2311, w: 711 },
    { x: 3022, w: 400 },
    { x: 3422, w: 400 },
    { x: 3822, w: 400 }
  ];

  const canvas = document.createElement("canvas");
  canvas.id = "chica-anim";
  canvas.width = 220;
  canvas.height = 200;
  canvas.style.cssText = `
    position:fixed; z-index:40; pointer-events:none;
    width:220px; height:200px; opacity:0;
    filter:drop-shadow(0 8px 16px rgba(0,0,0,.35));
    transition:opacity .4s ease;
  `;
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");

  const sheet = new Image();
  sheet.crossOrigin = "anonymous";
  let sheetReady = false;
  sheet.onload = () => { sheetReady = true; };
  sheet.src = SHEET_URL;

  function drawBlended(frameA, frameB, t) {
    if (!sheetReady) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const scale = 200 / FRAME_H;
    const a = FRAMES[frameA % FRAMES.length];
    const b = FRAMES[frameB % FRAMES.length];
    // Draw A
    ctx.globalAlpha = 1 - t;
    ctx.drawImage(sheet, a.x, 0, a.w, FRAME_H, 10, 0, a.w * scale, 200);
    // Draw B blended
    ctx.globalAlpha = t;
    ctx.drawImage(sheet, b.x, 0, b.w, FRAME_H, 10, 0, b.w * scale, 200);
    ctx.globalAlpha = 1;
  }

  function placeBehind(selector, ox = 20, oy = -10) {
    const el = document.querySelector(selector);
    if (!el) return { x: window.innerWidth - 240, y: window.innerHeight - 260 };
    const r = el.getBoundingClientRect();
    return { x: r.right - 110 + ox, y: r.top + oy };
  }

  // Durations doubled from previous
  const sequences = [
    { frames: [0,0,2,0], timings: [1400,1000,800,800], place: () => placeBehind("#home-add-sale") },
    { frames: [1,1,0,1], timings: [1200,1000,700,900], place: () => placeBehind("#home-weekend") },
    { frames: [2,2,0,2], timings: [1000,800,600,1000], place: () => ({ x: window.innerWidth * 0.35, y: window.innerHeight - 160 }) },
    { frames: [3,8,3,0], timings: [560,640,560,800], place: () => {
      const m = document.querySelector("#chica-home-mini-map, .frame");
      if (!m) return { x: window.innerWidth * 0.45, y: 220 };
      const r = m.getBoundingClientRect();
      return { x: r.left + r.width * 0.55, y: r.top + 10 };
    }},
    { frames: [4,4,4,4], timings: [360,320,360,320], place: () => ({ x: -200, y: window.innerHeight - 200 }), move: true },
    { frames: [5,5,2,5], timings: [440,400,560,440], place: () => ({ x: -200, y: window.innerHeight - 180 }), move: true }
  ];

  let busy = false;
  function play() {
    if (busy || !sheetReady) { setTimeout(play, 400); return; }
    busy = true;
    const seq = sequences[Math.floor(Math.random() * sequences.length)];
    const pos = seq.place();
    canvas.style.left = pos.x + "px";
    canvas.style.top = pos.y + "px";
    canvas.style.opacity = "1";

    let step = 0;
    function advance() {
      if (step >= seq.frames.length - 1) return;
      const a = seq.frames[step];
      const b = seq.frames[step + 1];
      const hold = seq.timings[step] || 600;
      const blendMs = Math.min(180, hold * 0.3);
      const start = performance.now();
      function blend() {
        const elapsed = performance.now() - start;
        const t = Math.min(1, elapsed / blendMs);
        drawBlended(a, b, t);
        if (t < 1) requestAnimationFrame(blend);
        else {
          step++;
          if (step < seq.frames.length - 1) setTimeout(advance, hold - blendMs);
        }
      }
      blend();
    }
    drawBlended(seq.frames[0], seq.frames[0], 0);
    setTimeout(advance, seq.timings[0] || 800);

    if (seq.move) {
      canvas.style.transition = "left 7s linear";
      requestAnimationFrame(() => { canvas.style.left = (window.innerWidth + 80) + "px"; });
    }

    const total = seq.timings.reduce((s, n) => s + n, 0) + 800;
    setTimeout(() => {
      canvas.style.opacity = "0";
      setTimeout(() => {
        canvas.style.transition = "";
        canvas.style.opacity = "0";
        busy = false;
        schedule();
      }, 500);
    }, total);
  }

  function schedule() {
    setTimeout(play, 8000 + Math.random() * 14000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => setTimeout(play, 1500));
  } else {
    setTimeout(play, 1500);
  }
})();
