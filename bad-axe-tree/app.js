const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

// How a tree comes down: the pressed step sets the drawing.
const stage = $('.stage');
function showStep(n) {
  stage.dataset.step = n;
  $$('.part', stage).forEach((p) => p.classList.toggle('on', p.dataset.in.split(' ').includes(String(n))));
  $$('.steps button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.s === String(n))));
}
$('.steps').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b) showStep(b.dataset.s);
});
showStep(2);

// Trim or remove.
const form = $('.form'), note = form.elements.note;
const verdicts = [
  ['Nothing ticked yet', 'Tick what you see, or send a photo and let the crew take a look.', 'Get a free estimate'],
  ['Probably a trim', 'These are often fixed by taking off the right limbs. The crew can check the rest of the tree while they’re there.', 'Add this to my estimate'],
  ['It may need to come down', 'These can mean the tree is weak inside. Keep away from it in wind, and have it looked at soon.', 'Add this to my estimate'],
  ['Call today', 'A new lean or lifting soil can mean the roots are failing. Keep people and cars out of its reach.', 'Call (720) 202-4541'],
];
const verdict = $('.verdict'), signs = $$('.signs input');
const go = $('[data-f=go]');
const level = () => Math.max(0, ...signs.filter((i) => i.checked).map((i) => +i.dataset.w));
function judge() {
  const n = level(), [title, text, label] = verdicts[n];
  verdict.dataset.level = n;
  $('[data-f=title]').textContent = title;
  $('[data-f=text]').textContent = text;
  go.textContent = label;
  go.href = n === 3 ? 'tel:+17202024541' : '#estimate';
}
$('.signs').addEventListener('change', judge);
judge();

function pickJob(value) {
  const r = $$('[name=job]', form).find((i) => i.value === value);
  if (r) r.checked = true;
}
let autoNote = '';
go.addEventListener('click', () => {
  const n = level();
  if (n !== 1 && n !== 2) return;
  edit();
  pickJob(n === 1 ? 'Trimming' : 'Not sure yet');
  const line = 'I can see ' + signs.filter((i) => i.checked).map((i) => i.value).join(', ') + '.';
  // Replace our own earlier line, never the visitor's words.
  note.value = autoNote && note.value.includes(autoNote) ? note.value.replace(autoNote, line) : [note.value.trim(), line].filter(Boolean).join('\n');
  autoNote = line;
});
$$('[data-job]').forEach((a) => a.addEventListener('click', () => { edit(); pickJob(a.dataset.job); }));

// Estimate form.
const done = $('.done'), error = $('#form-error'), wire = $('.wire');
const fig = $('.photo figure'), file = form.elements.photo;
let url = '';
function edit() { form.hidden = false; done.hidden = true; }
$$('[name=near]', form).forEach((i) => i.addEventListener('change', () => { wire.hidden = !$('[value="power lines"]', form).checked; }));
function setPhoto() {
  if (url) URL.revokeObjectURL(url);
  const f = file.files[0];
  url = f ? URL.createObjectURL(f) : '';
  fig.hidden = !f;
  if (f) $('img', fig).src = url; else $('img', fig).removeAttribute('src');
  $('.file span').textContent = f ? 'Change photo' : 'Add a photo of the tree';
}
file.addEventListener('change', setPhoto);
$('button', fig).addEventListener('click', () => { file.value = ''; setPhoto(); file.focus(); });
$('img', fig).addEventListener('error', () => {
  if (!url) return;
  file.value = ''; setPhoto();
  fail(file, 'That photo can’t be shown here. Try a JPG or PNG.');
});
function fail(input, text) {
  error.textContent = text; error.hidden = false;
  input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', 'form-error');
  input.focus();
}
function clear() {
  error.hidden = true;
  $$('[aria-invalid]', form).forEach((i) => { i.removeAttribute('aria-invalid'); i.removeAttribute('aria-describedby'); });
}
form.addEventListener('input', clear);
form.addEventListener('submit', (e) => {
  e.preventDefault(); clear();
  const f = form.elements, digits = f.phone.value.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
  if (!f.name.value.trim()) return fail(f.name, 'Add your name.');
  if (digits.length !== 10) return fail(f.phone, 'Add a 10-digit phone number so the crew can call you back.');
  const near = $$('[name=near]:checked', form).map((i) => i.value).join(', ');
  const rows = [['Job', f.job.value], ['Close to', near || 'Nothing ticked'], ['Notes', note.value.trim()], ['Photo', file.files[0]?.name], ['Name', f.name.value.trim()], ['Phone', digits.replace(/(\d{3})(\d{3})(\d{4})/, '($1) $2-$3')]];
  $('dl', done).replaceChildren(...rows.filter((r) => r[1]).map(([k, v]) => {
    const d = document.createElement('div'), t = document.createElement('dt'), x = document.createElement('dd');
    t.textContent = k; x.textContent = v; d.append(t, x); return d;
  }));
  form.hidden = true; done.hidden = false; done.focus({ preventScroll: true });
  $('#estimate').scrollIntoView({ block: 'start' });
});
$('button', done).addEventListener('click', () => { edit(); form.elements.name.focus(); });

// Phone bar: shown between the opening and the form.
const bar = $('.bar'), seen = new Set([$('.actions')]);
const io = new IntersectionObserver((es) => {
  es.forEach((x) => (x.isIntersecting ? seen.add(x.target) : seen.delete(x.target)));
  bar.classList.toggle('up', seen.size === 0);
});
[$('.actions'), $('#estimate'), $('.foot')].forEach((el) => io.observe(el));
