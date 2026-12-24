(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* Header hairline once the page scrolls. */
  const head = document.querySelector('.site-head');
  const onScroll = () => head.classList.toggle('is-scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Scroll-told facial ---------- */
  const steps = [...document.querySelectorAll('.walk-step')];
  const frames = [...document.querySelectorAll('.walk-frames img')];
  const timeEl = document.querySelector('[data-walk-time]');
  const fillEl = document.querySelector('[data-walk-fill]');
  const TOTAL = 75;
  let current = -1;

  function setStep(i) {
    if (i === current) return;
    current = i;
    steps.forEach((s, n) => s.classList.toggle('is-active', n === i));
    frames.forEach((f, n) => f.classList.toggle('is-active', n === i));
    const minute = Number(steps[i].dataset.minute);
    timeEl.textContent = `Minute ${minute}`;
    fillEl.style.transform = `scaleX(${Math.max(minute, 4) / TOTAL})`;
  }

  if (steps.length && 'IntersectionObserver' in window) {
    // Frames are lazy; warm them once the section is near.
    const warm = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        frames.forEach((f) => { f.loading = 'eager'; });
        warm.disconnect();
      }
    }, { rootMargin: '600px 0px' });
    warm.observe(document.querySelector('.walk'));

    // A step is active when it crosses a line partway down the viewport.
    // On phones the sticky photo covers the top, so the line sits lower.
    const phone = window.matchMedia('(max-width: 760px)');
    let io;
    const watch = () => {
      io?.disconnect();
      const line = phone.matches ? '-64% 0px -35% 0px' : '-55% 0px -44% 0px';
      io = new IntersectionObserver((entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setStep(steps.indexOf(e.target));
        });
      }, { rootMargin: line });
      steps.forEach((s) => io.observe(s));
    };
    watch();
    phone.addEventListener('change', watch);
    setStep(0);
  }

  /* ---------- Routine builder ---------- */
  const FACIALS = {
    'The Loam Facial': { time: '75 min', price: '$135' },
    'Clear Skin Facial': { time: '75 min', price: '$125' },
    'Calm Facial': { time: '60 min', price: '$115' },
    'Brightening Enzyme Facial': { time: '60 min', price: '$120' },
    'Lift & Firm Facial': { time: '90 min', price: '$160' },
    'Mandelic Peel': { time: '45 min', price: '$105' },
  };

  const BY_CONCERN = {
    breakouts: {
      facial: 'Clear Skin Facial',
      why: 'Careful extractions and a clay mask clear congestion, and blue LED calms active spots.',
      am: ['Gentle gel cleanser', 'Niacinamide serum', 'Oil-free moisturizer', 'SPF 30 or higher'],
      pm: ['Cleanse twice if you wore sunscreen', 'Salicylic acid, 3 nights a week', 'Light moisturizer'],
    },
    dull: {
      facial: 'Brightening Enzyme Facial',
      why: 'A fruit enzyme and a lactic acid step lift dull surface cells without scrubbing.',
      am: ['Rinse or gentle cleanse', 'Vitamin C serum', 'Moisturizer', 'SPF 30 or higher'],
      pm: ['Gentle cleanser', 'Lactic acid, 2 nights a week', 'Moisturizer'],
    },
    redness: {
      facial: 'Calm Facial',
      why: 'No steam or acids. Cool cloths, a soothing mask and red LED settle reactive skin.',
      am: ['Rinse with cool water', 'Azelaic acid or centella serum', 'Fragrance-free moisturizer', 'Mineral SPF 30'],
      pm: ['Cream cleanser', 'Barrier cream', 'Skip scrubs and strong acids for now'],
    },
    lines: {
      facial: 'Lift & Firm Facial',
      why: 'A long sculpting massage, gua sha and a peptide mask leave skin looking rested.',
      am: ['Gentle cleanser', 'Peptide or vitamin C serum', 'Moisturizer', 'SPF 30 or higher, every day'],
      pm: ['Gentle cleanser', 'Retinoid, start 2 nights a week', 'Rich moisturizer'],
    },
    spots: {
      facial: 'Mandelic Peel',
      why: 'A slow, gentle acid that fades dark marks and suits every skin tone. Booked as a series.',
      am: ['Gentle cleanser', 'Vitamin C serum', 'Moisturizer', 'SPF 50, reapplied at midday'],
      pm: ['Gentle cleanser', 'Azelaic acid or a mild retinoid', 'Moisturizer'],
    },
  };

  const TYPE_TWEAKS = {
    dry: { swap: [/Oil-free moisturizer|Light moisturizer|^Moisturizer$/, 'Rich cream moisturizer'], note: 'Dry skin: add a few drops of facial oil at night and use lukewarm water, never hot.' },
    oily: { swap: [/Rich moisturizer|Rich cream moisturizer/, 'Gel moisturizer'], note: 'Oily skin still needs moisturizer. A light gel keeps it from overproducing oil.' },
    combo: { note: 'Combination skin: use the lighter product on your T-zone and a little more on your cheeks.' },
    sensitive: { swap: [/Salicylic acid, 3 nights a week|Lactic acid, 2 nights a week|Retinoid, start 2 nights a week/, 'Patch test first, then 1 night a week'], note: 'Sensitive skin: add one new product at a time and wait two weeks before the next.' },
    normal: { note: 'Your skin is easygoing. Keep it simple and stay consistent with sunscreen.' },
  };

  const form = document.querySelector('[data-routine]');
  const result = document.querySelector('[data-routine-result]');
  const out = {
    name: result.querySelector('[data-rr-name]'),
    time: result.querySelector('[data-rr-time]'),
    price: result.querySelector('[data-rr-price]'),
    why: result.querySelector('[data-rr-why]'),
    am: result.querySelector('[data-rr-am]'),
    pm: result.querySelector('[data-rr-pm]'),
    note: result.querySelector('[data-rr-note]'),
    book: result.querySelector('[data-rr-book]'),
  };

  function applyType(list, tweak) {
    if (!tweak.swap) return list;
    const [pattern, replacement] = tweak.swap;
    return list.map((item) => (pattern.test(item) ? replacement : item));
  }

  function fill(list, el) {
    el.replaceChildren(...list.map((t) => {
      const li = document.createElement('li');
      li.textContent = t;
      return li;
    }));
  }

  function render() {
    const type = form.elements.type.value || 'normal';
    const concern = form.elements.concern.value || 'dull';
    let plan = BY_CONCERN[concern];
    let facialName = plan.facial;
    // Sensitive skin with breakouts or spots: start calmer.
    if (type === 'sensitive' && (concern === 'breakouts' || concern === 'spots')) {
      facialName = 'Calm Facial';
    }
    const tweak = TYPE_TWEAKS[type];
    const facial = FACIALS[facialName];
    out.name.textContent = facialName;
    out.time.textContent = facial.time;
    out.price.textContent = facial.price;
    out.why.textContent = facialName === plan.facial
      ? plan.why
      : 'Your skin reacts easily, so we start by calming it. Stronger treatments can come later.';
    fill(applyType(plan.am, tweak), out.am);
    fill(applyType(plan.pm, tweak), out.pm);
    out.note.textContent = tweak.note;
    out.book.dataset.book = facialName;
  }

  let swapTimer;
  form.addEventListener('change', () => {
    if (reduce.matches) { render(); return; }
    clearTimeout(swapTimer);
    result.classList.add('is-swapping');
    swapTimer = setTimeout(() => {
      render();
      requestAnimationFrame(() => result.classList.remove('is-swapping'));
    }, 160);
  });
  render();

  /* ---------- Book links prefill the form ---------- */
  const select = document.getElementById('f-service');
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[data-book]');
    if (!link) return;
    const name = link.dataset.book;
    const match = [...select.options].find((o) => o.text === name);
    if (match) select.value = match.value;
  });

  /* ---------- Reviews ---------- */
  const quotes = [...document.querySelectorAll('.quote')];
  const count = document.querySelector('[data-quote-count]');
  let q = 0;
  function showQuote(n) {
    q = (n + quotes.length) % quotes.length;
    quotes.forEach((el, i) => {
      el.classList.toggle('is-active', i === q);
      el.setAttribute('aria-hidden', i === q ? 'false' : 'true');
    });
    count.textContent = `${q + 1} of ${quotes.length}`;
  }
  document.querySelector('[data-quote-prev]').addEventListener('click', () => showQuote(q - 1));
  document.querySelector('[data-quote-next]').addEventListener('click', () => showQuote(q + 1));
  showQuote(0);

  /* ---------- Booking request (demo, sends nothing) ---------- */
  const bookForm = document.querySelector('[data-book-form]');
  const done = document.querySelector('[data-book-done]');
  const summary = document.querySelector('[data-book-summary]');

  function check(input, errId) {
    const ok = input.value.trim().length > 0;
    const err = document.getElementById(errId);
    input.setAttribute('aria-invalid', ok ? 'false' : 'true');
    if (ok) input.removeAttribute('aria-describedby');
    else input.setAttribute('aria-describedby', errId);
    err.hidden = ok;
    return ok;
  }

  bookForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = bookForm.elements.name;
    const contact = bookForm.elements.contact;
    const okName = check(name, 'f-name-err');
    const okContact = check(contact, 'f-contact-err');
    if (!okName) { name.focus(); return; }
    if (!okContact) { contact.focus(); return; }

    const days = [...bookForm.querySelectorAll('input[name="days"]:checked')].map((d) => d.value);
    const rows = [
      ['Name', name.value.trim()],
      ['Reply to', contact.value.trim()],
      ['Treatment', select.value],
      ['Days', days.length ? days.join(', ') : 'Any'],
      ['Notes', bookForm.elements.notes.value.trim() || 'None'],
    ];
    summary.replaceChildren(...rows.flatMap(([k, v]) => {
      const dt = document.createElement('dt');
      const dd = document.createElement('dd');
      dt.textContent = k;
      dd.textContent = v;
      return [dt, dd];
    }));
    bookForm.hidden = true;
    done.hidden = false;
    done.focus();
  });

  ['name', 'contact'].forEach((n) => {
    bookForm.elements[n].addEventListener('input', (e) => {
      if (e.target.getAttribute('aria-invalid') === 'true') check(e.target, `f-${n}-err`);
    });
  });

  document.querySelector('[data-book-edit]').addEventListener('click', () => {
    done.hidden = true;
    bookForm.hidden = false;
    bookForm.elements.name.focus();
  });
})();
