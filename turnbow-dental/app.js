// Office hours, read in the practice's own time zone.
const HOURS = { 1: [8, 17], 2: [8, 17], 3: [8, 17], 4: [8, 17], 5: [8, 14] };
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const clock = (h) => (h > 12 ? `${h - 12} pm` : `${h} am`);

function officeNow() {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Chicago', weekday: 'long', hour: 'numeric', minute: 'numeric', hourCycle: 'h23',
  }).formatToParts(new Date()).map((p) => [p.type, p.value]));
  return { day: DAYS.indexOf(parts.weekday), time: Number(parts.hour) + Number(parts.minute) / 60 };
}

function showHours() {
  const { day, time } = officeNow();
  const today = HOURS[day];
  let status;
  if (today && time >= today[0] && time < today[1]) status = `Open until ${clock(today[1])} today`;
  else if (today && time < today[0]) status = `Opens at ${clock(today[0])} today`;
  else {
    let next = (day + 1) % 7;
    while (!HOURS[next]) next = (next + 1) % 7;
    status = `Closed now, opens ${next === (day + 1) % 7 ? 'tomorrow' : DAYS[next]} at ${clock(HOURS[next][0])}`;
  }
  $('[data-field=status]').textContent = status;
  $('[data-field=status-note]').textContent = 'These are the regular hours. Call first around a holiday.';
  $$('.week li').forEach((li) => {
    const current = Number(li.dataset.day) === day;
    li.toggleAttribute('data-today', current);
    if (current) li.setAttribute('aria-current', 'date'); else li.removeAttribute('aria-current');
  });
}
showHours();
setInterval(showHours, 60000);

// Treatments. Facts are shortened from the procedure pages on the practice's site.
const ADDS = 'Violet is what the dentist adds.';
const TREATMENTS = {
  filling: { name: 'Filling', ask: 'a filling', reason: 'Filling', key: ADDS,
    what: 'The decayed part of the tooth is removed and the space is filled with a tooth-colored material.',
    why: 'Decayed, chipped, cracked or worn teeth',
    visits: 'Usually one.',
    know: 'The tooth can be sensitive to hot and cold at first. That fades shortly after.',
    before: 'Decay has made a hole in the middle tooth', after: 'A filling closes the hole in the middle tooth' },
  crown: { name: 'Crown', ask: 'a crown', reason: 'Crown', key: ADDS,
    what: 'A cover that goes over the whole tooth and brings back its shape and size. It protects a tooth that a filling can’t restore.',
    why: 'Broken or decayed teeth, large fillings, or a tooth that has had a root canal',
    visits: 'Usually two. You wear a temporary crown for about two weeks in between.',
    know: 'Porcelain crowns are matched to the shape, size and color of your teeth.',
    before: 'The top of the middle tooth is broken and decayed', after: 'A crown covers the shaped middle tooth' },
  root: { name: 'Root canal', ask: 'a root canal', reason: 'Root canal', key: ADDS,
    what: 'The infected tissue inside the tooth is removed, then the space is cleaned, filled and sealed so you can keep the tooth.',
    why: 'Decay, infection or an injury that has reached the nerve',
    visits: 'One or more. A crown afterward helps stop the tooth from breaking.',
    know: 'The work is done while the tooth is numb.',
    before: 'Decay has reached the nerve and the roots are infected', after: 'The canals of the middle tooth are cleaned, filled and sealed' },
  implant: { name: 'Implant', ask: 'an implant', reason: 'Implant', key: ADDS,
    what: 'An artificial root, usually titanium, is placed in the jaw bone and holds a new tooth.',
    why: 'One or more missing teeth, without changing the teeth beside them',
    visits: 'Several, over several months. The bone can take up to six months to heal around the implant.',
    know: 'Implants can also hold a bridge or denture in place.',
    before: 'The middle tooth is missing', after: 'An implant in the bone holds a new middle tooth' },
  bridge: { name: 'Bridge', ask: 'a bridge', reason: 'Bridge', key: ADDS,
    what: 'Crowns on the two teeth beside the gap hold an artificial tooth between them. It stays in your mouth.',
    why: 'Filling a gap and stopping the other teeth from drifting',
    visits: 'Two or more. You wear a temporary bridge for several weeks in between.',
    know: 'Some enamel is removed from the two supporting teeth to make room for the crowns.',
    before: 'The middle tooth is missing', after: 'Crowns on both neighbors hold a new tooth over the gap' },
  denture: { name: 'Partial denture', ask: 'a partial denture', reason: 'Partial denture', key: ADDS,
    what: 'A removable piece that fills the spaces when you still have some of your own teeth. A complete denture replaces a full row.',
    why: 'Several missing teeth',
    visits: 'Several, usually over a few weeks, with try-ins to check shape, color and fit.',
    know: 'Some soreness and trouble chewing or speaking is normal at first.',
    before: 'The middle tooth is missing', after: 'A removable partial denture rests over the gap' },
  cleaning: { name: 'Cleaning', ask: 'a cleaning', reason: 'Exam and cleaning', key: 'The brown deposits are tartar.',
    what: 'Tartar and plaque are removed from above and below the gum line, then the teeth are polished.',
    why: 'Everyone, to help prevent decay and gum disease',
    visits: 'At least twice a year, together with an exam.',
    know: 'Brushing can’t remove tartar. It takes special dental instruments.',
    before: 'Tartar has built up where the teeth meet the gums', after: 'The teeth are clean at the gum line' },
  gums: { name: 'Gum treatment', ask: 'gum treatment', reason: 'Gum treatment', key: 'The brown deposits are tartar.',
    what: 'A deep cleaning removes tartar below the gum line and smooths the roots so the gums can heal.',
    why: 'Gum disease that has gone past the early stage',
    visits: 'Usually done one quarter of the mouth at a time, while the area is numb.',
    know: 'If deep pockets don’t heal, you may need gum surgery or a specialist.',
    before: 'Gums are swollen and tartar sits deep along the roots', after: 'The tartar is gone and the gums have healed' },
  veneer: { name: 'Veneers', ask: 'veneers', reason: 'Veneers', key: ADDS,
    what: 'Thin, custom-made porcelain covers are bonded to the front of the teeth.',
    why: 'Chipped, worn, stained, crooked or uneven teeth',
    visits: 'Usually two, with little or no anesthesia.',
    know: 'You choose the shade with the dentist. Veneers may need replacing one day.',
    before: 'The two middle teeth are chipped', after: 'Veneers cover the two middle teeth' },
  white: { name: 'Whitening', ask: 'whitening', reason: 'Whitening', key: 'The color change shown is an example.',
    what: 'Custom trays hold a whitening solution against your teeth. You wear them at home.',
    why: 'Yellow or brown stains and normal wear',
    visits: 'Usually two: one to take molds and one to fit the trays. Then 30 minutes twice a day, or overnight, for a couple of weeks.',
    know: 'It only works on natural enamel, so older fillings and crowns may need replacing to match.',
    before: 'The teeth are yellowed', after: 'The teeth are whiter' },
};

