// Revive Chiropractic concept: body map, care tabs, demo booking form.
(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const img = (id, w) => `https://images.unsplash.com/photo-${id}?w=${w}&q=70&auto=format&fit=crop`;

  /* ---------- Where it hurts (pick several) ---------- */
  // Conditions come from the clinic's own "Common Conditions" list.
  const SPOTS = {
    head: { title: 'Head', list: 'Headaches, migraines', note: 'Tension at the base of the skull, or headaches that come with a stiff neck.' },
    jaw: { title: 'Jaw', list: 'TMJ and jaw pain', note: 'Clicking, tightness or soreness when you chew or open wide.' },
    neck: { title: 'Neck', list: 'Neck pain, whiplash', note: 'Stiffness turning your head, or soreness after a car accident.' },
    'mid-back': { title: 'Mid back', list: 'Mid back pain', note: 'The ache between the shoulder blades that builds over a desk day.' },
    'low-back': { title: 'Low back and leg', list: 'Low back pain, sciatica', note: 'Pain across the low back, or pain that travels down a leg.' },
    elbow: { title: 'Elbow', list: 'Tennis elbow', note: 'Pain on the outside of the elbow when you grip, lift or twist.' },
    knee: { title: 'Knee', list: 'Knee pain', note: 'Pain going up stairs, squatting or after a run.' },
    foot: { title: 'Foot and heel', list: 'Plantar fasciitis', note: 'Sharp heel pain with your first steps in the morning.' },
    other: { title: 'Other or specific pain' },
  };
  const ORDER = Object.keys(SPOTS);

  const answer = document.querySelector('.answer');
  const picked = answer.querySelector('[data-field=picked]');
  const empty = answer.querySelector('[data-field=empty]');
  const bookThis = answer.querySelector('[data-field=book]');
  const buttons = [...document.querySelectorAll('.spots-list button')];
  const otherWrap = document.getElementById('other-wrap');
  const otherMap = document.getElementById('other-map');
  const dots = [...document.querySelectorAll('.figure .spots .dot')];
  // Invisible, larger tap targets behind each small dot.
  const hits = dots.map((d) => {
    const hit = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    hit.setAttribute('class', 'hit');
    hit.setAttribute('cx', d.getAttribute('cx'));
    hit.setAttribute('cy', d.getAttribute('cy'));
    hit.setAttribute('r', '22');
    hit.dataset.spot = d.dataset.spot;
    d.before(hit);
    return hit;
  });
  const chosen = new Set();
  const status = document.querySelector('[data-field=status]');
  let booked = false;

  function render() {
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(chosen.has(b.dataset.spot))));
    dots.forEach((d) => d.classList.toggle('is-on', chosen.has(d.dataset.spot)));
    otherWrap.hidden = !chosen.has('other');

    const keys = ORDER.filter((k) => chosen.has(k));
    empty.hidden = keys.length > 0;
    bookThis.hidden = keys.length === 0;
    bookThis.textContent = keys.length > 1 ? `Book about these ${keys.length}` : 'Book about this';

    // Rebuild the list, animating only rows that are new.
    const before = new Set([...picked.children].map((li) => li.dataset.spot));
    picked.replaceChildren(...keys.map((k) => {
      const s = SPOTS[k];
      const li = document.createElement('li');
      li.dataset.spot = k;
      if (!before.has(k) && !reduce.matches) li.classList.add('enter');
      const h = document.createElement('h3');
      const p = document.createElement('p');
      if (k === 'other') {
        h.textContent = 'Other or specific pain';
        p.textContent = otherMap.value.trim() || 'Describe it in the box above, or tell Dr. Tyler at your visit.';
      } else {
        h.textContent = s.list;
        p.textContent = s.note;
      }
      li.append(h, p);
      return li;
    }));
  }

  function toggleSpot(key) {
    const adding = !chosen.has(key);
    if (adding) chosen.add(key); else chosen.delete(key);
    render();
    status.textContent = `${SPOTS[key].title} ${adding ? 'added' : 'removed'}. ${chosen.size} ${chosen.size === 1 ? 'area' : 'areas'} picked.`;
    if (booked) syncForm(false);
    if (key === 'other' && chosen.has('other')) otherMap.focus();
  }

  buttons.forEach((b) => b.addEventListener('click', () => toggleSpot(b.dataset.spot)));
  hits.forEach((d) => d.addEventListener('click', () => {
    toggleSpot(d.dataset.spot);
    buttons.find((b) => b.dataset.spot === d.dataset.spot)?.focus({ preventScroll: true });
    // On phones the answer sits below the figure; show it once, on the first pick only.
    const r = answer.getBoundingClientRect();
    if (chosen.size === 1 && r.top > window.innerHeight) answer.scrollIntoView({ block: 'nearest', behavior: reduce.matches ? 'auto' : 'smooth' });
  }));
  otherMap.addEventListener('input', () => {
    const row = picked.querySelector('[data-spot=other] p');
    if (row) row.textContent = otherMap.value.trim() || 'Describe it in the box above, or tell Dr. Tyler at your visit.';
    if (booked && chosen.has('other')) otherInput.value = otherMap.value.trim();
  });
  render();

  // Carry the picks into the booking form.
  const form = document.querySelector('.book-form');
  const areaBoxes = [...form.querySelectorAll('[name=area]')];
  const otherForm = form.querySelector('.other-form');
  const otherInput = form.querySelector('[name=other]');
  const filled = form.querySelector('.filled');
  const syncOther = () => { otherForm.hidden = !form.querySelector('[name=area][value=other]').checked; };
  areaBoxes.forEach((b) => b.addEventListener('change', () => { syncOther(); filled.textContent = ''; }));

  // Once booked, the picker keeps the form in step.
  function syncForm(announce) {
    areaBoxes.forEach((b) => { b.checked = chosen.has(b.value); });
    otherInput.value = chosen.has('other') ? otherMap.value.trim() : '';
    syncOther();
    const names = ORDER.filter((k) => chosen.has(k)).map((k) => (k === 'other' ? 'Other' : SPOTS[k].title));
    const text = names.length ? `Filled in from your picks: ${names.join(', ')}` : '';
    if (announce || filled.textContent) filled.textContent = text;
  }

  bookThis.addEventListener('click', (e) => {
    e.preventDefault();
    booked = true;
    syncForm(true);
    document.getElementById('book').scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth' });
    const onlyEmptyOther = chosen.size === 1 && chosen.has('other') && !otherInput.value;
    (onlyEmptyOther ? otherInput : areaBoxes.find((b) => b.checked) || areaBoxes[0]).focus({ preventScroll: true });
  });

  /* ---------- Care tabs ---------- */
  const CARE = {
    adjust: {
      name: 'Chiropractic adjustments',
      what: 'A quick, controlled push on a joint that isn’t moving well, to restore its range and ease the muscles guarding it.',
      for: 'neck pain, mid and low back pain, headaches',
      img: '1699523229208-be1e1dd9252d', alt: 'Hands adjusting a patient’s back as they lie on their side',
    },
    spinal: {
      name: 'Spinal correction',
      what: 'Adjustments and exercises over a series of visits, aimed at how your spine holds its position, not only how it feels today.',
      for: 'recurring back and neck pain, posture strain',
      img: '1711998164585-a4b4178d812d', alt: 'A model of a human spine on a stand',
    },
    rehab: {
      name: 'Rehabilitative exercise',
      what: 'Targeted strength and mobility work, coached in the office and practiced at home, so the area that hurt can handle load again.',
      for: 'sciatica, knee pain, tennis elbow, recovery after injury',
      img: '1645005513713-9e2b92a687d3', alt: 'A clinician guiding a patient through an arm exercise with light dumbbells',
    },
    myo: {
      name: 'Myofascial release',
      what: 'Slow, sustained pressure on tight muscle and the tissue around it, to free up movement that adjustments alone can’t reach.',
      for: 'neck and shoulder tension, mid back pain, jaw tension',
      img: '1645005512968-0c1fe99f0093', alt: 'A practitioner working on a patient’s shoulder',
    },
    cup: {
      name: 'Cupping',
      what: 'Cups create gentle suction that lifts the skin and muscle, easing tightness and helping a stiff area move.',
      for: 'muscle tightness in the back and shoulders',
      img: '1598555748505-ccca0d9b9f7b', alt: 'Glass cups on a patient’s back during cupping therapy',
    },
    sfma: {
      name: 'Movement assessment (SFMA)',
      what: 'The Selective Functional Movement Assessment: a set of full-body movements that show where motion is limited or painful, so care targets the cause instead of only the sore spot.',
      for: 'first visits and progress checks',
      img: '1539815208687-a0f05e15d601', alt: 'A clipboard holding a drawing of the human spine among anatomy sketches',
    },
  };

  const tabs = [...document.querySelectorAll('.care-tabs [role=tab]')];
  const panel = document.getElementById('panel-care');
  const photo = panel.querySelector('.care-photo');
  const copy = panel.querySelector('.care-copy');
  let current = 'adjust';

  // Preload the other photos once the section is near.
  const near = new IntersectionObserver((entries) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    Object.values(CARE).forEach((c) => { const i = new Image(); i.src = img(c.img, 1200); });
    near.disconnect();
  }, { rootMargin: '600px' });
  near.observe(panel);

  function showCare(key, focus = false) {
    if (key === current) return;
    const c = CARE[key];
    current = key;
    tabs.forEach((t) => {
      const on = t.dataset.care === key;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      if (on) {
        panel.setAttribute('aria-labelledby', t.id);
        if (focus) t.focus();
        t.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: reduce.matches ? 'auto' : 'smooth' });
      }
    });

    copy.querySelector('[data-field=name]').textContent = c.name;
    copy.querySelector('[data-field=what]').textContent = c.what;
    copy.querySelector('[data-field=for]').textContent = c.for;

    // Settle any wipe still running: the newest photo becomes the base, older ones go.
    const imgs = [...photo.querySelectorAll('img')];
    const base = imgs.at(-1);
    imgs.forEach((i) => {
      i.getAnimations().forEach((a) => a.cancel());
      i.style.clipPath = '';
      i.onload = i.onerror = null;
      if (i !== base) i.remove();
    });

    const next = base.cloneNode();
    next.removeAttribute('loading');
    next.alt = c.alt;
    next.src = img(c.img, 1200);

    // Keyboard moves and reduced motion swap instantly; clicks get a short wipe.
    if (reduce.matches || focus) {
      // Keep the old photo until the new one has loaded.
      photo.append(next);
      if (next.complete && next.naturalWidth) base.remove();
      else {
        next.onload = () => { if (base.isConnected) base.remove(); };
        next.onerror = () => next.remove();
      }
      return;
    }
    copy.classList.remove('swap');
    void copy.offsetWidth;
    copy.classList.add('swap');

    next.style.clipPath = 'inset(0 100% 0 0)';
    photo.append(next);
    const run = () => {
      if (!next.isConnected) return;
      next.style.clipPath = '';
      const a = next.animate(
        [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)' }],
        { duration: 300, easing: 'cubic-bezier(.77,0,.175,1)' }
      );
      a.onfinish = () => { if (base.isConnected && next.isConnected) base.remove(); };
    };
    if (next.complete && next.naturalWidth) run();
    else {
      next.onload = run;
      next.onerror = () => { if (next.isConnected) next.remove(); };
    }
  }

  tabs.forEach((t, i) => {
    t.addEventListener('click', () => showCare(t.dataset.care));
    t.addEventListener('keydown', (e) => {
      const keys = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
      let n = null;
      if (e.key in keys) n = (i + keys[e.key] + tabs.length) % tabs.length;
      if (e.key === 'Home') n = 0;
      if (e.key === 'End') n = tabs.length - 1;
      if (n === null) return;
      e.preventDefault();
      showCare(tabs[n].dataset.care, true);
    });
  });

  /* ---------- Testimonial Tuesday ---------- */
  const track = document.getElementById('tt-track');
  const prevBtn = document.querySelector('.tt-prev');
  const nextBtn = document.querySelector('.tt-next');
  const step = () => (track.querySelector('.tt-card')?.getBoundingClientRect().width || 300) + (parseFloat(getComputedStyle(track).columnGap) || 16);
  // aria-disabled (not disabled) so focus stays on the button at either end.
  const ends = () => {
    prevBtn.setAttribute('aria-disabled', String(track.scrollLeft < 4));
    nextBtn.setAttribute('aria-disabled', String(track.scrollLeft + track.clientWidth > track.scrollWidth - 4));
  };
  const slide = (dir) => (btn) => {
    if (btn.getAttribute('aria-disabled') === 'true') return;
    track.scrollBy({ left: dir * step(), behavior: reduce.matches ? 'auto' : 'smooth' });
  };
  prevBtn.addEventListener('click', () => slide(-1)(prevBtn));
  nextBtn.addEventListener('click', () => slide(1)(nextBtn));
  track.addEventListener('scroll', ends, { passive: true });
  window.addEventListener('resize', ends);
  ends();

  const box = document.querySelector('.lightbox');
  const lbBody = box.querySelector('.lb-body');
  const lbImg = box.querySelector('.lb-img');
  const lbQuote = box.querySelector('[data-field=quote]');
  const lbMeta = box.querySelector('[data-field=meta]');
  let opener = null;
  document.querySelectorAll('.tt-open').forEach((btn) => btn.addEventListener('click', () => {
    const r = JSON.parse(btn.dataset.review);
    opener = btn;
    const thumb = btn.querySelector('img');
    if (r.full) {
      lbImg.src = thumb.currentSrc || thumb.src;
      lbImg.alt = thumb.alt;
      lbImg.width = thumb.width; lbImg.height = thumb.height;
      lbImg.hidden = false;
      const big = new Image();
      big.src = r.full;
      big.decode().then(() => { if (opener === btn) lbImg.src = big.src; }).catch(() => {});
    } else {
      lbImg.hidden = true;
      lbImg.removeAttribute('src');
    }
    lbBody.classList.toggle('no-img', !r.full);
    lbQuote.replaceChildren(...r.quote.map((t, i, all) => {
      const p = document.createElement('p');
      p.textContent = (i === 0 ? '“' : '') + t + (i === all.length - 1 ? '”' : '');
      return p;
    }));
    lbMeta.replaceChildren();
    box.querySelector('#lb-title').textContent = `Review from ${r.date}`;
    if (r.credit) {
      const c = document.createElement('strong');
      const stars = document.createElement('span');
      stars.setAttribute('aria-hidden', 'true');
      stars.textContent = ' ★★★★★';
      const sr = document.createElement('span');
      sr.className = 'visually-hidden';
      sr.textContent = ', 5 out of 5 stars';
      c.append(r.credit, stars, sr);
      lbMeta.append(c, ' · ');
    }
    lbMeta.append(`Posted ${r.date} on Instagram`);
    box.showModal();
    box.querySelector('.lb-close').focus();
  }));
  box.querySelector('.lb-close').addEventListener('click', () => box.close());
  box.addEventListener('click', (e) => { if (e.target === box) box.close(); });
  box.addEventListener('close', () => opener?.focus({ preventScroll: true }));

  /* ---------- Demo booking form ---------- */
  const done = document.querySelector('.done');
  const error = form.querySelector('.error');

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = new FormData(form);
    const name = (data.get('name') || '').trim();
    const phone = (data.get('phone') || '').trim();
    const nameOk = !!name;
    const phoneOk = /^[\d\s+().-]+$/.test(phone) && phone.replace(/\D/g, '').length >= 10;
    const fields = { name: [nameOk, 'your name'], phone: [phoneOk, 'a 10-digit phone number'] };
    const missing = [];
    Object.entries(fields).forEach(([key, [ok, label]]) => {
      const input = form.querySelector(`[name=${key}]`);
      if (ok) { input.removeAttribute('aria-invalid'); input.removeAttribute('aria-describedby'); }
      else { input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', 'form-error'); missing.push(label); }
    });
    if (missing.length) {
      error.textContent = `Please add ${missing.join(' and ')}.`;
      error.hidden = false;
      form.querySelector(!nameOk ? '[name=name]' : '[name=phone]').focus();
      return;
    }
    error.hidden = true;
    const days = data.getAll('day');
    const other = String(data.get('other') || '').trim();
    const areas = data.getAll('area').map((a) => (a === 'other' ? (other ? `Other (“${other}”)` : 'Other (details at visit)') : SPOTS[a].title));
    const aboutText = areas.length ? `Areas: ${areas.join(', ')}.` : 'General consultation.';
    const when = `${days.length ? days.join(', ') : 'any weekday'}, ${String(data.get('time')).toLowerCase()}`;
    done.querySelector('[data-field=summary]').textContent =
      `${name}, we’d call ${phone}. ${aboutText} Best times: ${when}.`;
    form.hidden = true;
    done.hidden = false;
    done.focus();
  });

  done.querySelector('.again').addEventListener('click', () => {
    done.hidden = true;
    form.hidden = false;
    form.querySelector('[name=name]').focus();
  });
})();
