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
  const titleEl = document.querySelector('[data-walk-title]');
  const TOTAL = 75;
  let current = -1;

  function setStep(i) {
    if (i === current) return;
    current = i;
    steps.forEach((s, n) => s.classList.toggle('is-active', n === i));
    frames.forEach((f, n) => f.classList.toggle('is-active', n === i));
    const minute = Number(steps[i].dataset.minute);
    timeEl.textContent = `Minute ${minute}`;
    titleEl.textContent = steps[i].querySelector('h3').textContent;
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
      const line = phone.matches ? '-50% 0px -49% 0px' : '-55% 0px -44% 0px';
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

  // MOIST is resolved per skin type. Objects are actives, softened for sensitive skin.
  const BY_CONCERN = {
    breakouts: {
      facial: 'Clear Skin Facial',
      why: 'Careful extractions and a clay mask clear congestion, and blue LED can help calm active spots.',
      am: ['Gentle gel cleanser', 'Niacinamide serum', 'MOIST', 'SPF 30 or higher'],
      pm: ['Cleanse twice if you wore sunscreen', { active: 'Salicylic acid', freq: '3 nights a week' }, 'MOIST'],
    },
    dull: {
      facial: 'Brightening Enzyme Facial',
      why: 'A fruit enzyme and a lactic acid step lift dull surface cells without scrubbing.',
      am: ['Rinse or gentle cleanse', 'Vitamin C serum', 'MOIST', 'SPF 30 or higher'],
      pm: ['Gentle cleanser', { active: 'Lactic acid', freq: '2 nights a week' }, 'MOIST'],
    },
    redness: {
      facial: 'Calm Facial',
      why: 'No steam or acids. Cool cloths, a soothing mask and red LED help settle reactive skin.',
      am: ['Rinse with cool water', 'Centella or azelaic acid serum', 'MOIST', 'Mineral SPF 30'],
      pm: ['Cream cleanser', 'MOIST', 'Skip scrubs and strong acids for now'],
    },
    lines: {
      facial: 'Lift & Firm Facial',
      why: 'A long sculpting massage, gua sha and a peptide mask leave skin looking rested.',
      am: ['Gentle cleanser', 'Peptide serum', 'MOIST', 'SPF 30 or higher, every day'],
      pm: ['Gentle cleanser', { active: 'Retinoid', freq: 'start 2 nights a week' }, 'MOIST'],
    },
    spots: {
      facial: 'Mandelic Peel',
      why: 'A slow, gentle acid that can fade dark marks and suits every skin tone. Booked as a series.',
      am: ['Gentle cleanser', 'Vitamin C serum', 'MOIST', 'SPF 50, reapplied at midday'],
      pm: ['Gentle cleanser', { active: 'Azelaic acid', freq: '3 nights a week' }, 'MOIST'],
    },
  };

  // Sensitive skin with breakouts or dark spots starts with calming first.
  const SENSITIVE_START = {
    facial: 'Calm Facial',
    why: 'Your skin reacts easily, so we calm it first. Stronger treatments for breakouts or marks can come after a few weeks.',
    am: ['Rinse with cool water', 'Centella serum', 'MOIST', 'Mineral SPF 30'],
    pm: ['Cream cleanser', 'MOIST', 'No new actives until your skin settles'],
  };

  const TYPES = {
    dry: { moist: 'Rich cream moisturizer', note: 'Dry skin: add a few drops of facial oil at night and use lukewarm water, never hot.' },
    oily: { moist: 'Light gel moisturizer', note: "Oily skin still needs moisturizer. A light gel keeps it from feeling greasy." },
    combo: { moist: 'Light moisturizer, a little more on cheeks', note: 'Combination skin: use less product on your T-zone and a little more on your cheeks.' },
    sensitive: { moist: 'Fragrance-free moisturizer', note: 'Sensitive skin: add one new product at a time and wait two weeks before the next.' },
    normal: { moist: 'Moisturizer', note: 'Your skin is easygoing. Keep it simple and stay consistent with sunscreen.' },
  };

  const form = document.querySelector('[data-routine]');
  const result = document.querySelector('[data-routine-result]');
  const out = {
    label: result.querySelector('.rr-label'),
    name: result.querySelector('[data-rr-name]'),
    time: result.querySelector('[data-rr-time]'),
    price: result.querySelector('[data-rr-price]'),
    why: result.querySelector('[data-rr-why]'),
    am: result.querySelector('[data-rr-am]'),
    pm: result.querySelector('[data-rr-pm]'),
    note: result.querySelector('[data-rr-note]'),
    book: result.querySelector('[data-rr-book]'),
  };

  function resolve(list, type) {
    return list.map((item) => {
      if (item === 'MOIST') return TYPES[type].moist;
      if (type === 'oily' && item === 'Cream cleanser') return 'Gentle gel cleanser';
      if (type === 'dry' && item === 'Gentle gel cleanser') return 'Gentle cream cleanser';
      if (type === 'sensitive' && item === 'Vitamin C serum') return 'Gentle vitamin C, every other morning';
      if (typeof item === 'object') {
        return type === 'sensitive'
          ? `${item.active}: patch test first, then 1 night a week`
          : `${item.active}, ${item.freq}`;
      }
      return item;
    });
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
    const plan = type === 'sensitive' && (concern === 'breakouts' || concern === 'spots')
      ? SENSITIVE_START
      : BY_CONCERN[concern];
    const facial = FACIALS[plan.facial];
    const isPeel = /Peel/.test(plan.facial);
    out.label.textContent = isPeel ? "Treatment I'd suggest" : "Facial I'd suggest";
    out.book.textContent = isPeel ? 'Book this peel' : 'Book this facial';
    out.name.textContent = plan.facial;
    out.time.textContent = facial.time;
    out.price.textContent = facial.price;
    out.why.textContent = plan.why;
    fill(resolve(plan.am, type), out.am);
    fill(resolve(plan.pm, type), out.pm);
    out.note.textContent = TYPES[type].note;
    out.book.dataset.book = plan.facial;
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
  const bookForm = document.querySelector('[data-book-form]');
  const done = document.querySelector('[data-book-done]');
  const prefillNote = document.querySelector('[data-prefill-note]');
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[data-book]');
    if (!link) return;
    const name = link.dataset.book;
    const match = [...select.options].find((o) => o.text === name);
    if (!match) return;
    e.preventDefault();
    select.value = match.value;
    done.hidden = true;
    bookForm.hidden = false;
    document.getElementById('book').scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'start' });
    select.focus({ preventScroll: true });
    prefillNote.textContent = `${name} is selected below.`;
    prefillNote.hidden = false;
  });

  /* ---------- Menu accordion: keep the tapped row in place ---------- */
  const svcItems = [...document.querySelectorAll('details[name="svc"]')];
  svcItems.forEach((d) => {
    const summaryEl = d.querySelector('summary');
    summaryEl.addEventListener('click', () => {
      if (d.open) return; // closing: nothing above moves
      const before = summaryEl.getBoundingClientRect().top;
      requestAnimationFrame(() => {
        // Height animations settle over time, so track the row while they run.
        const start = performance.now();
        const hold = () => {
          const drift = summaryEl.getBoundingClientRect().top - before;
          if (Math.abs(drift) > 1) window.scrollBy(0, drift);
          if (performance.now() - start < 400) requestAnimationFrame(hold);
        };
        hold();
      });
    });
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
  const summary = document.querySelector('[data-book-summary]');

  const looksLikeContact = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || v.replace(/\D/g, '').length >= 7;
  function check(input, errId) {
    const v = input.value.trim();
    const ok = input.name === 'contact' ? looksLikeContact(v) : v.length > 0;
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
