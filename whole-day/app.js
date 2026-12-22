/* Southern Charm Ranch. No libraries: doors, sun, sky and string lights are all in this file. */
(() => {
'use strict';
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;

/* ------------------------------------------------------------------ menu */
const menuBtn = $('.menu-btn');
const setMenu = on => { root.classList.toggle('menu-open', on); menuBtn.setAttribute('aria-expanded', on); };
menuBtn.addEventListener('click', () => setMenu(!root.classList.contains('menu-open')));
$('#nav').addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
addEventListener('keydown', e => { if (e.key === 'Escape' && root.classList.contains('menu-open')) { setMenu(false); menuBtn.focus(); } });

/* ------------------------------------------------------------------ hero: open the doors, then walk through them */
const hero = $('.hero'), stage = $('.stage'), field = $('.field'), barn = $('.hero .barn'),
      copy = $('.hero-copy'), payoff = $('.payoff'), shade = $('.field-shade');
const H = {};
function measureHero() {
  const vw = stage.clientWidth, vh = stage.clientHeight, wide = vw >= vh;
  const u = wide ? Math.max(vh / 1060, vw / 1866) : Math.max(vh / 1262, vw / 1000);
  const ar = 1705 / 922, fw = Math.max(vw, vh * ar) * 1.02, fh = fw / ar;
  Object.assign(H, { vw, vh, u, fw, fh, cy0: vh - 362 * u,
    K: Math.max(vw / (588 * u), vh / (496 * u)) * 1.14,
    f0: Math.max(614 * u / fw, 500 * u / fh) * 1.15, fx1: wide ? .5 : .56 });
  field.style.width = fw + 'px'; field.style.height = fh + 'px'; field.style.transformOrigin = '0 0';
}
function drawHero(p) {
  const { vw, vh, u, fw, fh, cy0, K, f0, fx1 } = H;
  const raw = clamp(p / .62), e = calm ? 0 : raw * raw * (3 - 2 * raw);
  const k = Math.pow(K, e), cy = lerp(cy0, vh / 2, e);
  barn.style.transform = `translate3d(0,${cy - cy0}px,0) scale(${k})`;
  barn.style.opacity = calm ? 1 - clamp((p - .25) / .2) : 1;
  barn.style.visibility = raw >= 1 ? 'hidden' : '';
  // the opening, clipped to the screen: the pasture always has to cover it
  const c = calm && p > .25;
  const L = c ? 0 : Math.max(0, vw / 2 - 307 * u * k), R = vw - L, T = c ? 0 : Math.max(0, cy - 251 * u * k), B = c ? vh : Math.min(vh, cy + 251 * u * k);
  const f = Math.max(Math.exp(Math.log(f0) * (1 - e)), (R - L) / fw * 1.02, (B - T) / fh * 1.02);
  const x = clamp(vw / 2 - lerp(.37, fx1, e) * fw * f, R - fw * f, L), y = clamp(cy - .52 * fh * f, B - fh * f, T);
  field.style.transform = `translate3d(${x}px,${y}px,0) scale(${f})`;
  const out = 1 - clamp(p / .2);
  copy.style.opacity = out; copy.style.transform = calm ? '' : `translate3d(0,${-p * 260}px,0)`;
  copy.style.visibility = out <= 0 ? 'hidden' : '';
  shade.style.opacity = clamp((p - .5) / .2);
  const q = clamp((p - .58) / .16);
  payoff.style.opacity = q; payoff.style.transform = calm ? '' : `translate3d(0,${(1 - q) * 60}px,0)`;
}

/* ------------------------------------------------------------------ the sun in the header keeps time with the page */
const top_ = $('#top'), dialSun = $('#dialSun'), dialLabel = $('#dialLabel');
const days = $$('[data-day]'), marks = [['morning', .16], ['afternoon', .46], ['golden', .8], ['dinner', .92], ['dark', 1]];
let dayPts = [], drift = [];
function measurePage() {
  const y = scrollY;
  dayPts = [[0, 0], ...marks.map(([id, t]) => { const r = document.getElementById(id).getBoundingClientRect(); return [r.top + y + r.height / 2, t]; })];
  drift = innerWidth > 900 && !calm ? $$('[data-drift]').map(el => { el.style.transform = ''; const r = el.getBoundingClientRect(); return { el, mid: r.top + y + r.height / 2, h: r.height, amt: +el.dataset.drift }; }) : ($$('[data-drift]').forEach(el => el.style.transform = ''), []);
}
function drawPage(y) {
  const vh = innerHeight, mid = y + vh * .5;
  let t = 1;
  for (let i = 1; i < dayPts.length; i++) if (mid < dayPts[i][0]) { const [a, ta] = dayPts[i - 1], [b, tb] = dayPts[i]; t = lerp(ta, tb, clamp((mid - a) / (b - a))); break; }
  const s = 1 - t;
  dialSun.setAttribute('cx', (s * s * 6 + 2 * s * t * 66 + t * t * 126).toFixed(1));
  dialSun.setAttribute('cy', (s * s * 35 + 2 * s * t * -19 + t * t * 35).toFixed(1));
  let name = 'Doors open';
  for (const d of days) if (d.getBoundingClientRect().top < vh * .5) name = d.dataset.day;
  if (dialLabel.textContent !== name) dialLabel.textContent = name;
  top_.classList.toggle('night', t >= .97);
  top_.classList.toggle('solid', y > hero.offsetHeight - 90);
  for (const d of drift) { const v = (d.mid - y - vh / 2) / (vh / 2 + d.h / 2); if (v > -1.2 && v < 1.2) d.el.style.transform = `translate3d(0,${(v * d.amt * 1.6).toFixed(1)}px,0)`; }
}

let heroP = -1, seenY = -1, tick = 0;
function frame(now) {
  const dt = Math.min(250, now - tick); tick = now;
  const y = scrollY, span = hero.offsetHeight - stage.clientHeight, target = clamp(y / span);
  if (heroP < 0 || calm && heroP !== target) drawHero(heroP = target); // no easing for reduced motion
  const d = target - heroP;
  if (Math.abs(d) > .0004) { heroP += d * (1 - Math.exp(-dt / 70)); drawHero(heroP); } else if (heroP !== target) { heroP = target; drawHero(heroP); }
  if (y !== seenY) { seenY = y; drawPage(y); }
  if (sky.on) sky.draw();
  if (rope.on) rope.step();
  requestAnimationFrame(frame);
}

/* ------------------------------------------------------------------ the real sun over 5411 State Road 21 */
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
function sunDay(iso) {
  const [y, m, d] = iso.split('-').map(Number), off = offsetMin(Date.UTC(y, m - 1, d, 17)), t0 = Date.UTC(y, m - 1, d) - off * 6e4;
  const alt = min => altitude(t0 + min * 6e4), o = { alt, y, m: m - 1, d, wd: new Date(Date.UTC(y, m - 1, d)).getUTCDay() };
  let prev = alt(0), best = -99;
  for (let i = 1; i < 1440; i++) {
    const a = alt(i);
    if (a > best) { best = a; o.noon = i; }
    if (prev < -.833 && a >= -.833) o.rise = i;
    if (prev > 6 && a <= 6) o.gold = i - 1 + (prev - 6) / (prev - a);
    if (prev > -.833 && a <= -.833) o.set = i - 1 + (prev + .833) / (prev - a);
    if (prev > -13 && a <= -13) o.stars = i;
    prev = a;
  }
  return o;
}
const clock = m => { m = Math.round(m); const h = Math.floor(m / 60) % 24; return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };
const quarter = m => Math.round(m / 15) * 15;

/* ------------------------------------------------------------------ live sky (WebGL) */
const FRAG = `precision highp float;
uniform vec2 R,S;uniform float T,yH,alt,gold,night,glow,px;uniform vec3 cT,cH,cS,cL,cD,amb,M;uniform sampler2D tex;
float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return v;}
void main(){
  vec2 p=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y);
  float h=max(0.,(yH-p.y)/yH);
  vec3 c=mix(cH,cT,pow(smoothstep(0.,.95,h),.72));
  float d=distance(p,S)/R.y,up=smoothstep(-9.,1.,alt);
  c+=cS*(exp(-d*d*26.)*.42+exp(-d*4.2)*.30)*up*(.35+.65*gold);
  vec2 q=vec2((p.x-R.x*.5)/R.y,1.35)/(h*1.15+.16);q.x+=T*.010;q*=1.25;
  float n=fbm(q),n2=fbm(q+vec2(clamp((S.x-p.x)/(R.y*.35),-1.,1.)*.16,-.12));
  float cl=smoothstep(.47,.82,n)*smoothstep(.02,.2,h);
  float calmTop=1.-.62*smoothstep(.62,.05,p.x/R.x)*smoothstep(.42,.75,h);
  c=mix(c,mix(cD,cL,clamp(.5+(n-n2)*3.4,0.,1.)),cl*.82*calmTop);
  vec2 g=floor(p/(px*19.)),gp=fract(p/(px*19.))-vec2(hs(g+3.1),hs(g+8.7))*.8-.1;
  float st=step(.72,hs(g))*exp(-dot(gp,gp)*mix(900.,260.,hs(g+5.)))*(.65+.35*sin(T*1.7+hs(g)*40.));
  c+=vec3(.92,.95,1.)*st*night*(1.-cl)*smoothstep(.05,.4,h);
  c=mix(c,vec3(1.,.97,.86),smoothstep(17.*px,14.5*px,distance(p,S))*smoothstep(-2.5,-.6,alt));
  vec2 w=(p-M.xy)/M.z,uv=w/vec2(1705.,542.);
  if(uv.y>0.&&uv.y<1.&&uv.x>0.&&uv.x<1.){
    vec4 t=texture2D(tex,uv);float l=dot(t.rgb,vec3(.3,.59,.11));
    vec2 e=(w-vec2(205.,128.))/vec2(215.,90.);
    vec3 b=mix(t.rgb,vec3(l)*vec3(.34,.42,.25),exp(-dot(e,e))*(1.-gold)*.94);
    vec2 e2=(w-vec2(230.,215.))/vec2(420.,90.);
    b=mix(b,vec3(dot(b,vec3(.3,.59,.11)))*vec3(.72,.92,.36),exp(-dot(e2,e2))*(1.-gold)*.6);
    vec3 day=pow(b*vec3(.90,1.02,1.2),vec3(.9));
    vec3 r=mix(day,b,gold);
    r=mix(r,vec3(l)*vec3(.62,.78,1.15),night*.62)*amb;
    vec2 a=(w-vec2(917.,160.))/vec2(150.,105.),a2=(w-vec2(1275.,150.))/vec2(120.,62.),a3=(w-vec2(1010.,232.))/vec2(330.,42.);
    r+=t.rgb*vec3(1.,.60,.24)*(exp(-dot(a,a))*1.05+exp(-dot(a2,a2))*2.6+exp(-dot(a3,a3))*.5)*glow;
    c=mix(c,r,t.a);
  }
  float bl=0.;
  for(int i=0;i<15;i++){float k=float(i)/14.;vec2 v=vec2(mix(1141.,1379.,k),mix(108.,121.,k));float z=distance(w,v);bl+=exp(-z*z/9.)*1.1+exp(-z*.12)*.10;}
  bl+=exp(-dot(w-vec2(848.,83.),w-vec2(848.,83.))/14.)+exp(-dot(w-vec2(986.,83.),w-vec2(986.,83.))/14.);
  bl+=.22*(exp(-distance(w,vec2(848.,96.))*.05)+exp(-distance(w,vec2(986.,96.))*.05));
  c+=vec3(1.,.70,.34)*bl*glow;
  c+=(hs(gl_FragCoord.xy+T)-.5)/160.;
  gl_FragColor=vec4(c,1.);
}`;
// how the light looks at each solar altitude: top, horizon, sun, cloud lit, cloud shade, ground light, gold, night, barn lights
const LIGHT = [
  [60, [.13,.37,.68], [.72,.86,.95], [1,.98,.92], [1,1,1], [.70,.79,.88], [1.02,1.02,1.02], 0, 0, 0],
  [22, [.17,.40,.69], [.80,.89,.92], [1,.95,.82], [1,.99,.96], [.68,.76,.84], [1,.99,.97], .12, 0, 0],
  [6,  [.25,.42,.65], [.99,.83,.55], [1,.80,.42], [1,.89,.70], [.58,.58,.67], [1.04,.98,.90], .92, 0, 0],
  [1,  [.27,.33,.56], [1,.66,.30], [1,.60,.22], [1,.70,.42], [.44,.38,.53], [.94,.80,.68], 1, 0, .22],
  [-3, [.17,.21,.44], [.95,.49,.31], [1,.42,.20], [.96,.49,.39], [.27,.24,.41], [.52,.43,.50], .75, .05, .7],
  [-7, [.09,.12,.29], [.52,.31,.42], [.7,.3,.3], [.43,.28,.42], [.14,.14,.28], [.27,.26,.40], .3, .45, 1],
  [-12,[.045,.065,.17], [.15,.16,.31], [.2,.2,.3], [.14,.15,.28], [.06,.07,.16], [.14,.16,.27], 0, .92, 1],
  [-18,[.025,.04,.11], [.07,.09,.20], [.1,.1,.2], [.09,.10,.20], [.04,.05,.11], [.11,.13,.23], 0, 1, 1]];
function lightAt(a) {
  if (a >= LIGHT[0][0]) return LIGHT[0].slice(1);
  for (let i = 1; i < LIGHT.length; i++) if (a >= LIGHT[i][0]) { const A = LIGHT[i], B = LIGHT[i - 1], t = (a - A[0]) / (B[0] - A[0]); return A.slice(1).map((v, j) => Array.isArray(v) ? v.map((c, n) => lerp(c, B[j + 1][n], t)) : lerp(v, B[j + 1], t)); }
  return LIGHT[LIGHT.length - 1].slice(1);
}

const skyBox = $('#sky'), skyCv = $('#skyCanvas'), arcSvg = $('#arc'), arcPath = $('#arcPath'), sunBtn = $('#sun'), sunTime = $('#sunTime'), jumps = $$('.jumps button');
let day = null, cur = 0, goal = 0, arrived = false;
const G = {};
function measureSky() {
  const w = skyBox.clientWidth, h = skyBox.clientHeight, wide = w > h * .95;
  const yH = h * (wide ? .66 : .62), s = Math.max(w / 1705, (h - yH) / 425, w / (wide ? 1705 : 760)), cx = wide ? 852 : 940;
  Object.assign(G, { w, h, yH, s, ox: clamp(w / 2 - cx * s, w - 1705 * s, 0), oy: yH - 112 * s, xR: w * .94, xS: wide ? Math.max(w * .09, w / 2 - cx * s + 208 * s) : w * .17, top: wide ? h * .36 : h * .34 });
  drawArc();
}
const sunXY = m => { const a = day.alt(m), t = (m - day.rise) / (day.set - day.rise);
  return [clamp(lerp(G.xR, G.xS, t), 30, G.w - 30), a >= 0 ? G.yH - Math.pow(a / 90, .62) * (G.yH - G.top) : G.yH + Math.min(74, -a * 6), a]; };
function drawArc() {
  if (!day || !G.w) return;
  arcSvg.setAttribute('viewBox', `0 0 ${G.w} ${G.h}`);
  let s = ''; for (let i = 0; i <= 60; i++) { const [x, y] = sunXY(lerp(day.rise, day.set, i / 60)); s += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1); }
  arcPath.setAttribute('d', s);
}
const phase = a => a > 6 ? 'noon' : a > .4 ? 'gold' : a > -7 ? 'set' : 'stars';
const phaseName = { noon: 'daylight', gold: 'golden hour', set: 'sunset', stars: 'stars out' };
const goldMid = () => lerp(day.gold, day.set, .42);
function setGoal(m, snap) {
  goal = clamp(m, day.rise + 10, day.stars + 6); if (snap || calm) cur = goal;
  const ph = goal < day.noon ? 'noon' : phase(day.alt(goal));
  jumps.forEach(b => b.setAttribute('aria-pressed', b.dataset.jump === ph));
  sunBtn.setAttribute('aria-valuenow', Math.round(goal)); sunBtn.setAttribute('aria-valuetext', `${clock(goal)}, ${phaseName[ph]}`);
}
const sky = { on: false, gl: null, last: 0,
  init() {
    const gl = skyCv.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' }); if (!gl) return;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    try {
      const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr); gl.useProgram(pr);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'a'), 2, gl.FLOAT, false, 0, 0);
      this.U = {}; for (const n of ['R', 'S', 'T', 'yH', 'alt', 'gold', 'night', 'glow', 'px', 'cT', 'cH', 'cS', 'cL', 'cD', 'amb', 'M']) this.U[n] = gl.getUniformLocation(pr, n);
    } catch (e) { console.warn('Sky shader unavailable, showing the photo instead.', e); return; }
    const img = new Image(); img.src = innerWidth > 900 ? 'images/ranch-cut-1705.webp' : 'images/ranch-cut-1000.webp';
    img.onload = () => {
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      this.gl = gl; this.size(); skyBox.classList.add('sky-live');
    };
    skyCv.addEventListener('webglcontextlost', e => { e.preventDefault(); this.gl = null; skyBox.classList.remove('sky-live'); });
  },
  size() { if (!this.gl) return; this.pr = Math.min(devicePixelRatio || 1, innerWidth > 900 ? 1.5 : 1.75); skyCv.width = Math.round(G.w * this.pr); skyCv.height = Math.round(G.h * this.pr); this.gl.viewport(0, 0, skyCv.width, skyCv.height); },
  draw() {
    const now = performance.now(); if (now - this.last < 30) return; const dt = Math.min(250, now - this.last); this.last = now;
    if (!day) return;
    cur += (goal - cur) * (1 - Math.exp(-dt / (drag ? 45 : 420))); if (Math.abs(goal - cur) < .3) cur = goal;
    const [x, y, a] = sunXY(cur);
    sunBtn.style.transform = `translate3d(${x}px,${y}px,0)`; const tx = clock(cur); if (sunTime.textContent !== tx) sunTime.textContent = tx;
    const gl = this.gl; if (!gl) return; const p = this.pr, U = this.U, [cT, cH, cS, cL, cD, amb, gold, night, glow] = lightAt(a);
    gl.uniform2f(U.R, skyCv.width, skyCv.height); gl.uniform2f(U.S, x * p, y * p); gl.uniform1f(U.T, calm ? 40 : 40 + now / 1000); gl.uniform1f(U.yH, G.yH * p); gl.uniform1f(U.alt, a);
    gl.uniform1f(U.gold, gold); gl.uniform1f(U.night, night); gl.uniform1f(U.glow, glow); gl.uniform1f(U.px, p);
    gl.uniform3fv(U.cT, cT); gl.uniform3fv(U.cH, cH); gl.uniform3fv(U.cS, cS); gl.uniform3fv(U.cL, cL); gl.uniform3fv(U.cD, cD); gl.uniform3fv(U.amb, amb); gl.uniform3f(U.M, G.ox * p, G.oy * p, G.s * p);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  } };

