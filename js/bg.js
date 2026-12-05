/* stargazinghyderabad.com : living night sky background.
   Twinkling stars in true star colours, a slow drift, and an occasional meteor.
   Stops when the tab is hidden; stays still if the device asks for reduced motion. */
(function () {
  const cv = document.getElementById('sky');
  if (!cv || !cv.getContext) return;
  const ctx = cv.getContext('2d');
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // star colours from hot blue to cool orange, weighted like a real sky
  const COLORS = ['#9bb0ff', '#aabfff', '#cad7ff', '#f8f7ff', '#f8f7ff', '#fff4ea', '#fff4ea', '#ffd2a1', '#ffcc6f'];
  let W = 0, H = 0, dpr = 1, stars = [], meteors = [], last = 0, nextMeteor = 3000, raf = 0;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round((W * H) / 2200);
    stars = Array.from({ length: n }, () => {
      const mag = Math.pow(Math.random(), 3); // most stars faint, a few bright
      // a band of extra stars along the Milky Way diagonal
      let x = Math.random() * W, y = Math.random() * H;
      if (Math.random() < 0.35) {
        const t = Math.random();
        x = t * W + (Math.random() - 0.5) * W * 0.18;
        y = H * 0.95 - t * H * 0.9 + (Math.random() - 0.5) * H * 0.18;
      }
      return {
        x, y,
        r: 0.35 + mag * 1.5,
        a: 0.25 + mag * 0.75,
        c: COLORS[(Math.random() * COLORS.length) | 0],
        tw: 0.4 + Math.random() * 1.8, // twinkle speed
        ph: Math.random() * Math.PI * 2,
        glow: mag > 0.82,
      };
    });
  }

  function meteor() {
    const fromLeft = Math.random() < 0.5;
    const x = fromLeft ? Math.random() * W * 0.6 : W * 0.4 + Math.random() * W * 0.6;
    const ang = (fromLeft ? 0.55 : Math.PI - 0.55) + (Math.random() - 0.5) * 0.3;
    const speed = 0.9 + Math.random() * 0.7; // px per ms
    meteors.push({ x, y: Math.random() * H * 0.45, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, life: 0, max: 500 + Math.random() * 500 });
  }

  function draw(t) {
    const dt = last ? Math.min(t - last, 50) : 16;
    last = t;
    ctx.clearRect(0, 0, W, H);
    const drift = still ? 0 : t * 0.0015;
    for (const s of stars) {
      const tw = still ? 1 : 0.65 + 0.35 * Math.sin(t * 0.001 * s.tw + s.ph);
      let x = (s.x + drift * (0.3 + s.r * 0.2)) % (W + 4);
      ctx.globalAlpha = s.a * tw;
      ctx.fillStyle = s.c;
      if (s.glow) {
        const g = ctx.createRadialGradient(x, s.y, 0, x, s.y, s.r * 5);
        g.addColorStop(0, s.c); g.addColorStop(1, 'transparent');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(x, s.y, s.r * 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = s.c;
      }
      ctx.beginPath(); ctx.arc(x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    }
    if (!still) {
      nextMeteor -= dt;
      if (nextMeteor <= 0) { meteor(); nextMeteor = 4000 + Math.random() * 7000; }
      meteors = meteors.filter((m) => {
        m.life += dt; m.x += m.vx * dt; m.y += m.vy * dt;
        const k = 1 - m.life / m.max;
        if (k <= 0) return false;
        const len = 120;
        const g = ctx.createLinearGradient(m.x, m.y, m.x - m.vx * len, m.y - m.vy * len);
        g.addColorStop(0, `rgba(255,255,255,${0.9 * k})`);
        g.addColorStop(0.3, `rgba(255,170,120,${0.45 * k})`);
        g.addColorStop(1, 'rgba(255,106,42,0)');
        ctx.globalAlpha = 1; ctx.strokeStyle = g; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(m.x - m.vx * len, m.y - m.vy * len); ctx.stroke();
        return true;
      });
    }
    ctx.globalAlpha = 1;
    if (!still) raf = requestAnimationFrame(draw);
  }

  resize();
  let rt;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { resize(); if (still) draw(0); }, 150); });
  document.addEventListener('visibilitychange', () => {
    if (still) return;
    if (document.hidden) cancelAnimationFrame(raf);
    else { last = 0; raf = requestAnimationFrame(draw); }
  });
  if (still) draw(0); else raf = requestAnimationFrame(draw);
})();
