/* Hue & Cry — fictional hair color studio demo */
(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const img = (id, w = 1000, h = 1250) =>
    `https://images.unsplash.com/photo-${id}?w=${w}&h=${h}&q=72&auto=format&fit=crop`;

  /* ---------- Header: solid on scroll, mobile menu ---------- */
  const head = document.querySelector('[data-head]');
  const onScroll = () => head.classList.toggle('is-solid', window.scrollY > 40);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  const toggle = document.querySelector('[data-nav-toggle]');
  const list = document.querySelector('[data-nav-list]');
  const setMenu = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    list.classList.toggle('is-open', open);
    toggle.textContent = open ? 'Close' : 'Menu';
  };
  toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  list.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') { setMenu(false); toggle.focus(); }
  });
  document.addEventListener('click', (e) => {
    if (toggle.getAttribute('aria-expanded') === 'true' && !e.target.closest('.nav')) setMenu(false);
  });

  /* ---------- Hero slider ---------- */
  const hero = document.querySelector('.hero');
  const slides = [...hero.querySelectorAll('.hero-slide')];
  const dots = [...hero.querySelectorAll('[data-hero-dots] button')];
  const label = hero.querySelector('[data-hero-label]');
  const pauseBtn = hero.querySelector('[data-hero-pause]');
  const nowEl = hero.querySelector('[data-hero-now]');
  let userNav = false;
  const DURATION = 6000;
  hero.style.setProperty('--hero-ms', DURATION + 'ms');
  let current = 0;
  let timer = null;
  let startedAt = 0;
  let remaining = DURATION;
  let paused = reduceMotion;

  const go = (next) => {
    if (next === current) return;
    const prev = slides[current];
    prev.classList.remove('is-active');
    prev.classList.add('is-leaving');
    prev.setAttribute('aria-hidden', 'true');
    setTimeout(() => prev.classList.remove('is-leaving'), reduceMotion ? 0 : 950);

    const slide = slides[next];
    const pic = slide.querySelector('img');
    if (pic.loading === 'lazy') pic.loading = 'eager';
    slide.classList.add('is-active');
    slide.removeAttribute('aria-hidden');

    dots.forEach((d, i) => {
      d.classList.toggle('is-done', i < next);
      if (i === next) d.setAttribute('aria-current', 'true');
      else d.removeAttribute('aria-current');
    });
    // restart the progress animation on the new dot
    const bar = dots[next].querySelector('span');
    bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = '';

    nowEl.setAttribute('aria-live', paused || userNav ? 'polite' : 'off');
    label.textContent = slide.dataset.shade;
    userNav = false;
    hero.style.setProperty('--tone', getComputedStyle(slide).getPropertyValue('--tone'));
    current = next;
    remaining = DURATION;
    schedule();
  };

  const schedule = () => {
    clearTimeout(timer);
    if (paused) return;
    startedAt = performance.now();
    timer = setTimeout(() => go((current + 1) % slides.length), remaining);
  };

  const setPaused = (p) => {
    paused = p;
    hero.classList.toggle('is-paused', p);
    pauseBtn.textContent = p ? 'Play' : 'Pause';
    if (p) {
      clearTimeout(timer);
      remaining = Math.max(0, remaining - (performance.now() - startedAt));
    } else {
      schedule();
    }
  };

  dots.forEach((d, i) => d.addEventListener('click', () => { userNav = true; go(i); }));
  pauseBtn.addEventListener('click', () => setPaused(!paused));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && !paused) { setPaused(true); hero.dataset.autoPaused = '1'; }
    else if (!document.hidden && hero.dataset.autoPaused) { delete hero.dataset.autoPaused; setPaused(false); }
  });
  hero.style.setProperty('--tone', getComputedStyle(slides[0]).getPropertyValue('--tone'));
  if (reduceMotion) setPaused(true); else schedule();

  /* ---------- Before / after ---------- */
  const compare = document.querySelector('[data-compare]');
  const range = compare.querySelector('[data-compare-range]');
  const setPos = (v) => {
    const clamped = Math.min(100, Math.max(0, v));
    compare.style.setProperty('--pos', clamped + '%');
    range.value = String(Math.round(clamped));
    range.setAttribute('aria-valuetext', `Before covers ${Math.round(clamped)}%`);
  };
  range.addEventListener('input', () => setPos(Number(range.value)));
  let dragging = false;
  const fromPointer = (e) => {
    const r = compare.getBoundingClientRect();
    setPos(((e.clientX - r.left) / r.width) * 100);
  };
  range.addEventListener('pointerdown', (e) => {
    if (dragging) return; // ignore extra touch points
    dragging = true;
    compare.classList.add('is-dragging');
    range.setPointerCapture(e.pointerId);
    fromPointer(e);
  });
  range.addEventListener('pointermove', (e) => { if (dragging) fromPointer(e); });
  const end = () => { dragging = false; compare.classList.remove('is-dragging'); };
  range.addEventListener('pointerup', end);
  range.addEventListener('pointercancel', end);
  setPos(50);

  /* ---------- Shade explorer ---------- */
  const families = [
    {
      name: 'Blonde',
      tones: [
        { name: 'Honey blonde', root: '#6b4a2e', mid: '#c48d4c', end: '#e2b36f', photo: '1500917293891-ef795e70e1f6',
          alt: 'Long curly honey blonde hair', desc: 'Warm gold with a soft root. Grows out gently, so it suits people who don’t want monthly visits.',
          upkeep: 'Every 10–12 weeks', time: '3–4 hours', price: '$240' },
        { name: 'Buttery blonde', root: '#8a6a45', mid: '#d6b27a', end: '#efd7a6', photo: '1508214751196-bcfd4ca60f91',
          alt: 'Shoulder-length buttery blonde hair in sunlight', desc: 'Creamy, bright and not brassy. Needs a purple shampoo once a week and a gloss between visits.',
          upkeep: 'Every 8–10 weeks', time: '3 hours', price: '$210' },
        { name: 'Bronde', root: '#4a3122', mid: '#8a6440', end: '#c19a6b', photo: '1524504388940-b1c1722653e1',
          alt: 'Long bronde hair with a lived-in root', desc: 'Half brunette, half blonde. The easiest way to go lighter if you’re starting dark.',
          upkeep: 'Every 12–16 weeks', time: '3–3.5 hours', price: '$240' },
        { name: 'Platinum', root: '#b8ab98', mid: '#e3dccf', end: '#f3efe6', photo: null,
          alt: '', desc: 'The highest upkeep shade we do. Usually two sessions, with a bond builder each time.',
          upkeep: 'Every 4–6 weeks', time: '2 sessions', price: '$320' },
      ],
    },
    {
      name: 'Copper and red',
      tones: [
        { name: 'True copper', root: '#7a2e12', mid: '#b84a1d', end: '#d9682c', photo: '1526510747491-58f928ec870f',
          alt: 'Copper red hair past the shoulders', desc: 'Bright orange-red that reads as natural in daylight. Fades toward gold, so a copper gloss every six weeks keeps it vivid.',
          upkeep: 'Every 6–8 weeks', time: '2–2.5 hours', price: '$170' },
        { name: 'Auburn', root: '#4a1d12', mid: '#7a3020', end: '#9c4a2e', photo: '1529626455594-4ff0802cfb7e',
          alt: 'Auburn hair with face-framing layers', desc: 'Brown with a red glow. A good first step into red for darker hair.',
          upkeep: 'Every 8 weeks', time: '2 hours', price: '$150' },
        { name: 'Strawberry blonde', root: '#9a5a36', mid: '#d08a5c', end: '#e8b48a', photo: null,
          alt: '', desc: 'Peach and gold together. Lighter hair can often get there without bleach.',
          upkeep: 'Every 6–8 weeks', time: '2.5 hours', price: '$190' },
      ],
    },
    {
      name: 'Brunette',
      tones: [
        { name: 'Chestnut', root: '#2e1a12', mid: '#5c3420', end: '#7a4a2c', photo: '1576828831022-ca41d3905fb7',
          alt: 'A short chestnut bob', desc: 'Rich, warm brown with shine. Covers grey well and fades slowly.',
          upkeep: 'Every 6–8 weeks', time: '90 minutes', price: '$120' },
        { name: 'Mocha balayage', root: '#2a1a14', mid: '#5a3a28', end: '#a17550', photo: '1522337360788-8b13dee7a37e',
          alt: 'The back of brown hair with caramel balayage', desc: 'Dark root, caramel ends. The shade in our before-and-after above.',
          upkeep: 'Every 12–16 weeks', time: '3 hours', price: '$240' },
        { name: 'Espresso gloss', root: '#1a100c', mid: '#2e1c14', end: '#3e281c', photo: '1488426862026-3ee34a7d66df',
          alt: 'Dark espresso brown hair worn up', desc: 'A demi-permanent gloss that adds depth and shine without commitment.',
          upkeep: 'Every 6 weeks', time: '1 hour', price: '$85' },
      ],
    },
    {
      name: 'Vivid',
      tones: [
        { name: 'Lavender', root: '#6a5a8a', mid: '#a593c8', end: '#cbbde3', photo: '1492106087820-71f1a00d2b11',
          alt: 'Long wavy lavender hair', desc: 'Soft pastel purple. Needs hair lifted to pale yellow first, and fades in four to six weeks.',
          upkeep: 'Every 4–6 weeks', time: '4–5 hours', price: '$280' },
        { name: 'Rainbow melt', root: '#4b2d9a', mid: '#3b7fd6', end: '#e8c23c', photo: '1554519515-242161756769',
          alt: 'Hair in purple, blue and rainbow tones', desc: 'Several vivids blended root to end. Fully custom, so we always price it at the consultation.',
          upkeep: 'Every 4–6 weeks', time: '5–6 hours', price: 'Quoted in person' },
        { name: 'Hot pink', root: '#8a1f4a', mid: '#d6336f', end: '#f27aa4', photo: null,
          alt: '', desc: 'Bold pink that can go over light brown without bleach for a darker, berry result.',
          upkeep: 'Every 4–6 weeks', time: '3–4 hours', price: '$240' },
      ],
    },
  ];

  const tabsEl = document.querySelector('[data-family-tabs]');
  const swatchesEl = document.querySelector('[data-swatches]');
  const stage = document.querySelector('[data-shade-stage]');
  const strand = document.querySelector('[data-strand]');
  const photo = document.querySelector('[data-shade-photo]');
  const nameEl = document.querySelector('[data-shade-name]');
  const descEl = document.querySelector('[data-shade-desc]');
  const upkeepEl = document.querySelector('[data-shade-upkeep]');
  const timeEl = document.querySelector('[data-shade-time]');
  const priceEl = document.querySelector('[data-shade-price]');
  const pickBtn = document.querySelector('[data-shade-pick]');
  const pickedEl = document.querySelector('[data-shade-picked]');
  const goalInput = document.querySelector('[data-brief-goal]');
  let famIdx = 0;
  let toneIdx = 0;

  stage.id = 'shade-panel';
  stage.setAttribute('role', 'tabpanel');

  families.forEach((f, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'tab');
    b.id = `family-tab-${i}`;
    b.textContent = f.name;
    b.setAttribute('aria-controls', 'shade-panel');
    b.addEventListener('click', () => selectFamily(i, true));
    tabsEl.append(b);
  });
  const tabs = [...tabsEl.children];
  tabsEl.addEventListener('keydown', (e) => {
    const keys = { ArrowRight: 1, ArrowLeft: -1 };
    if (e.key in keys) {
      e.preventDefault();
      const n = (famIdx + keys[e.key] + tabs.length) % tabs.length;
      selectFamily(n, false);
      tabs[n].focus();
    } else if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      const n = e.key === 'Home' ? 0 : tabs.length - 1;
      selectFamily(n, false); tabs[n].focus();
    }
  });

  function selectFamily(i, user) {
    famIdx = i;
    tabs.forEach((t, j) => {
      t.setAttribute('aria-selected', String(j === i));
      t.tabIndex = j === i ? 0 : -1;
    });
    stage.setAttribute('aria-labelledby', `family-tab-${i}`);
    swatchesEl.replaceChildren(...families[i].tones.map((t, j) => {
      const s = document.createElement('button');
      s.type = 'button';
      s.className = 'swatch';
      s.setAttribute('role', 'radio');
      s.setAttribute('aria-label', t.name);
      s.style.setProperty('--root', t.root);
      s.style.setProperty('--mid', t.mid);
      s.style.setProperty('--end', t.end);
      s.addEventListener('click', () => selectTone(j));
      return s;
    }));
    selectTone(0, !user);
  }

  swatchesEl.addEventListener('keydown', (e) => {
    const keys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    if (!(e.key in keys)) return;
    e.preventDefault();
    const n = families[famIdx].tones.length;
    const next = (toneIdx + keys[e.key] + n) % n;
    selectTone(next, true);
    swatchesEl.children[next].focus();
  });

  const noPhoto = document.createElement('p');
  noPhoto.className = 'shades-nophoto';
  noPhoto.hidden = true;
  noPhoto.textContent = 'No reference photo for this shade yet. The strand shows the tone.';
  photo.after(noPhoto);

  let swapTimer;
  let swapId = 0;
  function selectTone(j, instant) {
    toneIdx = j;
    const t = families[famIdx].tones[j];
    [...swatchesEl.children].forEach((s, k) => {
      s.setAttribute('aria-checked', String(k === j));
      s.tabIndex = k === j ? 0 : -1;
    });
    strand.style.setProperty('--root', t.root);
    strand.style.setProperty('--mid', t.mid);
    strand.style.setProperty('--end', t.end);
    document.querySelector('.shades').style.setProperty('--tone', t.mid);
    nameEl.textContent = t.name;
    descEl.textContent = t.desc;
    upkeepEl.textContent = t.upkeep;
    timeEl.textContent = t.time;
    priceEl.textContent = t.price;
    pickedEl.textContent = '';

    const id = ++swapId;
    clearTimeout(swapTimer);
    photo.classList.remove('is-swapping');
    if (!t.photo) {
      photo.hidden = true; noPhoto.hidden = false;
      return;
    }
    const src = img(t.photo, 900, 1100);
    const show = () => { photo.src = src; photo.alt = t.alt; photo.hidden = false; noPhoto.hidden = true; };
    if (photo.getAttribute('src') === src || instant || reduceMotion || photo.hidden) { show(); return; }
    photo.classList.add('is-swapping');
    const pre = new Image();
    pre.src = src;
    const swap = () => {
      if (id !== swapId) return;
      swapTimer = setTimeout(() => {
        if (id !== swapId) return;
        show();
        photo.classList.remove('is-swapping');
      }, 160);
    };
    pre.decode ? pre.decode().then(swap, swap) : (pre.onload = swap);
  }

  pickBtn.addEventListener('click', () => {
    const t = families[famIdx].tones[toneIdx];
    goalInput.value = t.name;
    pickedEl.innerHTML = '';
    pickedEl.append(`Added “${t.name}” to your request. `);
    const a = document.createElement('a');
    a.href = '#book';
    a.textContent = 'Go to the form';
    pickedEl.append(a);
  });

  selectFamily(0, false);

  /* ---------- Price estimator ---------- */
  const est = document.querySelector('[data-estimator]');
  const base = {
    roots:      { lo: 85,  hi: 110, mins: 90,  label: 'Root touch-up' },
    gloss:      { lo: 65,  hi: 85,  mins: 60,  label: 'Gloss' },
    partial:    { lo: 140, hi: 175, mins: 150, label: 'Partial highlights' },
    full:       { lo: 185, hi: 230, mins: 180, label: 'Full highlights' },
    balayage:   { lo: 220, hi: 280, mins: 210, label: 'Balayage' },
    copper:     { lo: 150, hi: 190, mins: 140, label: 'All-over copper' },
    vivid:      { lo: 260, hi: 360, mins: 300, label: 'Vivid' },
    correction: { lo: 120, hi: 120, mins: 0,   label: 'Color correction', perHour: true },
  };
  const lengthX = { short: 0.85, shoulder: 1, long: 1.2, xlong: 1.4 };
  const densityX = { fine: 0.9, medium: 1, thick: 1.2 };
  const rangeEl = est.querySelector('[data-est-range]');
  const timeOut = est.querySelector('[data-est-time]');
  const noteOut = est.querySelector('[data-est-note]');
  const round5 = (n) => Math.round(n / 5) * 5;
  const fmtTime = (m) => {
    const h = Math.floor(m / 60), r = m % 60;
    if (!h) return `${r} minutes`;
    return r ? `${h} h ${r} min` : `${h} hour${h > 1 ? 's' : ''}`;
  };
  const update = () => {
    const f = new FormData(est);
    const s = base[f.get('service')];
    const mult = lengthX[f.get('length')] * densityX[f.get('density')];
    const addons = ['bond', 'gloss', 'cut'].reduce((sum, k) => sum + (f.get(k) ? Number(f.get(k)) : 0), 0);
    const addMins = (f.get('bond') ? 15 : 0) + (f.get('gloss') ? 20 : 0) + (f.get('cut') ? 45 : 0);
    if (s.perHour) {
      rangeEl.textContent = `$${s.lo}/hour`;
      timeOut.textContent = 'Usually 2 or more sessions';
      noteOut.textContent = `Starts with a free consultation and strand test.${addons ? ` Add-ons: +$${addons}.` : ''}`;
      return;
    }
    const lo = round5(s.lo * mult) + addons;
    const hi = round5(s.hi * mult) + addons;
    rangeEl.textContent = `$${lo}–$${hi}`;
    timeOut.textContent = `About ${fmtTime(round5(s.mins * Math.sqrt(mult)) + addMins)} in the chair`;
    noteOut.textContent = f.get('service') === 'vivid'
      ? 'Dark hair may need lightening first, which can add a session.'
      : 'Includes toner and a blow-dry.';
  };
  est.addEventListener('change', update);
  est.addEventListener('submit', (e) => e.preventDefault());
  update();

  /* ---------- Carousel ---------- */
  const track = document.querySelector('[data-carousel]');
  const prev = document.querySelector('[data-carousel-prev]');
  const next = document.querySelector('[data-carousel-next]');
  const stepSize = () => {
    const item = track.querySelector('li');
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    return item.getBoundingClientRect().width + gap;
  };
  const updateNav = () => {
    const max = track.scrollWidth - track.clientWidth - 2;
    const atStart = track.scrollLeft <= 2;
    const atEnd = track.scrollLeft >= max;
    if (atStart && document.activeElement === prev) next.focus();
    if (atEnd && document.activeElement === next) prev.focus();
    prev.disabled = atStart;
    next.disabled = atEnd;
  };
  prev.addEventListener('click', () => track.scrollBy({ left: -stepSize(), behavior: reduceMotion ? 'auto' : 'smooth' }));
  next.addEventListener('click', () => track.scrollBy({ left: stepSize(), behavior: reduceMotion ? 'auto' : 'smooth' }));
  track.addEventListener('scroll', updateNav, { passive: true });
  window.addEventListener('resize', updateNav);
  track.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); next.click(); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); prev.click(); }
  });
  updateNav();

  /* ---------- Reviews ---------- */
  const quotes = [...document.querySelectorAll('[data-quotes] .quote')];
  const qBtns = [...document.querySelectorAll('[data-quote-pick] button')];
  qBtns.forEach((b, i) => b.addEventListener('click', () => {
    qBtns.forEach((x, j) => x.setAttribute('aria-pressed', String(i === j)));
    quotes.forEach((q, j) => {
      q.inert = i !== j;
      q.classList.toggle('is-active', i === j);
    });
  }));

  /* ---------- Consultation brief (demo, nothing is sent) ---------- */
  const brief = document.querySelector('[data-brief]');
  const result = brief.querySelector('[data-brief-result]');
  const showError = (input, msg) => {
    input.setAttribute('aria-invalid', 'true');
    let err = input.parentElement.querySelector('.field-error');
    if (!err) {
      err = document.createElement('p');
      err.className = 'field-error';
      err.id = input.id + '-err';
      input.parentElement.append(err);
      input.setAttribute('aria-describedby', err.id);
    }
    err.textContent = msg;
  };
  const clearError = (input) => {
    input.removeAttribute('aria-invalid');
    input.parentElement.querySelector('.field-error')?.remove();
    input.removeAttribute('aria-describedby');
  };
  brief.querySelectorAll('[required]').forEach((i) => i.addEventListener('input', () => clearError(i)));
  brief.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = brief.elements.name;
    const contact = brief.elements.contact;
    let firstBad = null;
    if (!name.value.trim()) { showError(name, 'Add your name so we know who to reply to.'); firstBad ??= name; }
    const c = contact.value.trim();
    const looksOk = /\S+@\S+\.\S+/.test(c) || c.replace(/\D/g, '').length >= 7;
    if (!looksOk) { showError(contact, 'Add an email address or a phone number with at least 7 digits.'); firstBad ??= contact; }
    if (firstBad) { firstBad.focus(); return; }

    const rows = [
      ['Name', name.value.trim()],
      ['Reply to', c],
      ['Hair now', brief.elements.now.value],
      ['Shade', brief.elements.goal.value.trim() || 'Not sure yet'],
      ['Best days', brief.elements.when.value],
    ];
    if (brief.elements.notes.value.trim()) rows.push(['Notes', brief.elements.notes.value.trim()]);
    const h = document.createElement('h3');
    h.textContent = 'Preview of your request (not sent)';
    const p = document.createElement('p');
    p.textContent = 'This is a demo site, so nothing left your browser. On a live site, the studio would reply within one working day.';
    const dl = document.createElement('dl');
    rows.forEach(([k, v]) => {
      const dt = document.createElement('dt'); dt.textContent = k;
      const dd = document.createElement('dd'); dd.textContent = v;
      dl.append(dt, dd);
    });
    result.replaceChildren(h, p, dl);
    result.hidden = false;
    result.focus();
  });
})();