let drag = false;
const dragTo = e => { const r = skyBox.getBoundingClientRect(), t = (G.xR - (e.clientX - r.left)) / (G.xR - G.xS); setGoal(day.rise + t * (day.set - day.rise)); };
sunBtn.addEventListener('pointerdown', e => { drag = true; sunBtn.setPointerCapture(e.pointerId); });
sunBtn.addEventListener('pointermove', e => { if (drag) dragTo(e); });
for (const ev of ['pointerup', 'pointercancel']) sunBtn.addEventListener(ev, () => { drag = false; });
sunBtn.addEventListener('keydown', e => { const k = { ArrowRight: 10, ArrowUp: 10, ArrowLeft: -10, ArrowDown: -10, PageUp: 60, PageDown: -60 }[e.key]; if (k) { e.preventDefault(); setGoal(goal + k); } });
jumps.forEach(b => b.addEventListener('click', () => setGoal({ noon: day.noon, gold: goldMid(), set: day.set, stars: day.stars }[b.dataset.jump])));

/* ------------------------------------------------------------------ planner: date in, light and rate out */
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const SEASON = { off: ['off-peak season', 3500], val: ['value season', 4000], peak: ['peak season', 4500] };
const seasonOf = m => [0, 5, 6, 7].includes(m) ? 'off' : [1, 8, 11].includes(m) ? 'val' : 'peak';
const EVENT = { 3: [500, 700, 900], 6: [700, 900, 1100], 8: [900, 1100, 1300] };
const dateIn = $('#date'), money = n => '$' + n.toLocaleString('en-US');
const nyToday = () => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(Date.now()).map(x => [x.type, x.value])); return `${p.year}-${p.month}-${p.day}`; };
const swap = (el, txt) => { if (el.textContent === txt) return; el.textContent = txt; el.classList.remove('roll'); void el.offsetWidth; el.classList.add('roll'); };
function plan() {
  const kind = $('[name=kind]:checked').value, hrs = +$('[name=hours]:checked').value;
  $('#hoursField').hidden = kind !== 'party';
  const ok = dateIn.value && dateIn.value >= dateIn.min && dateIn.value <= dateIn.max;
  clearTimeout(plan.t); if (ok) { $('#planner').classList.remove('stale'); $('#dateErr').textContent = ''; dateIn.removeAttribute('aria-invalid'); }
  else { // wait until they stop typing, then say so and hide the old answer
    plan.t = setTimeout(() => {
      $('#planner').classList.add('stale'); dateIn.setAttribute('aria-invalid', 'true');
      $('#dateErr').textContent = dateIn.value && dateIn.value > dateIn.max ? `We’re only looking as far as ${dateIn.max.slice(0, 4)}. Try a closer date.` : dateIn.value ? 'That day has passed. Try one from today on.' : 'Pick a date to see its light and its price.';
    }, 700);
    return;
  }
  const was = day, ph = was && goal ? (goal < was.noon ? 'noon' : phase(was.alt(goal))) : 'gold';
  day = sunDay(dateIn.value); drawArc();
  if (!was) setGoal(day.noon, true); else if (arrived) setGoal({ noon: day.noon, gold: goldMid(), set: day.set, stars: day.stars }[ph]);
  const name = `${WEEK[day.wd]}, ${MONTHS[day.m]} ${day.d}, ${day.y}`;
  swap($('#outGold'), clock(day.gold)); swap($('#outSet'), clock(day.set));
  let price, label, note;
  if (kind === 'wedding') {
    const [s, p] = SEASON[seasonOf(day.m)]; price = p; label = `${MONTHS[day.m]} is ${s}, starting at`;
    note = 'The entire day, both suites, tables and chairs, and nobody else on the property.';
    $('#outTip').textContent = `Start the ceremony around ${clock(quarter(day.gold - 40))} and you’ll walk out of it into that light.`;
  } else {
    price = EVENT[hrs][day.wd === 6 ? 2 : day.wd === 0 || day.wd === 5 ? 1 : 0]; label = `${WEEK[day.wd]}, ${hrs} hours, starting at`;
    note = 'Plus a free hour to set up and a free hour to clean up.' + (day.wd === 0 || day.wd > 4 ? ' Weekends depend on wedding bookings.' : '');
    $('#outTip').textContent = `Start your ${hrs} hours around ${clock(quarter(day.set - hrs * 30))} and sunset lands right in the middle.`;
  }
  $('#outSeason').textContent = label; swap($('#outPrice'), money(price)); $('#outNote').textContent = note;
  $('#mailDate').href = 'mailto:southerncharmranchofflorida@gmail.com?subject=' + encodeURIComponent(`Is ${name} open?`) + '&body=' + encodeURIComponent(`Hi! We're planning a ${kind === 'wedding' ? 'wedding' : `private event (${hrs} hours)`} and wondering if ${name} is open.\n\nName:\nPhone:\nGuest count:\n`);
  $$('#year li').forEach(li => li.classList.toggle('picked', kind === 'wedding' && +li.dataset.m === day.m));
}
function defaultDate() { // third Saturday of next October
  const [y, m] = nyToday().split('-').map(Number), Y = m >= 9 ? y + 1 : y, first = new Date(Date.UTC(Y, 9, 1)).getUTCDay();
  return `${Y}-10-${String(1 + (6 - first + 7) % 7 + 14).padStart(2, '0')}`;
}
dateIn.min = nyToday(); dateIn.max = `${+nyToday().slice(0, 4) + 4}-12-31`; dateIn.value = defaultDate();
$('.p-form').addEventListener('input', plan);

