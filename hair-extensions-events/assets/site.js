// Marlow Vale Hair — demo interactions
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------------- Lookbook filter + reel ---------------- */
  const reel = $('#reel');
  if (reel) {
    const looks = $$('.look', reel);
    const chips = $$('.chip');
    const [prev, next] = $$('.arrow');
    const status = $('.reel-status');
    const matches = (look, f) => f === 'all' || look.dataset.tags.split(' ').includes(f);

    chips.forEach(chip => {
      const n = looks.filter(l => matches(l, chip.dataset.filter)).length;
      chip.querySelector('.count').textContent = n;
    });

    const updateArrows = () => {
      const max = reel.scrollWidth - reel.clientWidth - 2;
      prev.setAttribute('aria-disabled', String(reel.scrollLeft <= 2));
      next.setAttribute('aria-disabled', String(reel.scrollLeft >= max));
    };

    const apply = (filter) => {
      let shown = 0;
      looks.forEach(look => {
        const on = matches(look, filter);
        const was = !look.hidden;
        look.hidden = !on;
        if (on) {
          shown++;
          if (!was && !reduce.matches) {
            look.classList.add('is-entering');
            requestAnimationFrame(() => requestAnimationFrame(() => look.classList.remove('is-entering')));
          }
        }
      });
      reel.scrollTo({ left: 0, behavior: 'instant' });
      const label = $(`.chip[data-filter="${filter}"]`).firstChild.textContent.trim();
      status.textContent = filter === 'all'
        ? `Showing all ${shown} looks`
        : `${shown} looks: ${label}`;
      updateArrows();
    };

    chips.forEach(chip => chip.addEventListener('click', () => {
      chips.forEach(c => c.setAttribute('aria-pressed', String(c === chip)));
      apply(chip.dataset.filter);
    }));

    [prev, next].forEach(btn => btn.addEventListener('click', () => {
      if (btn.getAttribute('aria-disabled') === 'true') return;
      const card = looks.find(l => !l.hidden);
      const step = card ? card.getBoundingClientRect().width + parseFloat(getComputedStyle(reel).columnGap || 16) : reel.clientWidth * .8;
      const per = Math.max(1, Math.floor(reel.clientWidth / step));
      reel.scrollBy({ left: Number(btn.dataset.dir) * step * per, behavior: reduce.matches ? 'instant' : 'smooth' });
    }));

    let raf;
    reel.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(updateArrows); }, { passive: true });
    addEventListener('resize', updateArrows);
    apply('all');
  }

  /* ---------------- Extensions builder ---------------- */
  const form = $('#builder-form');
  const plan = { text: '' };
  if (form) {
    const LABOR = { tape: 225, ktip: 450, weft: 375, clip: 95 };
    const NAMES = { tape: 'Tape-in', ktip: 'K-tip', weft: 'Hand-tied weft', clip: 'Clip-in set' };
    const RATE = { 14: 2.6, 16: 2.9, 18: 3.3, 20: 3.7, 22: 4.2, 24: 4.8, 26: 5.5 };
    const HELP = { 14: 'Ends land at your collarbone.', 16: 'Ends land just past your shoulders.', 18: 'Ends land at your bra strap.', 20: 'Ends land at your mid-back.', 22: 'Ends land at your lower back.', 24: 'Ends land at your waist.', 26: 'Ends land past your waist.' };
    const LAND = { 14: 'collarbone', 16: 'just past the shoulders', 18: 'bra strap', 20: 'mid-back', 22: 'lower back', 24: 'waist', 26: 'past the waist' };
    const Y = { 14: 150, 16: 178, 18: 206, 20: 240, 22: 278, 24: 318, 26: 356 };
    const hairPath = y => `M154 62 C166 96 174 124 176 156 L172 ${y - 12} Q160 ${y + 8} 146 ${y - 2} Q133 ${y + 12} 120 ${y} Q107 ${y + 12} 94 ${y - 2} Q80 ${y + 8} 68 ${y - 12} L64 156 C66 124 74 96 86 62 Z`;
    const UPKEEP = { tape: 'Every 6–8 weeks', ktip: 'Every 10–12 weeks', weft: 'Every 6–8 weeks', clip: 'None, you clip in yourself' };
    const LIFE = { tape: '6–12 months', ktip: '6–9 months', weft: '9–12 months', clip: '1–2 years' };

    const length = $('#length');
    const live = $('#builder-live'), miniPrice = $('#mini-price'), miniLen = $('#mini-len');
    let liveTimer;
    const out = { price: $('#price'), time: $('#time'), upkeep: $('#upkeep'), life: $('#life'), land: $('#land'), lengthOut: $('#length-out'), help: $('#length-help') };
    const hairEl = $('#hair-path'), marker = $('#marker'), markerLabel = $('#marker-label');
    let shownPrice = 0, anim;

    const hrs = m => {
      const h = Math.floor(m / 60), mm = m % 60;
      return h ? `${h} hr${mm ? ` ${mm} min` : ''}` : `${mm} min`;
    };
    const money = n => '$' + Math.round(n).toLocaleString('en-US');

    const tween = to => {
      cancelAnimationFrame(anim);
      if (reduce.matches || !shownPrice) { shownPrice = to; out.price.textContent = money(to); return; }
      const from = shownPrice, t0 = performance.now(), d = 300;
      const tick = now => {
        const p = Math.min(1, (now - t0) / d), e = 1 - Math.pow(1 - p, 3);
        shownPrice = from + (to - from) * e;
        out.price.textContent = money(shownPrice);
        if (p < 1) anim = requestAnimationFrame(tick);
      };
      anim = requestAnimationFrame(tick);
    };

    const update = () => {
      const data = new FormData(form);
      const method = data.get('method');
      const len = Number(length.value);
      const grams = Number(data.get('grams'));
      const hair = RATE[len] * grams;
      const price = Math.round((LABOR[method] + hair) / 5) * 5;
      const extra = Math.max(0, grams - 75) / 50;
      const minutes = { tape: 75 + extra * 20, ktip: 180 + extra * 45, weft: 120 + extra * 30, clip: 45 }[method];

      tween(price);
      out.time.textContent = hrs(Math.round(minutes / 5) * 5);
      out.upkeep.textContent = UPKEEP[method];
      out.life.textContent = LIFE[method];
      out.land.textContent = LAND[len];
      out.lengthOut.textContent = `${len}″`;
      length.setAttribute('aria-valuetext', `${len} inches, ${LAND[len]}`);
      length.style.setProperty('--pct', ((len - 14) / 12 * 100) + '%');

      hairEl.setAttribute('d', hairPath(Y[len]));
      hairEl.style.d = `path("${hairPath(Y[len])}")`;
      marker.style.transform = `translateY(${Y[len]}px)`;
      markerLabel.style.transform = `translateY(${Y[len]}px)`;
      markerLabel.textContent = `${len}″`;

      out.help.textContent = len >= 24 && grams < 125
        ? 'At 24″ and longer, 75 g can look thin at the ends. Most clients choose Fuller.'
        : method === 'ktip' && len >= 24
          ? 'Long K-tip installs are split over two visits for comfort.'
          : HELP[len];

      plan.text = `${NAMES[method]}, ${len}″, ${grams} g. Estimate ${money(price)}.`;
      miniPrice.textContent = money(price);
      miniLen.textContent = `${len}″ · ${NAMES[method]}`;
      clearTimeout(liveTimer);
      liveTimer = setTimeout(() => { live.textContent = `Estimate ${money(price)}, ${len} inches, ${hrs(Math.round(minutes / 5) * 5)} in the chair.`; }, 600);
    };

    form.addEventListener('input', update);
    form.addEventListener('submit', e => e.preventDefault());
    update();

    let lastFilled = '';
    $('#builder-book')?.addEventListener('click', e => {
      const service = $('#service'), notes = $('#notes'), name = $('#book-form input[name=name]');
      if (service) service.value = 'Extensions';
      if (notes && (!notes.value.trim() || notes.value === lastFilled)) {
        lastFilled = `Plan from the site: ${plan.text}`;
        notes.value = lastFilled;
      }
      if (name) {
        e.preventDefault();
        $('#book').scrollIntoView({ behavior: reduce.matches ? 'instant' : 'smooth', block: 'start' });
        name.focus({ preventScroll: true });
        history.replaceState(null, '', '#book');
      }
    });
  }

  /* ---------------- Steps highlight ---------------- */
  const steps = $$('.steps li');
  if (steps.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => { if (en.isIntersecting) { steps.forEach(s => s.classList.toggle('is-current', s === en.target)); } });
    }, { rootMargin: '-45% 0px -45% 0px' });
    steps.forEach(s => io.observe(s));
    steps[0].classList.add('is-current');
  }

  /* ---------------- Wedding morning planner ---------------- */
  const pForm = $('#planner-form');
  if (pForm) {
    const ready = $('#ready'), partyOut = $('#party'), second = $('#second'), clipins = $('#clipins');
    const startEl = $('#start-time'), note = $('#start-note'), list = $('#timeline');
    const [minus, plus] = $$('.stepper button', pForm);
    let party = 4;
    const SETUP = 20, PARTY = 45, BUFFER = 15, TOUCH = 15;

    const miniStart = $('#mini-start');
    let prevKeys = new Set();
    const fmt = mins => {
      mins = ((mins % 1440) + 1440) % 1440;
      let h = Math.floor(mins / 60), m = mins % 60;
      const ap = h >= 12 ? 'PM' : 'AM';
      h = h % 12 || 12;
      return `${h}:${String(m).padStart(2, '0')} ${ap}`;
    };

    const render = () => {
      partyOut.textContent = party;
      minus.setAttribute('aria-disabled', String(party <= 0));
      plus.setAttribute('aria-disabled', String(party >= 10));
      if (!ready.value) {
        startEl.textContent = 'pick a time';
        miniStart.textContent = '—';
        note.textContent = 'Choose when everyone needs to be ready.';
        list.innerHTML = '';
        prevKeys = new Set();
        return;
      }
      const [hh, mm] = ready.value.split(':').map(Number);
      const R = hh * 60 + mm;
      const bride = 75 + (clipins.checked ? 15 : 0);
      const touchStart = R - BUFFER - TOUCH;
      const brideStart = touchStart - bride;
      const rows = [];
      const lanes = second.checked ? [brideStart, touchStart] : [brideStart];
      const laneName = ['Stylist 1', 'Stylist 2'];
      const partyRows = [];
      for (let i = 0; i < party; i++) {
        let li = 0;
        lanes.forEach((t, k) => { if (t > lanes[li]) li = k; });
        lanes[li] -= PARTY;
        partyRows.push({ t: lanes[li], lane: li, sub: second.checked ? laneName[li] : '' });
      }
      partyRows.sort((a, b) => a.t - b.t || a.lane - b.lane)
        .forEach((r, n) => rows.push({ ...r, who: `Bridal party ${n + 1}` }));
      const first = Math.min(...lanes, brideStart);
      const start = first - SETUP;
      rows.push({ t: start, who: 'Stylists arrive and set up', key: true });
      rows.push({ t: brideStart, who: 'Bride', sub: clipins.checked ? 'with clip-in length' : '', key: true });
      rows.push({ t: touchStart, who: 'Touch-ups for everyone and veil' });
      rows.push({ t: R - BUFFER, who: 'Buffer for photos and dressing' });
      rows.push({ t: R, who: 'Everyone ready', key: true });
      rows.sort((a, b) => a.t - b.t || (a.key ? -1 : 1));

      const early = start < 0;
      startEl.textContent = fmt(start) + (early ? ' the evening before' : '');
      miniStart.textContent = fmt(start) + (early ? ' (eve)' : '');
      const total = R - start;
      note.textContent = `${party + 1} ${party ? 'people' : 'person'}, about ${Math.floor(total / 60)} hr ${total % 60} min from arrival to ready.` +
        (early ? ' That’s an overnight start. Pick a later ready time or add a second stylist.'
          : !second.checked && party >= 5 ? ' A second stylist would let you start later.' : '');
      list.innerHTML = '';
      const keys = new Set();
      rows.forEach(r => {
        const li = document.createElement('li');
        const key = r.who;
        keys.add(key);
        if (prevKeys.size && !prevKeys.has(key) && !reduce.matches) li.classList.add('is-new');
        if (r.t < 0) { li.classList.add('prev'); r.sub = [r.sub, 'evening before'].filter(Boolean).join(' · '); }
        if (r.key) li.classList.add('key');
        if (r.lane === 1) li.classList.add('lane-b');
        li.innerHTML = `<time>${fmt(r.t)}</time><span class="dot" aria-hidden="true"></span><span class="who"></span>`;
        const who = li.querySelector('.who');
        who.textContent = r.who;
        if (r.sub) { const s = document.createElement('small'); s.textContent = r.sub; who.append(s); }
        list.append(li);
      });
      prevKeys = keys;
    };

    [minus, plus].forEach(b => b.addEventListener('click', () => {
      if (b.getAttribute('aria-disabled') === 'true') return;
      party = Math.min(10, Math.max(0, party + Number(b.dataset.step)));
      render();
    }));
    pForm.addEventListener('input', render);
    pForm.addEventListener('submit', e => e.preventDefault());
    render();
  }

  /* ---------------- Mobile summary bars ---------------- */
  if ('IntersectionObserver' in window) {
    [['#builder-form', '#price'], ['#planner-form', '#start-time']].forEach(([f, r]) => {
      const formEl = $(f), resultEl = $(r), bar = formEl && $('.mini-sum', formEl);
      if (!bar || !resultEl) return;
      const seen = new Map();
      const sync = () => bar.classList.toggle('is-shown', !!seen.get(formEl) && !seen.get(resultEl));
      const io = new IntersectionObserver(entries => {
        entries.forEach(en => seen.set(en.target, en.isIntersecting));
        sync();
      }, { rootMargin: '0px 0px -60px 0px' });
      io.observe(formEl); io.observe(resultEl);
    });
  }

  /* ---------------- Reviews ---------------- */
  const quotes = $$('.quote'), dots = $$('.dots button');
  if (quotes.length) {
    let i = 0, timer;
    const show = n => {
      i = (n + quotes.length) % quotes.length;
      quotes.forEach((q, k) => { q.classList.toggle('is-active', k === i); q.setAttribute('aria-hidden', String(k !== i)); });
      dots.forEach((d, k) => d.setAttribute('aria-pressed', String(k === i)));
    };
    const stop = () => clearInterval(timer);
    const play = () => { stop(); if (!reduce.matches) timer = setInterval(() => show(i + 1), 7000); };
    dots.forEach((d, k) => d.addEventListener('click', () => { show(k); stop(); }));
    const words = $('.words');
    words.addEventListener('pointerenter', stop);
    words.addEventListener('pointerleave', play);
    words.addEventListener('focusin', stop);
    show(0);
    play();
  }

  /* ---------------- Booking (demo, nothing sent) ---------------- */
  const book = $('#book-form');
  if (book) {
    const msg = $('#form-msg');
    book.addEventListener('submit', e => {
      e.preventDefault();
      $$('input[required]', book).forEach(inp => { inp.value = inp.value.trim(); });
      const bad = $$('input[required]', book).filter(inp => !inp.checkValidity());
      $$('input[required]', book).forEach(inp => inp.setAttribute('aria-invalid', String(bad.includes(inp))));
      if (bad.length) {
        msg.className = 'form-msg is-err';
        msg.textContent = bad[0].type === 'email' && bad[0].value ? 'Please check the email address.' : 'Please add your name and email.';
        bad[0].focus();
        return;
      }
      msg.className = 'form-msg is-ok';
      msg.textContent = 'Thanks! This is a demo site, so nothing was sent.';
    });
  }
})();
