const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)'), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = x => x * x * (3 - 2 * x);

/* ---------- menu */
const burger = $('.burger'), menu = $('#menu');
function toggle(open) { root.classList.toggle('menu-open', open); burger.setAttribute('aria-expanded', open); burger.setAttribute('aria-label', open ? 'Close menu' : 'Menu'); $('main').inert = open; if ($('.night')) $('.night').inert = open; }
burger.addEventListener('click', () => toggle(!root.classList.contains('menu-open')));
addEventListener('keydown', e => { if (e.key === 'Escape' && root.classList.contains('menu-open')) { toggle(false); burger.focus(); } });
matchMedia('(min-width:1120px)').addEventListener('change', e => e.matches && toggle(false));

/* ---------- the real sun over 5411 State Road 21 */
const LAT = 29.883726 * Math.PI / 180, LON = -81.915317, TZ = 'America/New_York', rad = Math.PI / 180;
function altitude(ms) {
  const d = ms / 864e5 + 2440587.5 - 2451545, g = (357.529 + .98560028 * d) * rad, q = 280.459 + .98564736 * d;
  const L = (q + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * rad, e = (23.439 - 3.6e-7 * d) * rad;
  const dec = Math.asin(Math.sin(e) * Math.sin(L)), ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L));
  const h = ((18.697374558 + 24.06570982441908 * d) % 24 * 15 + LON) * rad - ra;
  return Math.asin(Math.sin(LAT) * Math.sin(dec) + Math.cos(LAT) * Math.cos(dec) * Math.cos(h)) / rad;
}
function offsetMin(ms) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(ms).map(x => [x.type, x.value]));
  return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - ms) / 6e4);
}
function sunDay(iso) { // minutes after midnight, ranch time
  const [y, m, d] = iso.split('-').map(Number), t0 = Date.UTC(y, m - 1, d) - offsetMin(Date.UTC(y, m - 1, d, 17)) * 6e4, o = { m: m - 1 };
  const alt = min => altitude(t0 + min * 6e4);
  let prev = alt(720);
  for (let i = 721; i < 1440; i++) {
    const a = alt(i);
    if (prev > 6 && a <= 6) o.gold = i - 1 + (prev - 6) / (prev - a);
    if (prev > -.833 && a <= -.833) { o.set = i - 1 + (prev + .833) / (prev - a); break; }
    prev = a;
  }
  return o;
}
const clock = m => { m = Math.round(m); const h = Math.floor(m / 60) % 24; return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };
const quarter = m => Math.round(m / 15) * 15, today = () => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date());
const sunLine = $('[data-sun]'); if (sunLine) { sunLine.textContent = `The sun sets at the ranch today at ${clock(sunDay(today()).set)}`; sunLine.hidden = false; }

/* ---------- drapes that part when they scroll into view */
const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('seen'); seen.unobserve(e.target); } }), { threshold: .45 });
$$('.pane, .light-stage').forEach(p => seen.observe(p));

