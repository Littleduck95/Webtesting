(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const money = n => '$' + Math.round(n).toLocaleString('en-US');

  /* ---------- Data (sample prices for a demo) ---------- */
  const CONCERNS = [
    ['lines', 'Lines & wrinkles'],
    ['volume', 'Volume loss'],
    ['tone', 'Sun spots & redness'],
    ['texture', 'Texture & scars'],
    ['acne', 'Acne'],
    ['hair', 'Unwanted hair'],
    ['firm', 'Loose skin'],
    ['sweat', 'Sweating'],
  ];

  // downtime: days of visible recovery (0 = none). kind: price category for member discount.
  const TREATMENTS = [
    { id: 'neuro', name: 'Neuromodulator', desc: 'Relaxes the muscles behind frown lines, forehead lines and crow\'s feet.', concerns: ['lines'], areas: ['face', 'neck'], downtime: 0, sessions: 'Every 3–4 months', from: 14, unit: '/unit', kind: 'inject', visit: 380 },
    { id: 'filler', name: 'Dermal filler', desc: 'Hyaluronic acid gel restores volume in cheeks, lips, jawline and under-eyes.', concerns: ['volume', 'lines'], areas: ['face'], downtime: 2, sessions: 'Every 6–18 months', from: 750, unit: '/syringe', kind: 'inject', visit: 750 },
    { id: 'biostim', name: 'Collagen stimulator', desc: 'Injected gradually rebuilds collagen for firmer, fuller skin over a few months.', concerns: ['volume', 'firm'], areas: ['face', 'neck', 'body'], downtime: 3, sessions: '2–3 sessions', from: 900, unit: '/vial', kind: 'inject', visit: 900 },
    { id: 'micro', name: 'Microneedling', desc: 'Fine needles trigger repair to smooth texture, pores and acne scars.', concerns: ['texture', 'acne', 'lines'], areas: ['face', 'neck'], downtime: 3, sessions: '3–4 sessions', from: 375, unit: '', kind: 'skin', visit: 375 },
    { id: 'ipl', name: 'IPL photofacial', desc: 'Pulses of light fade sun spots, freckling and visible redness.', concerns: ['tone'], areas: ['face', 'neck', 'body'], downtime: 1, sessions: '3 sessions', from: 350, unit: '', kind: 'laser', visit: 350 },
    { id: 'resurf', name: 'Fractional laser', desc: 'Resurfaces skin to soften deeper lines, scars and sun damage.', concerns: ['texture', 'lines', 'tone'], areas: ['face', 'neck'], downtime: 6, sessions: '1–3 sessions', from: 1100, unit: '', kind: 'laser', visit: 1100 },
    { id: 'peel', name: 'Medical peel', desc: 'Acids lift dull, uneven skin. Strength is set after a patch test.', concerns: ['tone', 'acne', 'texture'], areas: ['face', 'neck'], downtime: 4, sessions: 'Every 4–6 weeks', from: 195, unit: '', kind: 'skin', visit: 195 },
    { id: 'facial', name: 'Medical-grade facial', desc: 'Cleansing, extraction and infusion tailored by a clinician.', concerns: ['acne', 'texture', 'tone'], areas: ['face'], downtime: 0, sessions: 'Monthly', from: 165, unit: '', kind: 'skin', visit: 165 },
    { id: 'hair', name: 'Laser hair removal', desc: 'Long-term reduction for face, underarms, legs and bikini line.', concerns: ['hair'], areas: ['face', 'body'], downtime: 0, sessions: '6–8 sessions', from: 95, unit: '/session', kind: 'laser', visit: 180 },
    { id: 'rf', name: 'Radiofrequency tightening', desc: 'Heats deeper layers to tighten skin on the jaw, neck, arms and stomach.', concerns: ['firm'], areas: ['face', 'neck', 'body'], downtime: 1, sessions: '3 sessions', from: 600, unit: '', kind: 'laser', visit: 600 },
    { id: 'sweat', name: 'Sweat reduction', desc: 'Neuromodulator injected into underarms, palms or scalp to reduce sweating.', concerns: ['sweat'], areas: ['body'], downtime: 0, sessions: 'Every 6–9 months', from: 850, unit: '', kind: 'inject', visit: 850 },
  ];

  /* ---------- Treatment finder ---------- */
  const state = { concerns: new Set(), area: 'all', sort: 'downtime' };
  const concernBox = $('#concerns');
  for (const [id, label] of CONCERNS) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'chip'; b.dataset.concern = id;
    b.setAttribute('aria-pressed', 'false'); b.textContent = label;
    concernBox.append(b);
  }
  concernBox.addEventListener('click', e => {
    const b = e.target.closest('.chip'); if (!b) return;
    const id = b.dataset.concern;
    const on = !state.concerns.has(id);
    on ? state.concerns.add(id) : state.concerns.delete(id);
    b.setAttribute('aria-pressed', String(on));
    renderFinder();
  });
  $$('input[name=area]').forEach(r => r.addEventListener('change', () => { state.area = r.value; renderFinder(); }));
  $('#finder-sort').addEventListener('change', e => { state.sort = e.target.value; renderFinder(); });
  $('#finder-reset').addEventListener('click', () => {
    state.concerns.clear(); state.area = 'all';
    $$('.chip', concernBox).forEach(c => c.setAttribute('aria-pressed', 'false'));
    $('input[name=area][value=all]').checked = true;
    renderFinder();
    concernBox.querySelector('.chip')?.focus();
  });

  const downtimeLabel = d => d === 0 ? 'None' : d === 1 ? '1 day' : d + ' days';
  const labelFor = id => CONCERNS.find(c => c[0] === id)[1];

  let shown = new Set();
  function renderFinder() {
    const list = TREATMENTS.filter(t =>
      (state.area === 'all' || t.areas.includes(state.area)) &&
      (state.concerns.size === 0 || t.concerns.some(c => state.concerns.has(c))));
    const by = {
      downtime: (a, b) => a.downtime - b.downtime || a.from - b.from,
      price: (a, b) => a.from - b.from,
      name: (a, b) => a.name.localeCompare(b.name),
    }[state.sort];
    list.sort(by);
    const ul = $('#results');
    ul.replaceChildren(...list.map((t, i) => {
      const li = document.createElement('li');
      li.className = 'result' + (shown.has(t.id) ? '' : ' enter'); li.style.setProperty('--i', i);
      const bars = Array.from({ length: 6 }, (_, k) => `<i class="${k < Math.ceil(t.downtime) ? 'on' : ''}"></i>`).join('');
      li.innerHTML = `
        <h3>${t.name}</h3>
        <p class="tags">${t.concerns.map(labelFor).join(' · ')}</p>
        <p class="desc">${t.desc}</p>
        <div>
          <dl>
            <div><dt>From</dt><dd>${money(t.from)}<span class="fine">${t.unit}</span></dd></div>
            <div><dt>Downtime</dt><dd>${downtimeLabel(t.downtime)}</dd></div>
            <div><dt>Plan</dt><dd>${t.sessions}</dd></div>
          </dl>
          <div class="row-end">
            <span class="downtime-bar" aria-hidden="true" title="Downtime">${bars}</span>
            <a class="link-btn" href="#book" data-book="${t.id}">Book a consult<span class="sr-only"> for ${t.name}</span></a>
          </div>
        </div>`;
      return li;
    }));
    shown = new Set(list.map(t => t.id));
    const n = list.length;
    $('#finder-count').textContent = n === TREATMENTS.length && state.concerns.size === 0 && state.area === 'all'
      ? `All ${n} treatments`
      : `${n} treatment${n === 1 ? ' matches' : 's match'}`;
    $('#finder-empty').hidden = n > 0;
  }
  renderFinder();

  // Book buttons prefill the form
  const treatSelect = $('#f-treatment');
  for (const t of TREATMENTS) treatSelect.add(new Option(t.name, t.id));
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-book]');
    if (!a) return;
    e.preventDefault();
    treatSelect.value = a.dataset.book;
    $('#book').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    $('#f-name').focus({ preventScroll: true });
    const hint = $('#prefill-hint');
    hint.textContent = 'Added from the treatment finder.';
    hint.hidden = false;
  });
  treatSelect.addEventListener('change', () => { $('#prefill-hint').hidden = true; });

  /* ---------- Recovery timeline ---------- */
  // Each stage: [fromDay, name, text, makeup, exercise, sun]
  const RECOVERY = {
    neuro: { label: 'Neuromodulator', stages: [
      [0, 'Same day', 'Small bumps at injection points settle within an hour. Stay upright for four hours and don\'t rub the area.', 'After 4 hours', 'Next day', 'Normal SPF'],
      [2, 'Starting to work', 'Muscles begin to relax. Expressions feel a little lighter, unevenly at first.', 'Yes', 'Yes', 'Normal SPF'],
      [5, 'Settling', 'Most of the effect is visible. One side can catch up a day or two later.', 'Yes', 'Yes', 'Normal SPF'],
      [10, 'Full effect', 'The result is complete. Your two-week check is where we adjust anything.', 'Yes', 'Yes', 'Normal SPF'],
    ]},
    filler: { label: 'Filler', stages: [
      [0, 'Same day', 'Swelling and tenderness are normal, especially in lips. Cold compresses help.', 'Next day', 'After 48 hours', 'Avoid heat'],
      [2, 'Swelling eases', 'Most swelling is gone. Small bruises may remain and can be covered.', 'Yes', 'Light only', 'Avoid heat'],
      [5, 'Softening', 'The filler integrates and feels softer. Firm spots usually relax.', 'Yes', 'Yes', 'Normal SPF'],
      [12, 'Final shape', 'This is the result to judge. We review it at your two-week check.', 'Yes', 'Yes', 'Normal SPF'],
    ]},
    micro: { label: 'Microneedling', stages: [
      [0, 'Same day', 'Skin looks pink to red, like a mild sunburn, and feels tight.', 'Not today', 'Not today', 'Stay out'],
      [1, 'Redness fading', 'Redness fades to pink. Use only the gentle products in your aftercare kit.', 'Mineral only', 'After 48 hours', 'SPF 50, shade'],
      [3, 'Light flaking', 'Fine dry flakes appear. Let them shed. Don\'t exfoliate.', 'Yes', 'Yes', 'SPF 50, shade'],
      [7, 'Back to normal', 'Skin looks fresh and even. Collagen keeps building for weeks.', 'Yes', 'Yes', 'SPF daily'],
    ]},
    laser: { label: 'Fractional laser', stages: [
      [0, 'Same day', 'Skin feels hot and looks red and swollen. Cool packs and ointment only.', 'No', 'No', 'Stay out'],
      [2, 'Bronzing', 'Tiny dark dots form a sandpaper texture. This is treated skin working its way out.', 'No', 'Light only', 'Stay out'],
      [5, 'Peeling', 'Old skin sheds over two to three days. Keep moisturising.', 'Mineral only', 'Yes', 'SPF 50, shade'],
      [8, 'New skin', 'Skin is pink and smooth. Pinkness fades over the next few weeks.', 'Yes', 'Yes', 'SPF 50 daily'],
    ]},
  };

  const pick = $('#recovery-pick');
  pick.classList.add('seg-wrap');
  let recKey = 'micro';
  for (const [key, r] of Object.entries(RECOVERY)) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'seg'; b.setAttribute('role', 'radio');
    b.dataset.key = key; b.textContent = r.label;
    pick.append(b);
  }
  const range = $('#recovery-day');
  function syncPick() {
    $$('.seg', pick).forEach(b => {
      const on = b.dataset.key === recKey;
      b.setAttribute('aria-checked', String(on));
      b.tabIndex = on ? 0 : -1;
    });
  }
  pick.addEventListener('click', e => {
    const b = e.target.closest('.seg'); if (!b) return;
    recKey = b.dataset.key; syncPick(); renderTrack(); renderRecovery();
  });
  pick.addEventListener('keydown', e => {
    const btns = $$('.seg', pick);
    const i = btns.findIndex(b => b.dataset.key === recKey);
    let j = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = (i + 1) % btns.length;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = (i - 1 + btns.length) % btns.length;
    if (e.key === 'Home') j = 0;
    if (e.key === 'End') j = btns.length - 1;
    if (j === null) return;
    e.preventDefault();
    recKey = btns[j].dataset.key; syncPick(); btns[j].focus(); renderTrack(); renderRecovery();
  });

  function stageIndex(stages, day) {
    let idx = 0;
    stages.forEach((s, i) => { if (day >= s[0]) idx = i; });
    return idx;
  }
  function renderTrack() {
    const { stages } = RECOVERY[recKey];
    const track = $('#stage-track');
    track.replaceChildren(...stages.map((s, i) => {
      const end = i < stages.length - 1 ? stages[i + 1][0] : 14;
      const span = document.createElement('span');
      span.style.left = (s[0] / 14 * 100) + '%';
      span.style.width = ((end - s[0]) / 14 * 100) + '%';
      span.title = s[1];
      span.textContent = s[1];
      return span;
    }));
  }
  function renderRecovery() {
    const day = Number(range.value);
    const { stages } = RECOVERY[recKey];
    const idx = stageIndex(stages, day);
    const s = stages[idx];
    $('#recovery-day-out').textContent = day;
    range.style.setProperty('--fill', (day / 14) * 100 + '%');
    range.setAttribute('aria-valuetext', `Day ${day}: ${s[1]}`);
    $('#stage-name').textContent = s[1];
    $('#stage-text').textContent = s[2];
    $('#fact-makeup').textContent = s[3];
    $('#fact-exercise').textContent = s[4];
    $('#fact-sun').textContent = s[5];
    $$('#stage-track span').forEach((el, i) => el.classList.toggle('on', i === idx));
  }
  range.addEventListener('input', renderRecovery);
  syncPick(); renderTrack(); renderRecovery();

  /* ---------- Membership ---------- */
  const PLANS = {
    essential: { name: 'Essential', monthly: 99, annual: 990, credit: 99, off: { inject: .10, laser: .10, skin: .10 }, facials: 4 },
    signature: { name: 'Signature', monthly: 189, annual: 1890, credit: 189, off: { inject: .15, laser: .20, skin: .20 }, facials: 12 },
  };
  let billing = 'monthly';
  const billBtns = $$('.billing-opt');
  billBtns.forEach((b, i) => b.addEventListener('keydown', e => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    const n = billBtns[e.key === 'Home' ? 0 : e.key === 'End' ? 1 : (i + 1) % 2];
    n.focus(); n.click();
  }));
  billBtns.forEach(b => b.addEventListener('click', () => {
    billing = b.dataset.billing;
    billBtns.forEach(x => { x.setAttribute('aria-checked', String(x === b)); x.tabIndex = x === b ? 0 : -1; });
    $$('.plan-price .amount').forEach(el => {
      el.textContent = money(el.dataset[billing]);
      el.classList.remove('swap'); void el.offsetWidth; el.classList.add('swap');
    });
    $$('.plan-price .per').forEach(el => { el.textContent = el.dataset[billing]; });
    renderCalc();
  }));

  const CALC = ['neuro', 'filler', 'micro', 'ipl', 'facial', 'hair'];
  const counts = { neuro: 3, filler: 1, micro: 0, ipl: 0, facial: 4, hair: 0 };
  const calcList = $('#calc-list');
  for (const id of CALC) {
    const t = TREATMENTS.find(x => x.id === id);
    const li = document.createElement('li');
    li.innerHTML = `
      <span class="c-name" id="c-${id}">${t.name}</span>
      <span class="c-price">${money(t.visit)} a visit</span>
      <span class="stepper" role="group" aria-labelledby="c-${id}">
        <button type="button" data-step="-1" data-id="${id}" aria-label="One fewer ${t.name}">−</button>
        <output id="n-${id}" aria-live="off">${counts[id]}</output>
        <button type="button" data-step="1" data-id="${id}" aria-label="One more ${t.name}">+</button>
      </span>`;
    calcList.append(li);
  }
  calcList.addEventListener('click', e => {
    const b = e.target.closest('[data-step]'); if (!b || b.getAttribute('aria-disabled') === 'true') return;
    const id = b.dataset.id;
    counts[id] = Math.max(0, Math.min(12, counts[id] + Number(b.dataset.step)));
    renderCalc();
  });

  function memberCost(planKey) {
    const p = PLANS[planKey];
    const fee = billing === 'annual' ? p.annual : p.monthly * 12;
    let spend = 0;
    for (const id of CALC) {
      const t = TREATMENTS.find(x => x.id === id);
      let n = counts[id];
      if (id === 'facial') n = Math.max(0, n - p.facials);
      spend += n * t.visit * (1 - p.off[t.kind]);
    }
    const credit = p.credit * 12;
    return fee + Math.max(0, spend - credit);
  }
  function renderCalc() {
    let base = 0;
    for (const id of CALC) {
      base += counts[id] * TREATMENTS.find(x => x.id === id).visit;
      $('#n-' + id).textContent = counts[id];
      $(`[data-id="${id}"][data-step="-1"]`).setAttribute('aria-disabled', String(counts[id] === 0));
      $(`[data-id="${id}"][data-step="1"]`).setAttribute('aria-disabled', String(counts[id] === 12));
    }
    const e = memberCost('essential'), s = memberCost('signature');
    const bestKey = e <= s ? 'essential' : 'signature';
    const best = Math.min(e, s);
    $('#calc-base').textContent = base === 0 ? '—' : money(base);
    $('#calc-plan').textContent = base === 0 ? 'membership' : PLANS[bestKey].name;
    $('#calc-member').textContent = base === 0 ? '—' : money(best);
    const diff = base - best;
    $('#calc-verdict').textContent = base === 0
      ? 'Add a treatment to compare.'
      : diff > 0
        ? `${PLANS[bestKey].name} saves about ${money(diff)} a year.`
        : `Pay as you go is cheaper by ${money(-diff)} at this level.`;
  }
  renderCalc();

  /* ---------- Clinicians ---------- */
  const PEOPLE = [
    { name: 'Dr. Lena Marsh', first: 'Lena', role: 'Medical director · MD (placeholder credential)', bio: 'Placeholder biography. Lena oversees every treatment plan at the clinic and keeps a conservative approach to injectables: small doses, reviewed at two weeks.', treats: 'Neuromodulator, filler, skin checks', days: 'Tue, Thu, Sat' },
    { name: 'Nadia Ferro', first: 'Nadia', role: 'Nurse practitioner · NP (placeholder credential)', bio: 'Placeholder biography. Nadia focuses on structural work: cheek and jawline filler and collagen stimulators, planned over several visits.', treats: 'Filler, collagen stimulator, sweat reduction', days: 'Wed, Thu, Fri' },
    { name: 'Samir Kale', first: 'Samir', role: 'Laser specialist · RN (placeholder credential)', bio: 'Placeholder biography. Samir runs every laser and light treatment and does the patch tests that set safe settings for each skin type.', treats: 'IPL, fractional laser, hair removal, radiofrequency', days: 'Tue, Wed, Fri, Sat' },
  ];
  const dlg = $('#person-dialog');
  let opener = null, current = 0;
  $$('.person-btn').forEach(btn => btn.addEventListener('click', () => {
    const i = Number(btn.dataset.person); const p = PEOPLE[i]; current = i; opener = btn;
    $('#pd-img').src = btn.querySelector('img').src;
    $('#pd-name').textContent = p.name;
    $('#pd-role').textContent = p.role;
    $('#pd-bio').textContent = p.bio;
    $('#pd-treats').textContent = p.treats;
    $('#pd-days').textContent = p.days;
    $('#pd-book-label').textContent = 'Book with ' + p.first;
    dlg.showModal();
  }));
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => opener?.focus());
  $('#pd-book').addEventListener('click', e => {
    e.preventDefault();
    $('#f-clinician').value = PEOPLE[current].name;
    $('#prefill-hint').hidden = true;
    opener = null;
    dlg.close();
    $('#book').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    $('#f-name').focus({ preventScroll: true });
  });

  /* ---------- Booking form ---------- */
  const form = $('#book-form');
  const validContact = v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || (/^\+?[\d\s().-]{7,}$/.test(v) && v.replace(/\D/g, '').length >= 7);
  function check(input, errEl) {
    const v = input.value.trim();
    const ok = input.id === 'f-contact' ? validContact(v) : v.length > 1;
    input.setAttribute('aria-invalid', String(!ok));
    if (!ok) input.setAttribute('aria-describedby', errEl.id); else input.removeAttribute('aria-describedby');
    errEl.hidden = ok;
    return ok;
  }
  form.addEventListener('submit', e => {
    e.preventDefault();
    const name = $('#f-name'), contact = $('#f-contact');
    const okName = check(name, $('#err-name'));
    const okContact = check(contact, $('#err-contact'));
    if (!okName || !okContact) { (okName ? contact : name).focus(); return; }
    const t = treatSelect.selectedOptions[0];
    const days = $$('input[name=day]:checked', form).map(d => d.value);
    const who = $('#f-clinician').value;
    const parts = [`Thanks, ${name.value.trim().split(' ')[0]}.`,
      `We'd contact you at ${contact.value.trim()} about ${t.value ? t.text : 'a general consultation'}`
      + (who ? ` with ${who}` : '')
      + (days.length ? `, on ${days.join(', ')}` : '') + '.'];
    $('#confirm-text').textContent = parts.join(' ');
    const box = $('#book-confirm');
    box.hidden = false; box.focus();
    $('#prefill-hint').hidden = true;
  });
  ['f-name', 'f-contact'].forEach(id => $('#' + id).addEventListener('input', e => {
    if (e.target.getAttribute('aria-invalid') === 'true') check(e.target, $('#err-' + id.slice(2)));
  }));

  /* ---------- Floating book button ---------- */
  const fb = $('#float-book');
  const hero = $('#top'), book = $('#book');
  let heroVisible = true, bookVisible = false;
  const busy = new Set();
  const updateFb = () => {
    const show = !heroVisible && !bookVisible && busy.size === 0;
    fb.classList.toggle('show', show);
    fb.setAttribute('aria-hidden', String(!show));
    fb.tabIndex = show ? 0 : -1;
  };
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([en]) => { heroVisible = en.isIntersecting; updateFb(); }, { threshold: 0.05 }).observe(hero);
    new IntersectionObserver(([en]) => { bookVisible = en.isIntersecting; updateFb(); }, { threshold: 0.05 }).observe(book);
    const io = new IntersectionObserver(ents => {
      for (const en of ents) en.isIntersecting ? busy.add(en.target) : busy.delete(en.target);
      updateFb();
    }, { rootMargin: '0px 0px 80px 0px' });
    ['.recovery-tool', '.calc', '.finder-controls', '.results', '.faq-list', '.people', '.plan-foot'].forEach(sel => io.observe($(sel)));
  }
})();
