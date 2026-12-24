/* Umbra Lash Studio — interactions */
(() => {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const SVG = "http://www.w3.org/2000/svg";

  /* ---------- Style data (sample prices) ---------- */
  const STYLES = {
    classic: {
      name: "Classic",
      look: "Clean and separated, like your own lashes on a good day.",
      fibers: "1",
      time: "About 2 hours",
      best: "Everyday, low-makeup days",
      price: 140,
      prices: { full: 140, fill2: 60, fill3: 75 },
    },
    hybrid: {
      name: "Hybrid",
      look: "Soft texture with a little more density. Reads like a coat of mascara.",
      fibers: "1, or a fan of 2 to 3",
      time: "About 2 hours 15 min",
      best: "Most people, day into night",
      price: 165,
      prices: { full: 165, fill2: 70, fill3: 85 },
    },
    volume: {
      name: "Volume",
      look: "A dark, full lash line with a soft, fluffy finish.",
      fibers: "Fan of 4 to 6 fine fibers",
      time: "About 2 hours 30 min",
      best: "Events, photos, a bold look",
      price: 190,
      prices: { full: 190, fill2: 80, fill3: 95 },
    },
  };
  const SERVICE_NAMES = { full: "full set", fill2: "2-week fill", fill3: "3-week fill" };

  /* ---------- Lash drawing ---------- */
  // Deterministic jitter so the drawing is the same on every visit.
  const rand = (seed) => {
    const x = Math.sin(seed * 9301 + 49297) * 233280;
    return x - Math.floor(x);
  };

  // Quadratic curve helpers for the lid line.
  const qPoint = (p0, p1, p2, t) => [
    (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0],
    (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1],
  ];
  const qNormal = (p0, p1, p2, t) => {
    const tx = 2 * (1 - t) * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0]);
    const ty = 2 * (1 - t) * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1]);
    const len = Math.hypot(tx, ty);
    return [-ty / len, tx / len]; // points down, away from the lid
  };

  const PATTERN = {
    classic: { roots: 1.0, fan: () => 1, spread: 0, width: 2.4, len: 1 },
    hybrid: { roots: 1.1, fan: (i) => (i % 2 ? 3 : 1), spread: 0.13, width: 1.5, len: 1.02 },
    volume: { roots: 1.2, fan: (i) => 4 + (i % 3), spread: 0.2, width: 0.95, len: 1.04 },
  };

  function drawLashes(group, style, opts) {
    const { p0, p1, p2, count, minLen, maxLen, scale } = opts;
    const pat = PATTERN[style];
    const n = Math.round(count * pat.roots);
    let d = [];
    for (let i = 0; i < n; i++) {
      const t = 0.05 + (0.9 * i) / (n - 1);
      const [x, y] = qPoint(p0, p1, p2, t);
      const [nx, ny] = qNormal(p0, p1, p2, t);
      // Longer toward the outer corner (right), shorter at the very ends.
      const taper = Math.sin(Math.PI * Math.min(1, t * 1.08)) ** 0.5;
      const base = (minLen + (maxLen - minLen) * (0.35 + 0.65 * t)) * (0.55 + 0.45 * taper) * pat.len;
      const outward = (t - 0.5) * 0.95; // fan the line outward
      const k = pat.fan(i);
      for (let f = 0; f < k; f++) {
        const off = k === 1 ? 0 : (f / (k - 1) - 0.5) * 2 * pat.spread;
        const ang = Math.atan2(ny, nx) - outward - off;
        const L = base * (0.9 + 0.12 * rand(i * 7 + f));
        const ex = x + Math.cos(ang) * L;
        const ey = y + Math.sin(ang) * L;
        // curl: bend the tip toward the outer corner and slightly up
        const cx = x + Math.cos(ang) * L * 0.55 + Math.cos(ang - 1.57) * L * 0.18;
        const cy = y + Math.sin(ang) * L * 0.55 + Math.sin(ang - 1.57) * L * 0.18;
        d.push(`M${x.toFixed(1)} ${y.toFixed(1)}Q${cx.toFixed(1)} ${cy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`);
      }
    }
    const path = document.createElementNS(SVG, "path");
    path.setAttribute("d", d.join(""));
    path.setAttribute("stroke-width", (pat.width * scale).toFixed(2));
    group.replaceChildren(path);
  }

  $$(".lid__lashes").forEach((g) =>
    drawLashes(g, g.dataset.style, { p0: [40, 110], p1: [300, 215], p2: [560, 110], count: 36, minLen: 58, maxLen: 108, scale: 1 })
  );
  $$("[data-mini]").forEach((g) => {
    const lid = document.createElementNS(SVG, "path");
    lid.setAttribute("d", "M6 8 Q60 30 114 8");
    lid.setAttribute("stroke-width", "1.6");
    g.before(lid);
    drawLashes(g, g.dataset.mini, { p0: [6, 8], p1: [60, 30], p2: [114, 8], count: 11, minLen: 10, maxLen: 19, scale: 0.75 });
  });

  /* ---------- Shared style state ---------- */
  const tabs = $$(".style-tab");
  const panel = $("#style-panel");
  const bookStyle = $("#b-style");
  const bookService = $("#b-service");
  let current = "classic";

  function setStyle(style, { focus = false } = {}) {
    if (!STYLES[style]) return;
    current = style;
    const s = STYLES[style];
    tabs.forEach((t) => {
      const on = t.dataset.style === style;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      if (on && focus) t.focus();
    });
    panel.setAttribute("aria-labelledby", `tab-${style}`);
    $$(".lid__lashes").forEach((g) => g.classList.toggle("is-on", g.dataset.style === style));
    $("#lid-desc").textContent = `Drawing of a closed eye showing the ${s.name.toLowerCase()} lash style`;
    $('[data-field="look"]').textContent = s.look;
    $('[data-field="fibers"]').textContent = s.fibers;
    $('[data-field="time"]').textContent = s.time;
    $('[data-field="best"]').textContent = s.best;
    $('[data-field="price"]').textContent = `$${s.price}`;
    $("[data-book-style]").textContent = `Book a ${s.name.toLowerCase()} set`;
    $$(".price-table [data-col]").forEach((c) => c.classList.toggle("is-picked", c.dataset.col === style));
    if (bookStyle.value !== style) bookStyle.value = style;
    updateTotal();
  }

  tabs.forEach((t, i) => {
    t.addEventListener("click", () => setStyle(t.dataset.style));
    t.addEventListener("keydown", (e) => {
      let j = null;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") j = (i + 1) % tabs.length;
      if (e.key === "ArrowLeft" || e.key === "ArrowUp") j = (i - 1 + tabs.length) % tabs.length;
      if (e.key === "Home") j = 0;
      if (e.key === "End") j = tabs.length - 1;
      if (j !== null) {
        e.preventDefault();
        setStyle(tabs[j].dataset.style, { focus: true });
      }
    });
  });
  $("[data-book-style]").addEventListener("click", () => {
    bookService.value = "full";
    updateTotal();
    setTimeout(() => $("#b-date").focus({ preventScroll: true }), 0);
  });

  /* ---------- Quiz ---------- */
  const quiz = $("#quiz-form");
  const qs = $$(".quiz__q", quiz);
  const result = $(".quiz__result", quiz);
  const back = $("[data-quiz-back]", quiz);
  const nav = $(".quiz__nav", quiz);
  const stepLabel = $("[data-q-step]", quiz);
  const progress = $(".quiz__progress", quiz);
  let step = 0;
  let advancing = false;
  // Keyboard and screen reader users move on with Next once a question is answered.
  const next = document.createElement("button");
  next.type = "button";
  next.className = "ts-button";
  next.textContent = "Next";
  next.disabled = true;
  nav.append(next);

  const WHY = {
    classic: "You like a natural finish and wear them every day. Classic gives definition without looking done.",
    hybrid: "You want something between bare and bold. Hybrid adds texture that works at work and at dinner.",
    volume: "You like a dark, full line and wear more makeup. Volume gives that look without mascara.",
  };

  function showStep(n) {
    step = n;
    advancing = false;
    qs.forEach((q, i) => (q.hidden = i !== n));
    result.hidden = true;
    progress.hidden = false;
    nav.hidden = false;
    stepLabel.textContent = String(n + 1);
    back.disabled = n === 0;
    next.disabled = !$("input:checked", qs[n]);
  }

  function finish() {
    const score = qs.reduce((sum, q) => sum + Number($("input:checked", q)?.value ?? 1), 0);
    const style = score <= 1 ? "classic" : score >= 5 ? "volume" : "hybrid";
    qs.forEach((q) => (q.hidden = true));
    progress.hidden = true;
    nav.hidden = true;
    $("[data-result-name]", result).textContent = STYLES[style].name;
    $("[data-result-why]", result).textContent = WHY[style];
    result.dataset.style = style;
    result.hidden = false;
    $(".quiz__answer", result).focus({ preventScroll: true });
  }

  function advance() {
    advancing = false;
    if (step < qs.length - 1) {
      showStep(step + 1);
      $("input", qs[step]).focus({ preventScroll: true });
    } else finish();
  }

  qs.forEach((q) => {
    // Pointer picks move on; arrow keys only change the answer, Enter moves on.
    q.addEventListener("click", (e) => {
      if (!e.target.matches("input") || e.detail === 0 || q !== qs[step] || advancing) return;
      advancing = true;
      setTimeout(advance, reduceMotion ? 0 : 180);
    });
    q.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && e.target.matches("input") && !advancing) {
        e.preventDefault();
        if (!e.target.checked) e.target.checked = true;
        advance();
      }
    });
  });
  quiz.addEventListener("change", () => (next.disabled = !$("input:checked", qs[step])));
  next.addEventListener("click", () => { if (!advancing) advance(); });
  back.addEventListener("click", () => showStep(Math.max(0, step - 1)));
  quiz.addEventListener("submit", (e) => e.preventDefault());

  $("[data-quiz-restart]", result).addEventListener("click", () => {
    quiz.reset();
    showStep(0);
    $("input", qs[0]).focus();
  });
  $("[data-result-show]", result).addEventListener("click", () => {
    const style = result.dataset.style;
    setStyle(style);
    $("#styles").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    $(`#tab-${style}`).focus({ preventScroll: true });
  });

  /* ---------- Fill schedule ---------- */
  const startInput = $("#fill-start");
  const schedule = $("#schedule");
  const pin = $(".timeline__pin");
  const fmt = new Intl.DateTimeFormat(undefined, { weekday: "short", month: "short", day: "numeric" });

  const toISO = (d) => {
    const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
    return z.toISOString().slice(0, 10);
  };
  const fromISO = (s) => {
    const [y, m, d] = s.split("-").map(Number);
    return new Date(y, m - 1, d);
  };
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  startInput.value = toISO(today);

  function renderSchedule() {
    const every = Number($('input[name="every"]:checked').value);
    if (!startInput.value) startInput.value = toISO(today);
    const start = fromISO(startInput.value);
    pin.style.setProperty("--at", String(every / 35));
    const items = [{ kind: "Full set", day: 0 }];
    for (let k = 1; every * k <= 91; k++) items.push({ kind: `Fill ${k}`, day: every * k });
    schedule.replaceChildren(
      ...items.map(({ kind, day }) => {
        const li = document.createElement("li");
        li.innerHTML = `<span class="kind"></span><span class="date"></span><span class="rel"></span>`;
        li.children[0].textContent = kind;
        li.children[1].textContent = fmt.format(addDays(start, day));
        li.children[2].textContent = day === 0 ? "Day 0" : `${every / 7} weeks after the last visit`;
        return li;
      })
    );
    $("#schedule-status").textContent =
      `Full set on ${fmt.format(start)}, then a fill every ${every / 7} weeks: ${items.slice(1).map(i => fmt.format(addDays(start, i.day))).join(", ")}.`;
  }
  startInput.addEventListener("change", renderSchedule);
  $$('input[name="every"]').forEach((r) => r.addEventListener("change", renderSchedule));
  renderSchedule();

  /* ---------- Booking ---------- */
  const form = $("#book-form");
  const done = $(".book__done");
  const err = $(".book__error", form);
  const dateIn = $("#b-date");
  dateIn.min = toISO(today);

  function updateTotal() {
    const s = STYLES[bookStyle.value];
    const svc = bookService.value;
    $("[data-total-label]").textContent = `${s.name} ${SERVICE_NAMES[svc]}`;
    $("[data-total]").textContent = `$${s.prices[svc]}`;
  }
  bookStyle.addEventListener("change", () => setStyle(bookStyle.value));
  bookService.addEventListener("change", updateTotal);

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const problems = [];
    const mark = (el, msg) => {
      el.setAttribute("aria-invalid", String(Boolean(msg)));
      if (msg) problems.push(msg);
    };
    const dv = dateIn.value;
    const dow = dv ? fromISO(dv).getDay() : -1;
    mark(dateIn,
      !dv ? "Pick a day." :
      dv < dateIn.min ? "Pick today or a later day." :
      dow === 0 || dow === 1 ? "The studio is open Tuesday to Saturday. Pick one of those days." : "");
    const name = $("#b-name");
    mark(name, name.value.trim() ? "" : "Add your name.");
    const contact = $("#b-contact");
    const cv = contact.value.trim();
    const looksOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cv) || (/^[\d\s()+.-]+$/.test(cv) && cv.replace(/\D/g, "").length >= 7);
    mark(contact, !cv ? "Add a phone number or email." : looksOk ? "" : "Check the phone number or email.");
    if (problems.length) {
      err.textContent = problems.join(" ");
      err.hidden = false;
      $('[aria-invalid="true"]', form).focus();
      return;
    }
    err.hidden = true;
    const s = STYLES[bookStyle.value];
    const day = fmt.format(fromISO(dateIn.value));
    $("[data-done-summary]").textContent =
      `${s.name} ${SERVICE_NAMES[bookService.value]} ($${s.prices[bookService.value]}) on or near ${day}, for ${$("#b-name").value.trim()}. We would reply to ${$("#b-contact").value.trim()} with open times.`;
    form.hidden = true;
    done.hidden = false;
    done.focus();
  });
  $("[data-book-edit]").addEventListener("click", () => {
    done.hidden = true;
    form.hidden = false;
    $("#b-name").focus();
  });

  /* ---------- Image reveal ---------- */
  const reveals = $$(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add("is-in");
          io.unobserve(en.target);
        }
      }),
      { rootMargin: "0px 0px -12% 0px" }
    );
    reveals.forEach((r) => io.observe(r));
  } else reveals.forEach((r) => r.classList.add("is-in"));

  setStyle("classic");
})();