/* ---------- home: live linen over the first screen */
const cloth = $('#cloth'), intro = $('.in'), HEM = 84;
if (cloth) {
  let D = null, skipped = null, named = false, start = 0, last = 0, visible = true, looping = false, slow = 0, mx = 0;
  const opening = () => root.classList.contains('intro'), clockAt = () => { const a = intro.getAnimations && intro.getAnimations()[0]; return a ? a.currentTime / 1000 : 9; };
  const endIntro = () => { root.classList.remove('intro'); intro.remove(); };
  const skip = () => { if (!opening()) return; const t = D ? D.open : 1; endIntro(); if (D && t < 1) skipped = { from: t, t: performance.now() }; };
  if (opening()) {
    for (const t of ['wheel', 'touchmove', 'keydown', 'pointerdown']) addEventListener(t, skip, { once: true, passive: true });
    intro.addEventListener('animationend', e => { if (e.animationName === 'gone') endIntro(); });
  } else intro.remove();
  const shape = (w, h) => { const m = w < 700; return { top: w * (m ? .40 : .36), tie: w * .085, tail: w * (m ? .096 : .115), folds: m ? 6 : 10, tieY: (h - HEM) * (m ? .5 : .56), hem: h - 16 }; };
  const letters = (x, w, h) => {
    h -= HEM; const m = w < 700, f = m ? w * .30 : Math.min(w * .17, h * .34), y = h * .53; x.textAlign = 'center'; x.fillStyle = '#000';
    x.font = `${f}px "Imperial Script"`; x.fillText('Charm', w / 2 - f * .02, y);
    x.font = `${f * .27}px "Gilda Display"`; x.letterSpacing = f * .10 + 'px'; x.fillText('SOUTHERN', w / 2 + f * .05, y - f * .86); x.fillText('RANCH', w / 2 + f * .05, y + f * .62);
    x.font = `${f * .12}px "Gilda Display"`; x.letterSpacing = f * .012 + 'px'; x.fillText('Keystone Heights, Florida', w / 2, y + f * 1.02);
  };
  const frame = now => {
    if (!visible || document.hidden) { looping = false; last = 0; return; }
    const intro = opening(); if (!intro && !skipped && last && now - last < 30) return requestAnimationFrame(frame); // the idle breeze only needs 30 frames a second
    const dt = last ? Math.min(.05, (now - last) / 1000) : .016; last = now; D.time += dt;
    if (intro) {
      const t = clockAt(), k = clamp((t - 2.1) / 1.75); D.shown = named ? clamp(t - start) : 0; D.fade = 1 - clamp((t - 2.15) / .6); D.open = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      if (dt > .028 && ++slow === 8) { D.q = .6; D.size(); if (named) D.name(letters); }
    } else if (skipped) { const k = clamp((now - skipped.t) / 800); D.open = skipped.from + (1 - skipped.from) * (1 - Math.pow(1 - k, 3)); D.fade = Math.max(0, D.fade - dt * 4); if (k === 1) skipped = null; }
    else { D.open = 1; D.fade = 0; D.push *= .9; D.str *= .95; }
    D.draw(); requestAnimationFrame(frame);
  };
  const wake = () => { if (!D) return; if (calm.matches) { D.open = 1; D.fade = 0; D.draw(); } else if (!looping) { looping = true; last = 0; requestAnimationFrame(frame); } };
  const hang = () => {
    try { D = window.Drapes ? Drapes(cloth, { shape }) : null; } catch (e) { D = null; }
    if (!D) return false;
    D.open = opening() ? 0 : 1; D.shown = 0; D.fade = opening() ? 1 : 0; D.draw(); root.classList.replace('nogl', 'gl');
    if (opening()) Promise.all([document.fonts.load('60px "Imperial Script"'), document.fonts.load('60px "Gilda Display"')]).then(() => { if (!opening()) return; D.name(letters); named = true; start = Math.max(.35, clockAt()); });
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) wake(); }).observe(cloth);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && visible) wake(); });
    $('.hero').addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const r = cloth.getBoundingClientRect(); D.px = e.clientX - r.left; D.py = e.clientY - r.top; D.push = clamp(D.push * .8 + (D.px - mx) * .5, -40, 40); D.str = Math.min(1, D.str + .15); mx = D.px; }, { passive: true });
    cloth.addEventListener('webglcontextlost', () => root.classList.replace('gl', 'nogl'));
    return true;
  };
  const sizes = new ResizeObserver(([e]) => { // also the first time the canvas has a size at all
    if (!e.contentRect.width) return;
    if (!D && !hang()) return sizes.disconnect();
    D.size(); if (named && opening()) D.name(letters); D.draw(); wake();
  });
  sizes.observe(cloth);
  const bar = () => $('.top').classList.toggle('solid', scrollY > innerHeight - 150); addEventListener('scroll', bar, { passive: true }); bar();
}

/* ---------- venue: the view follows what you're reading */
const view = $('.look-view'); if (view) {
  const rest = () => view.classList.add('all'); document.readyState === 'complete' ? rest() : addEventListener('load', rest); const pics = $$('img', view), steps = $$('.look li'); let busy = false;
  const pick = () => { busy = false; const line = innerHeight * (innerWidth < 800 ? .82 : .6); let at = 0; steps.forEach((s, i) => { if (s.getBoundingClientRect().top < line) at = i; }); pics.forEach((p, i) => p.classList.toggle('on', i === at)); };
  addEventListener('scroll', () => { if (!busy) { busy = true; requestAnimationFrame(pick); } }, { passive: true }); pics.forEach(p => p.loading = 'eager'); pick();
}

