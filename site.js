// The D Tracker site. No trackers, no network calls: the free sample runs entirely in the page.
(() => {
  document.documentElement.classList.add('js');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = matchMedia('(max-width: 899px)');

  /* ---------- the spine: 45 days that fill as you read ---------- */
  const MILESTONES = { 3: 'Day 3', 7: 'Day 7', 14: 'Day 14', 30: 'Day 30', 45: 'Day 45' };
  const spine = document.querySelector('.spine');
  const ticksEl = spine.querySelector('.spine-ticks');
  const dayOut = spine.querySelector('.spine-day b');
  const ticks = [];
  for (let d = 1; d <= 45; d++) {
    const t = document.createElement('i');
    t.className = 'tick';
    if (MILESTONES[d]) { t.classList.add('ms'); t.dataset.ms = MILESTONES[d]; }
    ticksEl.appendChild(t);
    ticks.push(t);
  }

  const stage = document.querySelector('.stage');
  const close = document.querySelector('[data-close]');
  const heroPhone = document.querySelector('[data-depth]');
  const heroImg = heroPhone && heroPhone.querySelector('.phone');
  const heroGlow = heroPhone && heroPhone.querySelector('.hero-glow');
  let lastDay = 0;

  function frame() {
    const vh = innerHeight;
    const y = scrollY;
    const stageTop = stage.offsetTop;
    const closeTop = close.offsetTop;
    const closeSpan = Math.max(1, close.offsetHeight - vh);
    // close progress: how far guessing has been pushed off
    const cp = (reduce.matches || narrow.matches) ? 1 : Math.min(1, Math.max(0, (y - closeTop) / closeSpan));
    // day progress runs from the top of the page to the end of the close
    const docMax = document.documentElement.scrollHeight - vh;
    const end = (reduce.matches || narrow.matches) ? docMax : Math.min(docMax, closeTop + closeSpan * 0.92);
    const p = Math.min(1, Math.max(0, (y - stageTop) / Math.max(1, end - stageTop)));
    const day = Math.max(1, Math.min(45, Math.round(p * 44) + 1));
    if (day !== lastDay) {
      ticks.forEach((t, i) => t.classList.toggle('on', i < day));
      dayOut.textContent = day;
      lastDay = day;
    }
    close.style.setProperty('--cp', cp.toFixed(4));
    if (!narrow.matches && !reduce.matches) {
      const target = -(innerWidth / 2 - spine.offsetWidth / 2);
      spine.style.setProperty('--sx', (target * cp).toFixed(1) + 'px');
      spine.style.setProperty('--guess-o', (1 - cp).toFixed(3));
    } else {
      spine.style.removeProperty('--sx');
      spine.style.removeProperty('--guess-o');
    }
    // hero depth: glow, phone and copy travel at different rates
    if (heroPhone && !reduce.matches && y < vh * 1.2) {
      heroImg.style.transform = `translate3d(0, ${(-y * 0.14).toFixed(1)}px, 0)`;
      heroGlow.style.transform = `translate3d(0, ${(y * 0.10).toFixed(1)}px, 0) scale(${(1 + y / vh * 0.15).toFixed(3)})`;
    }
  }
  let queued = false;
  const request = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; frame(); }); } };
  addEventListener('scroll', request, { passive: true });
  addEventListener('resize', request);
  reduce.addEventListener?.('change', request);
  narrow.addEventListener?.('change', request);
  frame();

  /* ---------- entrances, below the fold only ---------- */
  const pairs = document.querySelectorAll('.pair:not(.pair--hero)');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -12% 0px' });
    pairs.forEach((p) => io.observe(p));
  } else {
    pairs.forEach((p) => p.classList.add('in'));
  }

  /* ---------- the free sample: your last seven mornings ---------- */
  const week = document.querySelector('[data-week]');
  const out = (k) => document.querySelectorAll(`[data-out="${k}"]`);
  const result = document.querySelector('[data-result]');
  const bar = document.querySelector('.card-bar i');
  const ORDER = ['', 'yes', 'partial', 'no'];
  const WORD = { '': 'not logged', yes: 'yes', partial: 'partial', no: 'no' };
  const MARK = { '': '', yes: '✓', partial: '½', no: '' };
  const names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const today = new Date();
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today); d.setDate(today.getDate() - i);
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'day';
    b.dataset.v = '';
    const label = i === 0 ? 'Today' : names[d.getDay()];
    b.innerHTML = `<span class="day-letter">${names[d.getDay()][0]}</span><span class="day-dot" aria-hidden="true"></span>`;
    b.setAttribute('aria-label', `${label}: not logged`);
    b.addEventListener('click', () => {
      b.dataset.v = ORDER[(ORDER.indexOf(b.dataset.v) + 1) % ORDER.length];
      b.querySelector('.day-dot').textContent = MARK[b.dataset.v];
      b.setAttribute('aria-label', `${label}: ${WORD[b.dataset.v]}`);
      update();
    });
    week.appendChild(b);
    days.push(b);
  }

  function update() {
    const v = days.map((b) => b.dataset.v);
    const logged = v.filter(Boolean).length;
    let streak = 0;
    for (let i = v.length - 1; i >= 0 && v[i]; i--) streak++;
    const yes = v.filter((x) => x === 'yes').length;
    out('logged').forEach((e) => (e.textContent = logged));
    out('streak').forEach((e) => (e.textContent = streak));
    out('rate').forEach((e) => (e.textContent = Math.round((logged / 7) * 100) + '%'));
    bar.style.transform = `scaleX(${(7 / 45).toFixed(3)})`;
    if (!logged) {
      result.textContent = 'Your week is empty. Tap a day.';
    } else if (logged < 7) {
      result.textContent = `${logged} of 7 mornings logged${yes ? `, yes on ${yes}` : ''}. Keep going: the app reminds you each morning.`;
    } else {
      result.innerHTML = `A full week${yes ? `, yes on ${yes} of 7` : ''}. The real program runs 45 days, and patterns start showing after about a week. <a href="https://apps.apple.com/app/id6843004787">Get it free</a>`;
    }
  }
  update();
})();
