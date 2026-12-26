/* Chica Video Animation — ONLY this sequence
   Transparent background. Solid dog. Plays the provided video frames.
*/
(function () {
  if (window.__chicaAnimLoaded) return;
  window.__chicaAnimLoaded = true;

  const SHEET = "/images/chica-best-sprite.png";
  const FRAME_W = 180;
  const FRAME_H = 320;
  const TOTAL_FRAMES = 32;

  const canvas = document.createElement("canvas");
  canvas.id = "chica-anim";
  canvas.width = FRAME_W;
  canvas.height = FRAME_H;
  // Inside the mini-map frame (not fixed to the viewport), above the map tiles and veil but beneath
  // the "Live map" label and "Open live map" button (.cap is z-index 3). Clipped to the rounded frame.
  canvas.style.cssText = `
    position:absolute; z-index:2; pointer-events:none;
    width:84px; height:auto; opacity:0;
    filter:drop-shadow(0 6px 10px rgba(0,0,0,.45));
    transition:opacity .4s ease;
  `;
  canvas.setAttribute("aria-hidden", "true");
  const host = document.querySelector("#chica-home-mini-map .frame");
  if (!host) return;
  host.appendChild(canvas);
  const ctx = canvas.getContext("2d");

  const sheet = new Image();
  sheet.crossOrigin = "anonymous";
  let ready = false;
  sheet.onload = () => { ready = true; };
  sheet.src = SHEET;

  function draw(frame) {
    if (!ready) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.globalAlpha = 1;
    ctx.drawImage(sheet, frame * FRAME_W, 0, FRAME_W, FRAME_H, 0, 0, FRAME_W, FRAME_H);
  }

  function place() {
    // Sit in the bottom-right of the mini-map, just above the "Open live map" button and clear of
    // the map credit, so she never covers the button, the label, or the action cards below.
    const frame = host;
    const pill = frame.querySelector(".open-map");
    const fr = frame.getBoundingClientRect();
    const mobile = window.matchMedia("(max-width: 640px)").matches;
    // 2026-12-13 (t392u): 2x the previous size (was 60 mobile / 84 desktop).
    let width = mobile ? 120 : 168;
    let bottomGap = 8;
    if (pill) {
      const pr = pill.getBoundingClientRect();
      // room between the top of the frame and the top of the button
      const room = pr.top - fr.top - 10;
      const dogShare = 0.68; // the dog fills roughly the lower 68% of a sprite frame
      width = Math.min(width, Math.max(40, room / (FRAME_H / FRAME_W * dogShare)));
      bottomGap = Math.max(6, fr.bottom - pr.top + 6);
      // The jump frames reach the top edge of the sprite (y 1), so keep the canvas top inside the
      // frame: lower the canvas if needed. Exit frames reach the sprite's bottom edge; clip the canvas
      // at the top of the button so a lowered canvas never draws over the button.
      const canvasH = width * FRAME_H / FRAME_W;
      const curBottom = fr.bottom - bottomGap;
      const topIfCur = curBottom - canvasH;
      const wantTop = fr.top + 3;
      if (topIfCur < wantTop) bottomGap -= Math.min(wantTop - topIfCur, Math.max(0, pr.top - 2 - topIfCur));
      const newBottom = fr.bottom - bottomGap;
      const clip = Math.max(0, newBottom - (pr.top - 2));
      canvas.style.clipPath = clip > 0.5 ? "inset(0 0 " + clip.toFixed(1) + "px 0)" : "none";
    }
    canvas.style.width = width + "px";
    canvas.style.right = (mobile ? 10 : 16) + "px";
    canvas.style.bottom = bottomGap + "px";
    canvas.style.left = "auto";
    canvas.style.top = "auto";
  }

  function positionCanvas() {
    if (canvas.style.opacity === "0") return;
    place();
  }
  window.addEventListener("scroll", positionCanvas, { passive: true });
  window.addEventListener("resize", positionCanvas);

  let busy = false;
  function play() {
    if (busy || !ready) { setTimeout(play, 200); return; }
    busy = true;
    place();
    canvas.style.opacity = "1";

    let frame = 0;
    const fps = 8;
    const interval = setInterval(() => {
      draw(frame);
      frame++;
      if (frame >= TOTAL_FRAMES) {
        clearInterval(interval);
        setTimeout(() => {
          canvas.style.opacity = "0";
          setTimeout(() => {
            busy = false;
            schedule();
          }, 400);
        }, 200);
      }
    }, 1000 / fps);
  }

  function schedule() {
    setTimeout(play, 5000 + Math.random() * 8000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => setTimeout(play, 1000));
  } else {
    setTimeout(play, 1000);
  }
})();