/* ---------- weddings: the aisle unrolls as you walk it */
const runner = $('.runner'), says = $$('.hours .said-it,.hours h2'); if (runner && !calm.matches) {
  let queued = false; const roll = () => { queued = false; const r = runner.getBoundingClientRect(); const p = clamp((innerHeight * .8 - r.top) / r.height, .02), end = r.top + p * r.height; const bare = says.map(s => { const b = s.getBoundingClientRect(); return b.top + b.height / 2 > end; }); runner.style.setProperty('--p', p.toFixed(4)); says.forEach((s, i) => s.classList.toggle('bare', bare[i])); };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(roll); } }; addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); roll();
}

/* ---------- weddings: golden hour for a real date */
const when = $('#when'); if (when) {
  const date = $('#date'), pics = $$('.light-stage>img:not(.dl):not(.dr)'), out = $('.light-time'), err = $('#dateErr');
  const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], RATE = m => [0, 5, 6, 7].includes(m) ? 3500 : [1, 8, 11].includes(m) ? 4000 : 4500;
  let sun; const stops = [-45, -4, 22, 46]; // minutes from sunset when each photo is at its best
  const paint = () => {
    const m = +when.value; pics.forEach((p, i) => { p.style.opacity = i ? ease(clamp((m - stops[i - 1]) / (stops[i] - stops[i - 1]))) : 1; });
    const t = clock(sun.set + m); out.textContent = t; when.setAttribute('aria-valuetext', t);
  };
  const [y, m] = today().split('-').map(Number), Y = m >= 9 ? y + 1 : y, first = new Date(Date.UTC(Y, 9, 1)).getUTCDay();
  date.min = today(); date.max = `${y + 4}-12-31`; date.value = `${Y}-10-${1 + (6 - first + 7) % 7 + 14}`;
  const plan = () => {
    const ok = date.value && date.value >= date.min && date.value <= date.max; err.textContent = '';
    if (!ok) { err.textContent = !date.value ? 'Pick a date to see its light and price.' : date.value > date.max ? `Try a date before the end of ${date.max.slice(0, 4)}.` : 'That day has passed. Try one from today on.'; date.setAttribute('aria-invalid', 'true'); ['[data-gold]', '[data-set]', '[data-price]'].forEach(s => $(s).textContent = '–'); $('[data-tip]').textContent = $('[data-season]').textContent = ''; return; }
    date.removeAttribute('aria-invalid'); sun = sunDay(date.value);
    $('[data-gold]').textContent = clock(sun.gold); $('[data-set]').textContent = clock(sun.set); $('[data-tip]').textContent = `Start the ceremony around ${clock(quarter(sun.gold - 40))} and you’ll walk out of it into that light.`;
    $('[data-season]').textContent = `${MON[sun.m]} weddings start at`; $('[data-price]').textContent = '$' + RATE(sun.m).toLocaleString('en-US'); $('[data-ask]').href = 'contact.html?date=' + date.value; paint();
  };
  when.addEventListener('input', paint); date.addEventListener('change', plan); pics.forEach(p => p.loading = 'lazy'); plan();
}

/* ---------- private events: dress the table */
const table = $('.table'); if (table) {
  const form = $('.picks'); const set = () => { const f = new FormData(form); table.dataset.cloth = f.get('cloth'); $$('[data-prices]').forEach(p => p.textContent = '$' + (+p.dataset.prices.split(',')[f.get('day')]).toLocaleString('en-US')); };
  form.addEventListener('change', set); set();
}