/* ------------------------------------------------------------------ change the linens */
const dinner = $('#dinner'), sets = $$('.swatches button');
sets.forEach(b => b.addEventListener('click', () => {
  const now = $('.look.on'), next = $(`.look[data-name=${b.dataset.set}]`); if (now === next) return;
  $$('.look.was').forEach(l => l.classList.remove('was'));
  now.classList.replace('on', 'was'); next.classList.add('on');
  dinner.dataset.look = b.dataset.set; sets.forEach(s => s.setAttribute('aria-pressed', s === b));
  setTimeout(() => now.classList.remove('was'), 1100);
}));

/* ------------------------------------------------------------------ string lights: real rope physics, one pull cord */
const dark = $('#dark'), dStage = $('#darkStage'), cv = $('#lights'), cx = cv.getContext('2d'), cord = $('#cord');
const glowSprite = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 2, 64, 64, 64); r.addColorStop(0, 'rgba(255,236,190,1)'); r.addColorStop(.09, 'rgba(255,205,120,.95)'); r.addColorStop(.22, 'rgba(255,170,70,.34)'); r.addColorStop(.55, 'rgba(255,140,50,.09)'); r.addColorStop(1, 'rgba(255,130,40,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return c; })();
const rope = { on: false, ropes: [], lit: false, t0: 0, mx: -999, my: -999, vx: 0, vy: 0,
  build() {
    const w = this.w = dStage.clientWidth, h = this.h = dStage.clientHeight, d = this.d = Math.min(devicePixelRatio || 1, 2);
    cv.width = w * d; cv.height = h * d;
    const small = w < 700, defs = small ? [[-.06, .16, 1.06, .09, 1.07], [-.06, .30, 1.06, .20, 1.08]] : [[-.03, .13, .5, -.03, 1.07], [.5, -.03, 1.03, .15, 1.07], [-.03, .33, 1.03, .08, 1.035]];
    let id = 0;
    this.ropes = defs.map(([x0, y0, x1, y1, slack]) => {
      const ax = x0 * w, ay = y0 * h, bx = x1 * w, by = y1 * h, L = Math.hypot(bx - ax, by - ay), n = Math.max(12, Math.round(L / 34)), seg = L * slack / n, pts = [];
      for (let i = 0; i <= n; i++) { const t = i / n, x = lerp(ax, bx, t), y = lerp(ay, by, t) + Math.sin(Math.PI * t) * L * .1; pts.push({ x, y, px: x, py: y, pin: i === 0 || i === n, bulb: i % 2 === 1 && i < n, id: i % 2 === 1 ? id++ : -1 }); }
      return { pts, seg };
    });
    for (let i = 0; i < 160; i++) this.solve();
  },
  solve() {
    for (const { pts, seg } of this.ropes) {
      for (const p of pts) { if (p.pin) continue; const vx = (p.x - p.px) * .986, vy = (p.y - p.py) * .986; p.px = p.x; p.py = p.y; p.x += vx; p.y += vy + .22;
        const dx = p.x - this.mx, dy = p.y - this.my, q = dx * dx + dy * dy; if (q < 8100) { const f = 1 - Math.sqrt(q) / 90; p.x += this.vx * f * .16; p.y += this.vy * f * .16; } }
      for (let k = 0; k < 7; k++) for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, m = (l - seg) / l; if (a.pin) { b.x -= dx * m; b.y -= dy * m; } else if (b.pin) { a.x += dx * m; a.y += dy * m; } else { a.x += dx * m * .5; a.y += dy * m * .5; b.x -= dx * m * .5; b.y -= dy * m * .5; } }
    }
    this.vx *= .8; this.vy *= .8;
  },
  step() {
    if (!calm) this.solve();
    const now = performance.now(), { d } = this; cx.setTransform(d, 0, 0, d, 0, 0); cx.clearRect(0, 0, this.w, this.h);
    for (const { pts } of this.ropes) {
      cx.beginPath(); cx.moveTo(pts[0].x, pts[0].y); for (let i = 1; i < pts.length - 1; i++) cx.quadraticCurveTo(pts[i].x, pts[i].y, (pts[i].x + pts[i + 1].x) / 2, (pts[i].y + pts[i + 1].y) / 2); cx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
      cx.strokeStyle = this.lit ? '#0a0a0c' : '#39425a'; cx.lineWidth = 2; cx.stroke();
      for (const p of pts) { if (!p.bulb) continue;
        const sx = clamp((p.x - p.px) * -2.2, -8, 8), bx = p.x + sx, by = p.y + 15; let a = 0;
        if (this.lit) { const t = calm ? 9999 : now - this.t0 - p.id * 42; a = t < 0 ? 0 : t < 260 ? (Math.sin(t * .09) > 0 ? .75 : .15) : 1; }
        cx.lineWidth = 1.6; cx.beginPath(); cx.moveTo(p.x, p.y); cx.lineTo(bx, by - 5); cx.stroke();
        if (a > 0) { cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = a; cx.drawImage(glowSprite, bx - 50, by - 50, 100, 100); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; }
        cx.beginPath(); cx.ellipse(bx, by + 1, 4.6, 6.4, 0, 0, 7); cx.fillStyle = a > .5 ? '#fff3d2' : '#4b5672'; cx.fill(); }
    }
  },
  toggle(on) { this.lit = on; this.t0 = performance.now(); dark.classList.toggle('lit', on); cord.setAttribute('aria-pressed', on); $('.cord-label').textContent = on ? 'Lights on' : 'Pull for lights';
    for (const { pts } of this.ropes) for (const p of pts) if (!p.pin) { p.py -= 1.2 + Math.random() * 2.2; p.px += Math.random() * 2 - 1; } } };