const stage = $('.stage');
const layers = $$('[data-on]', stage);
const scenes = { cut: $('.scene.cut'), front: $('.scene.front') };
let current = 'crown';
let phase = 'after';
let timer;

const matches = (list, id, ph) => (list || '').split(' ').some((rule) => {
  const [name, when] = rule.split(':');
  return (name === 'any' || name === id) && (!when || when === ph);
});

function draw() {
  const t = TREATMENTS[current];
  const front = current === 'veneer' || current === 'white';
  stage.dataset.show = current;
  stage.dataset.phase = phase;
  scenes.cut.toggleAttribute('data-hidden', front);
  scenes.front.toggleAttribute('data-hidden', !front);
  layers.forEach((g) => {
    const on = matches(g.dataset.on, current, phase) && !matches(g.dataset.off, current, phase);
    g.toggleAttribute('data-visible', on);
  });
  const label = t[phase];
  $('title', scenes[front ? 'front' : 'cut']).textContent = `${phase === 'before' ? 'Before' : 'After'}: ${label}`;
  $$('[data-p]', stage).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.p === phase)));
}

function choose(id) {
  clearTimeout(timer);
  current = id;
  const t = TREATMENTS[id];
  $$('[data-t]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.t === id)));
  for (const field of ['name', 'what', 'why', 'visits', 'know', 'key']) $(`.treat [data-field=${field}]`).textContent = t[field];
  const ask = $('[data-ask]');
  ask.textContent = `Ask about ${t.ask}`;
  // Show the problem for a moment, then the repair.
  phase = 'before';
  draw();
  timer = setTimeout(() => { phase = 'after'; draw(); }, 750);
}

$$('[data-t]').forEach((b) => b.addEventListener('click', () => {
  choose(b.dataset.t);
  const row = b.closest('.pick');
  if (row.scrollWidth > row.clientWidth) {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    row.scrollTo({ left: b.offsetLeft - (row.clientWidth - b.offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' });
  }
}));
$$('[data-p]', stage).forEach((b) => b.addEventListener('click', () => { clearTimeout(timer); phase = b.dataset.p; draw(); }));
draw();

// Review topics
const tabs = $$('[role=tab]');
function openTab(tab, focus) {
  tabs.forEach((t) => {
    const on = t === tab;
    t.setAttribute('aria-selected', String(on));
    t.tabIndex = on ? 0 : -1;
    document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
  });
  if (focus) tab.focus();
}
tabs.forEach((tab, i) => {
  tab.addEventListener('click', () => openTab(tab));
  tab.addEventListener('keydown', (e) => {
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    openTab(tabs[(to + tabs.length) % tabs.length], true);
  });
});

// Request form (demo only)
const form = $('.form');
const done = $('.done');
const error = $('.error');

function hints() {
  $('.pain').hidden = form.reason.value !== 'Tooth pain or emergency';
  const days = new FormData(form).getAll('day');
  $('[data-field=friday]').hidden = !(days.includes('Friday') && form.time.value === 'afternoons');
}
form.addEventListener('change', hints);
$('[data-ask]').addEventListener('click', () => { form.reason.value = TREATMENTS[current].reason; hints(); if (form.hidden) edit(); });

const list = (items) => new Intl.ListFormat('en-US', { type: 'disjunction' }).format(items);

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = form.elements.name.value.trim();
  const contact = form.contact.value.trim();
  const reachable = /\S+@\S+\.\S+/.test(contact) || contact.replace(/\D/g, '').length >= 10;
  form.elements.name.setAttribute('aria-invalid', String(!name));
  form.contact.setAttribute('aria-invalid', String(!reachable));
  const missing = !name && !reachable ? 'Add your name and a phone number or email.'
    : !name ? 'Add your name.'
    : !reachable ? 'Add a 10-digit phone number or an email address.' : '';
  error.textContent = missing;
  error.hidden = !missing;
  if (missing) { (!name ? form.elements.name : form.contact).focus(); return; }
  const data = new FormData(form);
  const days = data.getAll('day');
  $('[data-field=summary]').textContent =
    `${name}, ${data.get('patient').toLowerCase()}. ${data.get('reason')}. ${days.length ? list(days) : 'Any weekday'}, ${data.get('time')}. Contact: ${contact}.`;
  form.hidden = true;
  done.hidden = false;
  done.focus();
});
function edit() { done.hidden = true; form.hidden = false; }
$('.again').addEventListener('click', () => { edit(); form.elements.name.focus(); });
hints();
