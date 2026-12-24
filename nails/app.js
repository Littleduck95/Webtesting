(() => {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const SVGNS = 'http://www.w3.org/2000/svg';
  const STORE_KEY = 'tentips-set-v1';

  /* ------------------------------------------------------------------
   * Nail drawing
   * ------------------------------------------------------------------ */
  const COLOURS = {
    cherry: { base: '#d61f3c', name: 'cherry' },
    bubble: { base: '#ff8db0', name: 'bubblegum' },
    butter: { base: '#ffd84a', name: 'butter' },
    milk:   { base: '#efd5c6', name: 'milky nude' },
    sage:   { base: '#9db596', name: 'sage' },
    ink:    { base: '#25171c', name: 'ink' }
  };
  const INK = '#1f1015';
  const PAPER = '#fff0f3';
  const SKIN = '#e9b99c';
  const BARE = '#f2cbbb';

  // Five stylised fingertips: centre x, finger width, top of finger
  const FINGERS = [
    { cx: 78,  w: 70, top: 262 },
    { cx: 168, w: 64, top: 168 },
    { cx: 255, w: 66, top: 136 },
    { cx: 340, w: 62, top: 160 },
    { cx: 424, w: 54, top: 214 }
  ];
  const LENGTH_EXT = { natural: 5, short: 22, medium: 42, long: 64, xl: 90 };

  const mix = (hex, other, t) => {
    const a = parseInt(hex.slice(1), 16), b = parseInt(other.slice(1), 16);
    const ch = (v, s) => (v >> s) & 255;
    const m = s => Math.round(ch(a, s) + (ch(b, s) - ch(a, s)) * t);
    return '#' + ((1 << 24) | (m(16) << 8 << 8) | (m(8) << 8) | m(0)).toString(16).slice(1);
  };
  const r = n => Math.round(n * 10) / 10;

  function geometry(f, lengthKey) {
    const s = f.w / 62;
    const a = f.w * 0.36;                 // half nail width
    const cx = f.cx;
    const yb = f.top + f.w * 0.98;        // cuticle (bottom of nail)
    const ys = f.top + f.w * 0.3;         // where side walls end
    const ext = LENGTH_EXT[lengthKey] * s + a * 0.35;
    const yt = ys - ext;                  // tip
    return { s, a, cx, yb, ys, ext, yt };
  }

  // Every shape uses the same command list so the outline can morph.
  function nailPath(g, shape) {
    const { a, cx, yb, ys, ext, yt } = g;
    let R1, R2, R3, T1;
    switch (shape) {
      case 'square':
        R1 = [cx + a, yt + 5]; R2 = [cx + a, yt + 1.5]; R3 = [cx + a - 1.5, yt]; T1 = [cx + a - 5, yt]; break;
      case 'round':
        R1 = [cx + a, yt + a * 0.85]; R2 = [cx + a, yt + a * 0.2]; R3 = [cx + a * 0.55, yt]; T1 = [cx + 0.5, yt]; break;
      case 'coffin':
        R1 = [cx + a, ys - ext * 0.12]; R2 = [cx + a * 0.62, yt + 4]; R3 = [cx + a * 0.58, yt]; T1 = [cx + a * 0.5, yt]; break;
      case 'stiletto':
        R1 = [cx + a, ys - 1]; R2 = [cx + a * 0.92, yt + ext * 0.42]; R3 = [cx + a * 0.1, yt + ext * 0.05]; T1 = [cx + 0.5, yt]; break;
      case 'almond':
      default:
        R1 = [cx + a, ys - 1]; R2 = [cx + a, yt + ext * 0.38]; R3 = [cx + a * 0.42, yt]; T1 = [cx + 0.5, yt]; break;
    }
    const mirror = p => [2 * cx - p[0], p[1]];
    const P = p => r(p[0]) + ' ' + r(p[1]);
    return [
      'M', P([cx - a, ys]),
      'L', P([cx - a, yb - a * 0.62]),
      'Q', P([cx - a, yb]), P([cx, yb]),
      'Q', P([cx + a, yb]), P([cx + a, yb - a * 0.62]),
      'L', P([cx + a, ys]),
      'L', P(R1),
      'C', P(R2), P(R3), P(T1),
      'L', P(mirror(T1)),
      'C', P(mirror(R3)), P(mirror(R2)), P(mirror(R1)),
      'Z'
    ].join(' ');
  }

  function fingerPath(f) {
    const x = f.cx - f.w / 2, rad = f.w / 2;
    return `M ${x} 470 L ${x} ${f.top + rad} A ${rad} ${rad} 0 0 1 ${x + f.w} ${f.top + rad} L ${x + f.w} 470 Z`;
  }

  function el(name, attrs, parent) {
    const n = document.createElementNS(SVGNS, name);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }

  let uid = 0;
  const canMorph = window.CSS && CSS.supports && CSS.supports('d', 'path("M0 0")');

  function setD(node, d) {
    node.setAttribute('d', d);
    if (canMorph) node.style.d = `path("${d}")`;
  }

  function setupHand(svg) {
    const id = 'h' + (++uid);
    svg.dataset.uid = id;
    const defs = el('defs', {}, svg);
    // glitter pattern
    const pat = el('pattern', { id: id + '-glit', width: 9, height: 9, patternUnits: 'userSpaceOnUse' }, defs);
    el('circle', { cx: 2, cy: 2, r: 1.1, fill: '#fff', opacity: .9 }, pat);
    el('circle', { cx: 6.5, cy: 5, r: .8, fill: '#ffe7a3', opacity: .95 }, pat);
    el('circle', { cx: 3.5, cy: 7.5, r: .6, fill: '#fff', opacity: .7 }, pat);
    const grad = el('linearGradient', { id: id + '-grad', x1: 0, y1: 0, x2: 1, y2: .25 }, defs);
    grad.dataset.role = 'grad';

    const hands = el('g', { class: 'fingers' }, svg);
    svg._nails = FINGERS.map((f, i) => {
      el('path', { d: fingerPath(f), fill: SKIN, stroke: INK, 'stroke-width': 3 }, hands);
      // a little knuckle crease
      el('path', { d: `M ${f.cx - f.w * 0.2} ${f.top + f.w * 1.55} q ${f.w * 0.2} 6 ${f.w * 0.4} 0`, fill: 'none', stroke: mix(SKIN, INK, .35), 'stroke-width': 2.5, 'stroke-linecap': 'round' }, hands);
      const clip = el('clipPath', { id: `${id}-c${i}` }, defs);
      const clipPath = el('path', { class: 'nail-clip-path' }, clip);
      const g = el('g', { class: 'nail' }, svg);
      const fill = el('path', { class: 'nail-shape nail-fill' }, g);
      const art = el('g', { class: 'art-layer', 'clip-path': `url(#${id}-c${i})` }, g);
      const outline = el('path', { class: 'nail-shape', fill: 'none', stroke: INK, 'stroke-width': 3, 'stroke-linejoin': 'round' }, g);
      return { f, clipPath, fill, art, outline };
    });
  }

  function drawHand(svg, set) {
    if (!svg._nails) setupHand(svg);
    const id = svg.dataset.uid;
    const bare = svg.dataset.hand === 'bare';
    const shape = bare ? 'round' : set.shape;
    const length = bare ? 'natural' : set.length;
    const base = bare ? BARE : COLOURS[set.colour].base;
    const finish = bare ? 'bare' : set.finish;
    const art = bare ? 'none' : set.art;
    const artInk = set.colour === 'ink' ? PAPER : INK;
    const artAlt = set.colour === 'butter' ? '#d61f3c' : '#ffd84a';

    // finish gradient
    const grad = svg.querySelector('[data-role="grad"]');
    grad.replaceChildren();
    if (finish === 'chrome') {
      [[0, mix(base, '#000000', .35)], [.28, mix(base, '#ffffff', .75)], [.5, mix(base, '#000000', .1)], [.72, mix(base, '#ffffff', .9)], [1, mix(base, '#000000', .4)]]
        .forEach(([o, c]) => el('stop', { offset: o, 'stop-color': c }, grad));
    } else if (finish === 'cateye') {
      const dark = mix(base, '#000000', .55);
      [[0, dark], [.38, dark], [.5, mix(base, '#ffffff', .55)], [.62, dark], [1, dark]]
        .forEach(([o, c]) => el('stop', { offset: o, 'stop-color': c }, grad));
    }

    svg._nails.forEach(({ f, clipPath, fill, art: artG, outline }, i) => {
      const g = geometry(f, length);
      const d = nailPath(g, shape);
      setD(clipPath, d); setD(fill, d); setD(outline, d);

      let fillValue = base;
      if (finish === 'chrome' || finish === 'cateye') fillValue = `url(#${id}-grad)`;
      fill.setAttribute('fill', fillValue);
      fill.style.fill = fillValue;
      fill.setAttribute('opacity', bare ? .85 : 1);

      const parts = [];
      const { a, cx, yb, ys, ext, yt } = g;
      const box = `x="${cx - a - 4}" y="${yt - 4}" width="${2 * a + 8}" height="${yb - yt + 8}"`;

      if (finish === 'glitter') parts.push(`<rect ${box} fill="url(#${id}-glit)"/>`);
      if (finish === 'matte') parts.push(`<rect ${box} fill="#ffffff" opacity=".08"/>`);

      if (art === 'french') {
        const tipCol = set.colour === 'milk' ? '#ffffff' : (set.colour === 'ink' ? PAPER : '#ffffff');
        const sideY = ys - ext * 0.18;
        const dip = Math.max(a * 0.55, 8);
        parts.push(`<path d="M ${cx - a - 6} ${yt - 8} L ${cx + a + 6} ${yt - 8} L ${cx + a + 6} ${sideY} Q ${cx} ${sideY + dip * 2} ${cx - a - 6} ${sideY} Z" fill="${tipCol}" stroke="${INK}" stroke-width="2"/>`);
      } else if (art === 'dots') {
        const y0 = yb - a * 0.7;
        [-0.45, 0, 0.45].forEach((k, j) => parts.push(`<circle cx="${r(cx + k * a)}" cy="${r(y0 - (j === 1 ? 6 : 0))}" r="${r(2.6 * g.s)}" fill="${artInk}"/>`));
        if (i === 3) parts.push(`<path d="M ${cx} ${yb - a * 1.2} L ${cx} ${yt + 10}" stroke="${artInk}" stroke-width="2.2" stroke-linecap="round"/>`);
      } else if (art === 'accent') {
        if (i === 2) parts.push(daisy(cx, (yb + Math.max(yt, ys - ext * .5)) / 2, a * 0.62, artInk, artAlt));
        if (i === 3) parts.push(heart(cx, (yb + Math.max(yt, ys - ext * .5)) / 2, a * 0.58, set.colour === 'cherry' ? PAPER : '#d61f3c'));
      } else if (art === 'full') {
        const amp = a * 0.35;
        const y1 = (yb + yt) / 2;
        const w = `M ${cx - a - 4} ${y1} q ${a * 0.5} ${-amp * 2} ${a} 0 t ${a} 0 t ${a} 0`;
        parts.push(`<path d="${w}" fill="none" stroke="${artAlt}" stroke-width="${r(5 * g.s)}" stroke-linecap="round"/>`);
        parts.push(`<path d="${w}" transform="translate(0 ${r(a * 0.9)})" fill="none" stroke="${artInk}" stroke-width="${r(2.2 * g.s)}" stroke-linecap="round"/>`);
        parts.push(`<circle cx="${r(cx + a * 0.35)}" cy="${r(yb - a * 0.55)}" r="${r(2.4 * g.s)}" fill="${artInk}"/>`);
        if (ext > 30) parts.push(`<circle cx="${r(cx - a * 0.2)}" cy="${r(yt + ext * 0.32)}" r="${r(3 * g.s)}" fill="${artAlt}" stroke="${artInk}" stroke-width="1.5"/>`);
      }

      // shine: glossy, chrome, glitter and cat-eye; matte and bare get none
      if (!bare && finish !== 'matte') {
        parts.push(`<path d="M ${r(cx - a * 0.55)} ${r(yb - a * 0.9)} L ${r(cx - a * 0.55)} ${r(Math.max(yt + a * 0.9, ys - ext * 0.6))}" stroke="#ffffff" stroke-opacity=".7" stroke-width="${r(4.5 * g.s)}" stroke-linecap="round"/>`);
      }
      if (bare) {
        parts.push(`<path d="M ${cx - a} ${ys + 2} Q ${cx} ${ys + a * 0.8} ${cx + a} ${ys + 2} L ${cx + a + 4} ${yt - 6} L ${cx - a - 4} ${yt - 6} Z" fill="#ffffff" opacity=".55"/>`);
      }
      artG.innerHTML = parts.join('');
    });
  }

  function daisy(cx, cy, rad, ink, centre) {
    const petals = [];
    for (let k = 0; k < 5; k++) {
      const t = (k / 5) * Math.PI * 2 - Math.PI / 2;
      petals.push(`<circle cx="${r(cx + Math.cos(t) * rad * 0.55)}" cy="${r(cy + Math.sin(t) * rad * 0.55)}" r="${r(rad * 0.42)}" fill="#ffffff" stroke="${INK}" stroke-width="1.5"/>`);
    }
    return petals.join('') + `<circle cx="${r(cx)}" cy="${r(cy)}" r="${r(rad * 0.3)}" fill="${centre}" stroke="${INK}" stroke-width="1.5"/>`;
  }
  function heart(cx, cy, s, col) {
    const d = `M ${cx} ${r(cy + s * 0.7)} C ${r(cx - s * 1.2)} ${r(cy - s * 0.1)} ${r(cx - s * 0.5)} ${r(cy - s * 0.95)} ${cx} ${r(cy - s * 0.35)} C ${r(cx + s * 0.5)} ${r(cy - s * 0.95)} ${r(cx + s * 1.2)} ${r(cy - s * 0.1)} ${cx} ${r(cy + s * 0.7)} Z`;
    return `<path d="${d}" fill="${col}" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/>`;
  }

  /* ------------------------------------------------------------------
   * Builder state, price and time
   * ------------------------------------------------------------------ */
  const form = document.getElementById('builder');
  const priceEl = document.getElementById('price');
  const minsEl = document.getElementById('mins');
  const totalBox = document.getElementById('build-total');
  const hands = [...document.querySelectorAll('svg[data-hand]')];
  const summaryShort = document.querySelectorAll('[data-summary-short]');

  // form.elements.length is the element count, so look fields up by name
  const field = name => form.querySelector(`[name="${name}"]`);

  const DEFAULTS = { shape: 'almond', length: 'medium', finish: 'gloss', art: 'none', colour: 'cherry', removal: false, repair: false };

  function readState() {
    const fd = new FormData(form);
    return {
      shape: fd.get('shape'), length: fd.get('length'), finish: fd.get('finish'), art: fd.get('art'),
      colour: fd.get('colour') || 'cherry',
      removal: field('removal').checked, repair: field('repair').checked
    };
  }

  function applyState(s) {
    for (const k of ['shape', 'length', 'finish', 'art']) {
      const sel = field(k);
      if ([...sel.options].some(o => o.value === s[k])) sel.value = s[k];
    }
    const radio = form.querySelector(`input[name="colour"][value="${s.colour}"]`);
    if (radio) radio.checked = true;
    field('removal').checked = !!s.removal;
    field('repair').checked = !!s.repair;
  }

  const optData = (name) => {
    const o = field(name).selectedOptions[0];
    return { price: +(o.dataset.price || 0), mins: +(o.dataset.mins || 0), label: o.textContent.replace(/\s*\(.*\)\s*$/, '') };
  };

  function quote() {
    const parts = ['length', 'shape', 'finish', 'art'].map(optData);
    let price = parts.reduce((t, p) => t + p.price, 0);
    let mins = parts.reduce((t, p) => t + p.mins, 0);
    for (const n of ['removal', 'repair']) {
      const c = field(n);
      if (c.checked) { price += +c.dataset.price; mins += +c.dataset.mins; }
    }
    return { price, mins };
  }

  const fmtMins = m => {
    const h = Math.floor(m / 60), mm = m % 60;
    if (!h) return `About ${mm} min`;
    return `About ${h} hr${mm ? ` ${mm} min` : ''}`;
  };

  function describe(s) {
    const len = { natural: 'natural length', short: 'short', medium: 'medium', long: 'long', xl: 'extra long' }[s.length];
    const fin = { gloss: 'glossy', matte: 'matte', chrome: 'chrome', cateye: 'cat-eye', glitter: 'glitter' }[s.finish];
    const art = { none: '', french: 'French tips', dots: 'dots and lines', accent: 'two painted accents', full: 'full-set art' }[s.art];
    const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
    const short = [cap(s.shape), len, fin, COLOURS[s.colour].name].join(', ');
    return { short, long: short + (art ? `, ${art}` : '') };
  }

  const priceLive = document.getElementById('price-live');
  let liveTimer = 0;
  const setLine = (d, q) => `${d.long}. Estimated $${q.price}, ${fmtMins(q.mins).toLowerCase()}.`;
  const bookSet = document.getElementById('book-set');
  const bookSetText = document.getElementById('book-set-text');

  let shownPrice = null;
  let rollFrame = 0;
  function rollTo(target) {
    cancelAnimationFrame(rollFrame);
    if (shownPrice === null || reduceMotion.matches) {
      shownPrice = target; priceEl.textContent = target; return;
    }
    const from = shownPrice, start = performance.now(), dur = 320;
    const step = now => {
      const t = Math.min(1, (now - start) / dur);
      const e = 1 - Math.pow(1 - t, 3);
      shownPrice = Math.round(from + (target - from) * e);
      priceEl.textContent = shownPrice;
      if (t < 1) rollFrame = requestAnimationFrame(step);
    };
    rollFrame = requestAnimationFrame(step);
    totalBox.classList.remove('bump'); void totalBox.offsetWidth; totalBox.classList.add('bump');
  }

  function update(save = true) {
    const s = readState();
    const q = quote();
    hands.forEach(svg => drawHand(svg, s));
    rollTo(q.price);
    minsEl.textContent = fmtMins(q.mins);
    const d = describe(s);
    summaryShort.forEach(n => (n.textContent = d.short));
    clearTimeout(liveTimer);
    if (save) liveTimer = setTimeout(() => { priceLive.textContent = `Estimated total $${q.price}, ${fmtMins(q.mins).toLowerCase()}.`; }, 450);
    if (bookSetText && !bookSet.hidden) bookSetText.textContent = setLine(d, q);
    if (save) { try { localStorage.setItem(STORE_KEY, JSON.stringify(s)); } catch (e) { /* private mode */ } }
    return { s, q, d };
  }

  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
    if (saved && typeof saved === 'object') applyState({ ...DEFAULTS, ...saved });
  } catch (e) { /* ignore */ }

  form.addEventListener('change', () => update());
  form.addEventListener('reset', () => {
    // let the browser restore the defaults first
    requestAnimationFrame(() => { applyState(DEFAULTS); update(); });
  });
  update(false);

  /* ------------------------------------------------------------------
   * Send set to booking
   * ------------------------------------------------------------------ */
  document.getElementById('send-to-book').addEventListener('click', () => {
    const { q, d } = update();
    bookSetText.textContent = setLine(d, q);
    bookSet.hidden = false;
    bookSet.classList.remove('is-new'); void bookSet.offsetWidth; bookSet.classList.add('is-new');
    const target = document.getElementById('book');
    target.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' });
    setTimeout(() => document.getElementById('bf-name').focus({ preventScroll: true }), reduceMotion.matches ? 0 : 500);
  });
  document.getElementById('book-set-clear').addEventListener('click', () => {
    bookSet.hidden = true; bookSetText.textContent = '';
    document.getElementById('bf-name').focus();
  });

  /* ------------------------------------------------------------------
   * Booking form (sample, nothing is sent)
   * ------------------------------------------------------------------ */
  const bookForm = document.getElementById('book-form');
  const result = document.getElementById('book-result');
  const check = (input, errId) => {
    const ok = input.value.trim().length > 0;
    input.setAttribute('aria-invalid', ok ? 'false' : 'true');
    const err = document.getElementById(errId);
    err.hidden = ok;
    if (ok) input.removeAttribute('aria-describedby'); else input.setAttribute('aria-describedby', errId);
    return ok;
  };
  bookForm.addEventListener('submit', e => {
    e.preventDefault();
    const name = document.getElementById('bf-name');
    const contact = document.getElementById('bf-contact');
    const okName = check(name, 'bf-name-err');
    const okContact = check(contact, 'bf-contact-err');
    if (!okName || !okContact) { (okName ? contact : name).focus(); result.hidden = true; return; }
    const fd = new FormData(bookForm);
    const lines = [
      `From: ${fd.get('name').trim()} (${fd.get('contact').trim()})`,
      `When: ${fd.get('day')}, ${fd.get('time').toLowerCase()}`,
      bookSet.hidden ? 'Set: not chosen yet' : `Set: ${bookSetText.textContent}`,
      fd.get('notes').trim() ? `Notes: ${fd.get('notes').trim()}` : null
    ].filter(Boolean);
    result.innerHTML = '<h3>Not sent. This is a sample site.</h3><p>Here is the request as the studio would receive it:</p><pre></pre>';
    result.querySelector('pre').textContent = lines.join('\n');
    result.hidden = false;
    result.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'nearest' });
  });
  ['bf-name', 'bf-contact'].forEach(id => {
    const input = document.getElementById(id);
    input.addEventListener('input', () => { if (input.getAttribute('aria-invalid') === 'true') check(input, id + '-err'); });
  });

  /* ------------------------------------------------------------------
   * Seam slider
   * ------------------------------------------------------------------ */
  const stage = document.getElementById('seam-stage');
  const range = document.getElementById('seam-range');
  let introRunning = false;
  const setPos = v => {
    stage.style.setProperty('--pos', Math.min(97, Math.max(3, v)) + '%');
    range.setAttribute('aria-valuetext', `${Math.round(100 - v)}% of the set showing`);
  };
  range.addEventListener('input', () => { introRunning = false; setPos(range.value); });
  range.addEventListener('pointerdown', () => { introRunning = false; stage.classList.add('is-dragging'); });
  window.addEventListener('pointerup', () => stage.classList.remove('is-dragging'));
  setPos(range.value);

  // A short sweep once the hero is seen, so people notice it moves.
  if (!reduceMotion.matches && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      if (!entries[0].isIntersecting) return;
      io.disconnect();
      introRunning = true;
      const keys = [[0, 52], [550, 78], [1250, 30], [1900, 52]];
      const start = performance.now();
      const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
      const tick = now => {
        if (!introRunning) return;
        const el = now - start;
        let i = 0; while (i < keys.length - 2 && el > keys[i + 1][0]) i++;
        const [t0, v0] = keys[i], [t1, v1] = keys[i + 1];
        const t = Math.min(1, (el - t0) / (t1 - t0));
        const v = v0 + (v1 - v0) * ease(t);
        setPos(v); range.value = Math.round(v);
        if (el < keys[keys.length - 1][0]) requestAnimationFrame(tick); else introRunning = false;
      };
      setTimeout(() => requestAnimationFrame(tick), 500);
    }, { threshold: .6 });
    io.observe(stage);
  }

  /* ------------------------------------------------------------------
   * Gallery filter + lightbox
   * ------------------------------------------------------------------ */
  const chips = [...document.querySelectorAll('.chip')];
  const tiles = [...document.querySelectorAll('.tile')];
  const empty = document.getElementById('gallery-empty');
  chips.forEach(chip => chip.addEventListener('click', () => {
    const f = chip.dataset.filter;
    chips.forEach(c => c.setAttribute('aria-pressed', String(c === chip)));
    let shown = 0;
    tiles.forEach(t => {
      const match = f === 'all' || t.dataset.tags.split(' ').includes(f);
      const was = !t.hidden;
      t.hidden = !match;
      if (match) { shown++; if (!was) { t.classList.remove('is-entering'); void t.offsetWidth; t.classList.add('is-entering'); } }
    });
    empty.hidden = shown > 0;
    document.getElementById('gallery-count').textContent = `Showing ${shown} set${shown === 1 ? '' : 's'}`;
  }));

  const lb = document.getElementById('lightbox');
  const lbImg = document.getElementById('lb-img');
  const lbCap = document.getElementById('lb-cap');
  let lbIndex = 0, lbOpener = null;
  const visibleTiles = () => tiles.filter(t => !t.hidden);
  function showLb(i) {
    const list = visibleTiles();
    lbIndex = (i + list.length) % list.length;
    const btn = list[lbIndex].querySelector('.tile-btn');
    const img = btn.querySelector('img');
    if (lbImg.getAttribute('src') !== btn.dataset.full) {
      lbImg.style.opacity = '0';
      lbImg.onload = () => { lbImg.style.opacity = ''; };
      lbImg.src = btn.dataset.full;
    }
    lbImg.alt = img.alt;
    lbCap.textContent = `${btn.querySelector('.tile-cap').textContent} · ${lbIndex + 1} of ${list.length}`;
  }
  tiles.forEach(t => t.querySelector('.tile-btn').addEventListener('click', e => {
    lbOpener = e.currentTarget;
    showLb(visibleTiles().indexOf(t));
    lb.showModal();
  }));
  document.getElementById('lb-prev').addEventListener('click', () => showLb(lbIndex - 1));
  document.getElementById('lb-next').addEventListener('click', () => showLb(lbIndex + 1));
  document.getElementById('lb-close').addEventListener('click', () => lb.close());
  lb.addEventListener('click', e => { if (e.target === lb || e.target.classList.contains('lb-inner')) lb.close(); });
  lb.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); showLb(lbIndex - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); showLb(lbIndex + 1); }
  });
  lb.addEventListener('close', () => { if (lbOpener) lbOpener.focus(); });

  /* ------------------------------------------------------------------
   * Reviews carousel
   * ------------------------------------------------------------------ */
  const track = document.getElementById('rev-track');
  const prev = document.getElementById('rev-prev');
  const next = document.getElementById('rev-next');
  const stepSize = () => {
    const card = track.querySelector('.rev');
    return card ? card.getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap || 16) : 300;
  };
  // aria-disabled (not disabled) so keyboard focus stays on the button at the ends
  const syncRev = () => {
    prev.setAttribute('aria-disabled', String(track.scrollLeft <= 4));
    next.setAttribute('aria-disabled', String(track.scrollLeft + track.clientWidth >= track.scrollWidth - 4));
  };
  const scrollRev = (btn, dir) => {
    if (btn.getAttribute('aria-disabled') === 'true') return;
    track.scrollBy({ left: dir * stepSize(), behavior: reduceMotion.matches ? 'auto' : 'smooth' });
  };
  prev.addEventListener('click', () => scrollRev(prev, -1));
  next.addEventListener('click', () => scrollRev(next, 1));
  track.addEventListener('scroll', syncRev, { passive: true });
  window.addEventListener('resize', syncRev);
  syncRev();

  /* ------------------------------------------------------------------
   * Header border on scroll
   * ------------------------------------------------------------------ */
  const menuBtn = document.getElementById('menu-btn');
  const nav = document.getElementById('site-nav');
  const setMenu = open => { menuBtn.setAttribute('aria-expanded', String(open)); nav.classList.toggle('is-open', open); };
  menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); menuBtn.focus(); } });
  document.addEventListener('click', e => { if (!e.target.closest('.top')) setMenu(false); });

  const top = document.querySelector('.top');
  const onScroll = () => top.classList.toggle('is-scrolled', window.scrollY > 8);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
})();