/* ---------- gallery */
const walls = $$('.wall'); if (walls.length) {
  // even rows: break the photos where each row lands closest to the target height, uncropped
  const pack = wall => { if (!wall.clientWidth) return;
    const st = getComputedStyle(wall), gap = parseFloat(st.columnGap), W = wall.clientWidth - 2 * parseFloat(st.paddingLeft) - 1, goal = clamp(W * .27, 190, 390);
    const it = $$('a', wall).filter(a => !a.hidden), r = it.map(a => +a.style.getPropertyValue('--r')), best = [0], cut = [0];
    const high = (i, j) => (W - gap * (j - i - 1)) / r.slice(i, j).reduce((a, b) => a + b, 0);
    for (let j = 1; j <= r.length; j++) {
      best[j] = Infinity;
      for (let i = Math.max(0, j - 7); i < j; i++) { const h = high(i, j), c = best[i] + Math.pow(Math.log(h / goal), 2); if (c < best[j]) { best[j] = c; cut[j] = i; } }
    }
    for (let j = r.length; j > 0; j = cut[j]) { const h = Math.min(high(cut[j], j), j === r.length ? goal * 1.6 : Infinity); for (let k = cut[j]; k < j; k++) it[k].style.flex = `0 0 ${Math.floor(r[k] * h * 100) / 100}px`; }
  };
  const eye = new ResizeObserver(es => requestAnimationFrame(() => es.forEach(e => pack(e.target)))); walls.forEach(w => eye.observe(w));
  const links = $$('.wall a'), box = $('.box'), big = $('figure img', box), cap = $('p span', box), num = $('p small', box); let shown = links, at = 0, from = null;
  const show = i => { at = (i + shown.length) % shown.length; const a = shown[at], s = $('img', a); big.removeAttribute('srcset'); big.src = a.href; big.width = s.width; big.setAttribute('width', s.getAttribute('width')); big.setAttribute('height', s.getAttribute('height')); big.alt = s.alt; cap.textContent = s.alt; num.textContent = `${at + 1} of ${shown.length}`; [1, -1].forEach(d => { new Image().src = shown[(at + d + shown.length) % shown.length].href; }); };
  links.forEach(a => a.addEventListener('click', e => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); from = a; show(shown.indexOf(a)); box.showModal(); root.style.overflow = 'hidden'; }));
  box.addEventListener('close', () => { root.style.overflow = ''; (shown[at] || from).focus(); }); $('.x', box).addEventListener('click', () => box.close()); $('.prev', box).addEventListener('click', () => show(at - 1)); $('.next', box).addEventListener('click', () => show(at + 1));
  box.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(at - 1); if (e.key === 'ArrowRight') show(at + 1); }); box.addEventListener('click', e => { if (e.target === box || e.target.tagName === 'FIGURE') box.close(); });
  let x0 = null; box.addEventListener('pointerdown', e => { x0 = e.clientX; }); box.addEventListener('pointerup', e => { if (x0 !== null && Math.abs(e.clientX - x0) > 45) show(at + (e.clientX < x0 ? 1 : -1)); x0 = null; });
  $$('.filters button').forEach(b => b.addEventListener('click', () => { $$('.filters button').forEach(o => o.setAttribute('aria-pressed', o === b)); const go = () => { $$('.set').forEach(s => s.hidden = !!b.dataset.f && s.dataset.c !== b.dataset.f); $$('.part').forEach(p => p.hidden = !$('.set:not([hidden])', p)); shown = links.filter(a => !a.closest('[hidden]')); walls.forEach(pack); }; document.startViewTransition && !calm.matches ? document.startViewTransition(go) : go(); }));
}

/* ---------- visit: the note writes itself into an email */
const reply = $('#reply'); if (reply) {
  const d = new URLSearchParams(location.search).get('date'); if (/^\d{4}-\d\d-\d\d$/.test(d || '')) reply.date.value = d; reply.date.min = today();
  reply.addEventListener('submit', e => {
    e.preventDefault(); const v = n => reply.elements[n].value.trim(), err = $('#replyErr'), miss = ['name', 'reach'].find(n => !v(n)); ['name', 'reach'].forEach(n => reply.elements[n].toggleAttribute('aria-invalid', false));
    if (miss) { err.textContent = miss === 'name' ? 'Tell us who you are first.' : 'Leave a phone number or email so we can answer.'; reply.elements[miss].setAttribute('aria-invalid', 'true'); reply.elements[miss].focus(); return; }
    err.textContent = ''; const day = v('date') ? new Date(v('date') + 'T12:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) : '';
    location.href = 'mailto:southerncharmranchofflorida@gmail.com?subject=' + encodeURIComponent(`${v('name')}: ${v('kind')}${day ? ' on ' + day : ''}`) + '&body=' + encodeURIComponent(`Hi! We are ${v('name')}, planning a ${v('kind')}${v('guests') ? ` for about ${v('guests')} guests` : ''}${day ? `, hopefully on ${day}` : ''}.\n\nReach us at ${v('reach')}.\n`);
    $('#replyNote').textContent = 'Your email app should be open now. If it isn’t, call (904) 796-5354 and we’ll take it down by hand.';
  });
}