let touched = false;
cord.addEventListener('click', () => { touched = true; cord.classList.add('pull'); setTimeout(() => cord.classList.remove('pull'), 170); setTimeout(() => rope.toggle(!rope.lit), 110); });
dStage.addEventListener('pointermove', e => { const r = dStage.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; if (rope.mx > -900) { rope.vx = clamp(x - rope.mx, -26, 26); rope.vy = clamp(y - rope.my, -26, 26); } rope.mx = x; rope.my = y; });
dStage.addEventListener('pointerleave', () => { rope.mx = -999; });

/* ------------------------------------------------------------------ what runs when */
const watch = (el, fn, o) => new IntersectionObserver(es => es.forEach(fn), o).observe(el);
watch(skyBox, e => { sky.on = e.isIntersecting; }, { rootMargin: '80px' });
watch(skyBox, e => { if (e.isIntersecting && !arrived) { arrived = true; setTimeout(() => { if (!drag) setGoal(goldMid()); }, 450); } }, { threshold: .45 });
watch(skyBox, (e) => { if (e.isIntersecting && !sky.started) { sky.started = true; sky.init(); } }, { rootMargin: '1400px' });
watch(dStage, e => { rope.on = e.isIntersecting; }, { rootMargin: '40px' });
let nudge; watch(dStage, e => { clearTimeout(nudge); if (e.isIntersecting && !touched) nudge = setTimeout(() => { if (!touched && !rope.lit) rope.toggle(true); }, 4200); }, { threshold: .55 });
const tour = $('#tour'), tourBtn = $('#tourBtn');
watch(tour, e => tour.classList.toggle('ajar', e.isIntersecting), { threshold: .5 });
for (const [a, b] of [['pointerenter', 'pointerleave'], ['focus', 'blur']]) { tourBtn.addEventListener(a, () => tour.classList.add('open')); tourBtn.addEventListener(b, () => tour.classList.remove('open')); }

const today = sunDay(nyToday()), nowMin = (Date.now() - Date.UTC(today.y, today.m, today.d)) / 6e4 + offsetMin(Date.now());
$('#tonight').textContent = nowMin < today.set ? `The sun sets over the ranch at ${clock(today.set)} tonight.` : `The sun set over the ranch at ${clock(today.set)} tonight.`;
$('#yr').textContent = today.y;

let W = 0;
function measure() { measureHero(); measurePage(); measureSky(); sky.size(); rope.build(); heroP = -1; seenY = -1; drawHero(clamp(scrollY / (hero.offsetHeight - stage.clientHeight))); }
addEventListener('resize', () => { if (innerWidth === W && Math.abs(stage.clientHeight - H.vh) < 2) return; W = innerWidth; measure(); });
addEventListener('load', () => { measurePage(); seenY = -1; });
if (document.fonts) document.fonts.ready.then(() => { measurePage(); seenY = -1; });
W = innerWidth; plan(); measure();
requestAnimationFrame(frame);
setTimeout(() => hero.classList.add('open'), scrollY > 40 || calm ? 0 : 420);
})();
