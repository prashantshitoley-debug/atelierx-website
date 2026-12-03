// AtelierX — site interactions (shared by every page)
(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* Navigation */
  const nav = $('.nav');
  const toggle = $('.nav__toggle');
  const setMenu = open => {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
  };
  toggle.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
  $$('.nav__links a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  const page = location.pathname.split('/').pop() || 'index.html';
  $$('.nav__links a, .nav__login').forEach(a => { if (a.getAttribute('href') === page) a.setAttribute('aria-current', 'page'); });
  $$('.year').forEach(el => (el.textContent = new Date().getFullYear()));

  /* Reveal on scroll */
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
  }, { threshold: 0.12 });
  $$('.reveal').forEach(el => io.observe(el));

  /* Statement: split into words that light up as you scroll */
  const statements = $$('[data-light]').map(p => {
    const hl = (p.dataset.light || '').split('|').filter(Boolean);
    p.innerHTML = p.textContent.trim().split(/\s+/).map(w => {
      const clean = w.replace(/[^\w]/g, '').toLowerCase();
      return `<span class="w${hl.includes(clean) ? ' hl' : ''}">${w}</span>`;
    }).join(' ');
    return { p, words: $$('.w', p) };
  });

  /* Scroll-linked effects, all in one frame loop */
  const root = document.documentElement;
  const hero = $('.hero, .phero');
  const lights = $$('.section.is-light');
  const clamp01 = v => Math.min(1, Math.max(0, v));
  let ticking = false;
  const onScroll = () => {
    ticking = false;
    const vh = window.innerHeight;
    const max = root.scrollHeight - vh;
    root.style.setProperty('--p', max > 0 ? (window.scrollY / max).toFixed(4) : 0);
    if (hero) hero.style.setProperty('--hs', clamp01(window.scrollY / (vh * 0.9)).toFixed(3));
    lights.forEach(s => {
      const t = clamp01((vh - s.getBoundingClientRect().top) / (vh * 0.7));
      s.style.setProperty('--open', t.toFixed(3));
    });
    statements.forEach(({ p, words }) => {
      const r = p.getBoundingClientRect();
      const t = clamp01((vh * 0.85 - r.top) / (r.height + vh * 0.35));
      const n = Math.round(t * words.length);
      words.forEach((w, i) => w.classList.toggle('on', i < n));
    });
  };
  if (reduce) {
    statements.forEach(({ words }) => words.forEach(w => w.classList.add('on')));
  } else {
    onScroll();
    const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } };
    window.addEventListener('scroll', req, { passive: true });
    window.addEventListener('resize', req);
  }

  /* Magnetic buttons (mouse only): lean gently toward the pointer */
  if (finePointer && !reduce) {
    $$('.btn').forEach(b => {
      b.addEventListener('pointermove', e => {
        const r = b.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) * 0.18;
        const dy = (e.clientY - (r.top + r.height / 2)) * 0.28;
        b.style.transform = `translate(${dx}px, ${dy}px)`;
      });
      b.addEventListener('pointerleave', () => { b.style.transform = ''; });
    });
  }

  /* Site background (every page): slow drifting light in black & white that leans toward the cursor.
     Drawn at full screen sharpness; the film grain is a separate crisp CSS layer (.bg__grain). */
  const cv = $('.bg canvas');
  if (cv) {
    const ctx = cv.getContext('2d', { alpha: false });
    let W = 0, H = 0, mx = 0.62, my = 0.42, tmx = mx, tmy = my, last = 0;
    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      W = cv.width = Math.round(innerWidth * dpr);
      H = cv.height = Math.round(innerHeight * dpr);
    };
    size();
    window.addEventListener('resize', () => { size(); draw(performance.now()); });
    const GLOW = 0.22;   // brightness of the moving light: 1 = soft grey look, 0 = pure black
    const lights = [
      { x: .62, y: .40, r: .55, a: .30, sx: .00011, sy: .00007, p: 0 },
      { x: .25, y: .70, r: .45, a: .14, sx: .00008, sy: .00013, p: 2 },
      { x: .85, y: .85, r: .35, a: .10, sx: .00014, sy: .00009, p: 4 },
    ];
    const draw = t => {
      mx += (tmx - mx) * 0.05; my += (tmy - my) * 0.05;
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      lights.forEach((l, i) => {
        const pull = i === 0 ? 0.35 : 0.1;
        const x = (l.x + Math.sin(t * l.sx + l.p) * .08 + (mx - .5) * pull) * W;
        const y = (l.y + Math.cos(t * l.sy + l.p) * .07 + (my - .5) * pull) * H;
        const r = l.r * Math.max(W, H) * (1 + Math.sin(t * .0003 + l.p) * .06);
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `rgba(255,255,255,${l.a * GLOW})`);
        g.addColorStop(.5, `rgba(255,255,255,${l.a * .35 * GLOW})`);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      });
      // a faint vertical streak, like a slit of window light
      const sx = (.5 + Math.sin(t * .00005) * .3) * W;
      const sg = ctx.createLinearGradient(sx - W * .06, 0, sx + W * .06, 0);
      sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(.5, `rgba(255,255,255,${.045 * GLOW})`); sg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sg; ctx.fillRect(0, 0, W, H);
    };
    draw(0);
    if (!reduce) {
      const loop = t => {
        if (!document.hidden && t - last > 33) { draw(t); last = t; }   // about 30 frames a second is plenty for slow light
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
      window.addEventListener('pointermove', e => { tmx = e.clientX / innerWidth; tmy = e.clientY / innerHeight; }, { passive: true });
    }
  }

  /* Photo placeholders: the soft light inside each one follows the cursor a little */
  $$('.shot').forEach(sh => {
    const ph = $('.ph', sh); if (!ph || !finePointer) return;
    sh.addEventListener('pointermove', e => {
      const r = ph.getBoundingClientRect();
      ph.style.setProperty('--x', `${((e.clientX - r.left) / r.width) * 100}%`);
      ph.style.setProperty('--y', `${((e.clientY - r.top) / r.height) * 100}%`);
    });
  });
})();
