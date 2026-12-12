/* Chica Animations — polished smooth sequences (full set)
   Peek from behind cards, run bottom + wink, jump from map, bottom peek,
   sniff weekend, map zoom pop, bottom crawl + tilt, peek between cards, cape flick exit.
   After ~4s visible she jumps down and runs off. Always matches reference pic.
*/
(function () {
  if (window.__chicaAnimLoaded) return;
  window.__chicaAnimLoaded = true;

  const poses = {
    peek: '/images/chica-anim/peek.png',
    run: '/images/chica-anim/run.png',
    wink: '/images/chica-anim/wink.png',
    jump: '/images/chica-anim/jump.png',
    sniff: '/images/chica-anim/sniff.png',
    mapjump: '/images/chica-anim/mapjump.png',
    crawl: '/images/chica-anim/crawl.png',
    between: '/images/chica-anim/between.png',
    cape: '/images/chica-anim/cape.png'
  };

  const style = document.createElement('style');
  style.textContent = `
    #chica-anim {
      position: fixed;
      z-index: 40;
      pointer-events: none;
      width: 200px;
      height: auto;
      opacity: 0;
      will-change: transform, opacity;
      filter: drop-shadow(0 8px 16px rgba(0,0,0,.35));
      transition: opacity .35s ease;
    }
    #chica-anim.visible { opacity: 1; }
    #chica-anim.exit-down {
      animation: chicaExitDown 1.1s cubic-bezier(.4,0,.2,1) forwards;
    }
    #chica-anim.run-across {
      animation: chicaRunAcross 4.2s cubic-bezier(.25,.1,.25,1) forwards;
    }
    #chica-anim.wink-pause {
      animation: chicaWinkPause 2.4s ease forwards;
    }
    #chica-anim.crawl {
      animation: chicaCrawl 4.5s cubic-bezier(.25,.1,.25,1) forwards;
    }
    @keyframes chicaExitDown {
      0% { transform: translateY(0) scale(1); }
      40% { transform: translateY(40px) scale(1.05); }
      100% { transform: translateY(120vh) scale(.9); opacity: 0; }
    }
    @keyframes chicaRunAcross {
      0% { transform: translateX(-120%) translateY(0); }
      35% { transform: translateX(30vw) translateY(0); }
      50% { transform: translateX(40vw) translateY(0); }
      100% { transform: translateX(120vw) translateY(0); opacity: 0; }
    }
    @keyframes chicaCrawl {
      0% { transform: translateX(-120%) translateY(0); }
      40% { transform: translateX(25vw) translateY(0); }
      55% { transform: translateX(35vw) translateY(-6px) rotate(-3deg); }
      100% { transform: translateX(120vw) translateY(0); opacity: 0; }
    }
    @keyframes chicaWinkPause {
      0%, 60% { transform: translateY(0) rotate(0deg); }
      70% { transform: translateY(-4px) rotate(-2deg); }
      80% { transform: translateY(0) rotate(1deg); }
      100% { transform: translateY(0); }
    }
  `;
  document.head.appendChild(style);

  const img = document.createElement('img');
  img.id = 'chica-anim';
  img.alt = '';
  document.body.appendChild(img);

  function placeBehind(selector, offsetX = 40, offsetY = -20) {
    const el = document.querySelector(selector);
    if (!el) return { x: window.innerWidth - 220, y: window.innerHeight - 280 };
    const r = el.getBoundingClientRect();
    return { x: r.right - 80 + offsetX, y: r.top + offsetY };
  }

  const sequences = [
    {
      name: 'peek-list-sale',
      pose: 'peek',
      place: () => placeBehind('#home-add-sale', 20, 10),
      duration: 4000,
      exit: 'exit-down'
    },
    {
      name: 'run-wink',
      pose: 'run',
      place: () => ({ x: -200, y: window.innerHeight - 180 }),
      duration: 4200,
      anim: 'run-across',
      midPose: 'wink'
    },
    {
      name: 'map-jump',
      pose: 'jump',
      place: () => {
        const map = document.querySelector('#chica-home-mini-map, .frame');
        if (!map) return { x: window.innerWidth * 0.4, y: 280 };
        const r = map.getBoundingClientRect();
        return { x: r.left + r.width * 0.6, y: r.top + 40 };
      },
      duration: 3800,
      exit: 'exit-down'
    },
    {
      name: 'bottom-peek',
      pose: 'wink',
      place: () => ({ x: window.innerWidth * 0.35, y: window.innerHeight - 120 }),
      duration: 4000,
      exit: 'exit-down'
    },
    {
      name: 'sniff-weekend',
      pose: 'sniff',
      place: () => placeBehind('#home-weekend', 10, 15),
      duration: 3900,
      exit: 'exit-down'
    },
    {
      name: 'map-zoom-pop',
      pose: 'mapjump',
      place: () => {
        const map = document.querySelector('#chica-home-mini-map, .frame');
        if (!map) return { x: window.innerWidth * 0.45, y: 260 };
        const r = map.getBoundingClientRect();
        return { x: r.left + r.width * 0.5, y: r.top + 20 };
      },
      duration: 3600,
      exit: 'exit-down'
    },
    {
      name: 'bottom-crawl-tilt',
      pose: 'crawl',
      place: () => ({ x: -200, y: window.innerHeight - 160 }),
      duration: 4500,
      anim: 'crawl'
    },
    {
      name: 'peek-between',
      pose: 'between',
      place: () => {
        const near = document.querySelector('#home-near-me');
        const list = document.querySelector('#home-add-sale');
        if (!near || !list) return { x: window.innerWidth * 0.5, y: window.innerHeight - 220 };
        const nr = near.getBoundingClientRect();
        const lr = list.getBoundingClientRect();
        return { x: (nr.right + lr.left) / 2 - 90, y: Math.min(nr.top, lr.top) - 30 };
      },
      duration: 4000,
      exit: 'exit-down'
    },
    {
      name: 'cape-flick',
      pose: 'cape',
      place: () => placeBehind('#home-add-sale', 30, 5),
      duration: 3700,
      exit: 'exit-down'
    }
  ];

  let busy = false;
  function play() {
    if (busy) return;
    busy = true;
    const seq = sequences[Math.floor(Math.random() * sequences.length)];
    const pos = seq.place();
    img.src = poses[seq.pose];
    img.style.left = pos.x + 'px';
    img.style.top = pos.y + 'px';
    img.className = '';
    img.classList.add('visible');

    if (seq.anim) img.classList.add(seq.anim);
    if (seq.midPose) {
      setTimeout(() => { img.src = poses[seq.midPose]; }, 1800);
    }

    setTimeout(() => {
      img.classList.remove('visible');
      if (seq.exit) img.classList.add(seq.exit);
      setTimeout(() => {
        img.className = '';
        img.style.opacity = '0';
        busy = false;
        schedule();
      }, 1200);
    }, seq.duration);
  }

  function schedule() {
    const delay = 7000 + Math.random() * 14000;
    setTimeout(play, delay);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(play, 1500));
  } else {
    setTimeout(play, 1500);
  }
})();
