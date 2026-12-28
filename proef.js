{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const klem = (v, a, b) => Math.min(Math.max(v, a), b);
const plek = (e, el, W, H) => { const r = el.getBoundingClientRect(); return { x: klem((e.clientX - r.left) / r.width * W, 0, W), y: klem((e.clientY - r.top) / r.height * H, 0, H) } };

// De mini-app: links de Mac, rechts het blad.
const scherm = $('#scherm'), blad = $('#blad'), dingen = $('#dingen');
let dia = 0, kader = { x: 600, y: 190, w: 300, h: 290 }, pagina = 0, pen = '#1f3f99', vorig = [];
let bladen = [[...$('#start').innerHTML.matchAll(/<g[^>]*>(.*?)<\/g>/gs)].map((m, i) => ({ html: m[1], vast: !i, onder: [345, 0, 424, 500][i] }))];
const bewaar = () => { vorig.push({ bladen: bladen.map(b => [...b]), pagina }); if (vorig.length > 60) vorig.shift() };
const toon = () => {
  dingen.innerHTML = bladen[pagina].map((d, i) => `<g data-i="${i}">${d.html}</g>`).join('');
  $('#nr').textContent = `${pagina + 1} / ${bladen.length}`; $('#vorige').disabled = !pagina; $('#volgende').disabled = pagina === bladen.length - 1; $('#terug').disabled = !vorig.length;
};
const kaderTonen = () => {
  const { x, y, w, h } = kader, k = $('#kader');
  for (const [n, v] of Object.entries({ x, y, width: w, height: h })) k.setAttribute(n, v);
  $('#dim').setAttribute('d', `M0 0h960v640H0zM${x} ${y}h${w}v${h}h${-w}z`);
};
const knip = (b, nieuwBlad) => {
  bewaar();
  const w = nieuwBlad ? 576 : Math.min(klem(b.w * .95, 220, 576), b.w * 640 / b.h), h = b.h * w / b.w;
  let y = Math.max(20, ...bladen[pagina].map(d => d.onder || 0)) + 22;
  if (nieuwBlad || y + h > 680) { bladen.splice(++pagina, 0, []); y = 42 }
  bladen[pagina].push({ vast: true, onder: y + h, html: `<svg x="32" y="${y}" width="${w}" height="${h}" viewBox="${b.x} ${b.y} ${b.w} ${b.h}"><use href="#d${dia}" width="960" height="640"/></svg>` });
  toon();
};
let van = null, oud;
scherm.onpointerdown = e => { if (e.button) return; oud = kader; van = plek(e, scherm, 960, 640); scherm.setPointerCapture(e.pointerId) };
scherm.onpointermove = e => { if (!van) return; const p = plek(e, scherm, 960, 640); kader = { x: Math.min(p.x, van.x), y: Math.min(p.y, van.y), w: Math.abs(p.x - van.x), h: Math.abs(p.y - van.y) }; kaderTonen() };
scherm.onpointerup = () => { if (!van) return; van = null; if (kader !== oud && kader.w > 26 && kader.h > 26) knip(kader); else { kader = oud; kaderTonen() } };
scherm.onpointercancel = () => { if (van) { van = null; kader = oud; kaderTonen() } };
const DIA = { x: 222, y: 108, w: 686, h: 428.75 };
$$('.dia').forEach(b => b.onclick = () => {
  const nieuw = +b.dataset.d, anders = nieuw !== dia; dia = nieuw; $('#nu').setAttribute('href', '#d' + dia);
  kader = [{ x: 600, y: 190, w: 300, h: 290 }, { x: 540, y: 205, w: 330, h: 290 }, { x: 370, y: 140, w: 330, h: 250 }][dia]; kaderTonen();
  if (anders && $('#volg').getAttribute('aria-pressed') === 'true') knip(DIA, true);
});
$('#volg').onclick = e => { const aan = e.target.getAttribute('aria-pressed') !== 'true'; e.target.setAttribute('aria-pressed', aan); if (aan) knip(DIA, true) };
$('#heel').onclick = () => knip({ x: 0, y: 0, w: 960, h: 640 });
$('#terug').onclick = () => { const v = vorig.pop(); if (v) { bladen = v.bladen; pagina = v.pagina; toon() } };
$('#vorige').onclick = () => { pagina--; toon() }; $('#volgende').onclick = () => { pagina++; toon() };
$$('.pennen button').forEach(b => { b.style.setProperty('--c', b.dataset.p === 'gom' ? 'transparent' : b.dataset.p); b.onclick = () => { pen = b.dataset.p; $$('.pennen button').forEach(a => a.setAttribute('aria-pressed', a === b)) } });
let trek = null, gomt = false;
const gom = e => { const g = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('#dingen > g'); if (g && !bladen[pagina][g.dataset.i].vast) { bladen[pagina].splice(g.dataset.i, 1); toon() } };
blad.onpointerdown = e => {
  if (e.button) return; bewaar(); blad.setPointerCapture(e.pointerId);
  if (pen === 'gom') { gomt = true; return gom(e) }
  const p = plek(e, blad, 640, 760); trek = { p: [p], html: '' }; bladen[pagina].push(trek); teken();
};
const teken = () => {
  const p = trek.p, f = n => n.toFixed(1); let d = `M${f(p[0].x)} ${f(p[0].y)}`;
  for (let i = 1; i < p.length - 1; i++) d += `Q${f(p[i].x)} ${f(p[i].y)} ${f((p[i].x + p[i + 1].x) / 2)} ${f((p[i].y + p[i + 1].y) / 2)}`;
  trek.onder = Math.max(...p.map(q => q.y));
  const l = p[p.length - 1]; d += `L${f(l.x + .1)} ${f(l.y)}`;
  trek.html = `<path d="${d}" stroke="${pen}" ${pen === '#ffd43a' ? 'class="stift" stroke-width="22" opacity=".6"' : 'stroke-width="3.2"'}/>`; toon();
};
blad.onpointermove = e => { if (gomt) return gom(e); if (!trek) return; for (const c of e.getCoalescedEvents?.() ?? [e]) trek.p.push(plek(c, blad, 640, 760)); if (trek.p.length > 1) teken() };
blad.onpointerup = () => { trek = null; gomt = false };
// Op een telefoon wint verticaal scrollen: dan verdwijnt de begonnen trek weer. Een Apple Pencil schrijft altijd.
blad.onpointercancel = () => { if (trek || gomt) { trek = null; gomt = false; $('#terug').onclick() } };
blad.addEventListener('touchstart', e => { if (e.touches[0].touchType === 'stylus') e.preventDefault() }, { passive: false });
kaderTonen(); toon();

// Whiteboard: slepen en zoomen.
const bord = $('#bord'), beeld = $('#bordbeeld'), B = [2860, 1520];
let z = .6, bx = 0, by = 0, greep = null;
const past = () => Math.min((bord.clientWidth - 24) / B[0], (bord.clientHeight - 24) / B[1]);
const bordTonen = () => {
  const [w, h] = [bord.clientWidth, bord.clientHeight], mx = w * .5, my = h * .5;
  bx = klem(bx, mx - B[0] * z, mx); by = klem(by, my - B[1] * z, my);
  beeld.style.transform = `translate(${bx}px,${by}px) scale(${z})`;
  let s = 60 * z; while (s < 18) s *= 2; bord.style.backgroundSize = `${s}px ${s}px`; bord.style.backgroundPosition = `${bx}px ${by}px`;
  $('#procent').textContent = Math.round(z * 100) + '%';
};
const zoom = n => { const [mx, my] = [bord.clientWidth / 2, bord.clientHeight / 2]; n = klem(n, .1, 1.4); bx = mx - (mx - bx) * n / z; by = my - (my - by) * n / z; z = n; bordTonen() };
const midden = n => { z = n; bx = (bord.clientWidth - B[0] * z) / 2; by = (bord.clientHeight - B[1] * z) / 2; bordTonen() };
bord.onpointerdown = e => { if (e.button || e.target.closest('.zoom')) return; greep = { x: e.clientX - bx, y: e.clientY - by }; bord.setPointerCapture(e.pointerId) };
bord.onpointermove = e => { if (greep) { bx = e.clientX - greep.x; by = e.clientY - greep.y; bordTonen() } };
bord.onpointerup = bord.onpointercancel = () => { greep = null };
bord.onkeydown = e => { const s = { ArrowLeft: [80, 0], ArrowRight: [-80, 0], ArrowUp: [0, 80], ArrowDown: [0, -80] }[e.key]; if (s) { e.preventDefault(); bx += s[0]; by += s[1]; bordTonen() } };
$('.zoom').onclick = e => { const s = e.target.dataset.z; if (s === '0') midden(past()); else if (s) zoom(z * (s > 0 ? 1.35 : 1 / 1.35)) };
midden(Math.max(past(), .42)); addEventListener('resize', bordTonen);

// Afplakken, oefenen en luisteren.
$('#stroken').onclick = e => { const b = e.target.closest('.strook'); if (b) b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true') };
const kaarten = [...$('#kaarten').content.children].map(k => ({ html: k.innerHTML, niveau: 0 })), dagen = [0, 1, 3, 7, 16, 35];
let beurt = 0;
const knop = n => $(`[data-k=${n}]`), kaart = open => {
  $('#vraag').innerHTML = kaarten[beurt].html; $('#vraag .strook').classList.add(open ? 'open' : 'dicht'); $('#vraag .strook .vh').hidden = !open;
  knop('kijk').hidden = open; knop('ja').hidden = knop('nee').hidden = !open; if (open) $('#wanneer').textContent = '';
};
$('#kaartknoppen').onclick = e => {
  const k = e.target.dataset.k; if (!k) return; if (k === 'kijk') { kaart(true); return knop('ja').focus({ preventScroll: true }) }
  const c = kaarten[beurt]; c.niveau = k === 'ja' ? Math.min(c.niveau + 1, 5) : 0; const d = dagen[c.niveau];
  $('#wanneer').textContent = d ? d === 1 ? TAAL.morgen : TAAL.dagen.replace('#', d) : TAAL.straks;
  beurt = (beurt + 1) % kaarten.length; kaart(false); knop('kijk').focus({ preventScroll: true });
};
kaart(false);
$('#les').onclick = $('#uit').onclick = e => {
  const b = e.target.closest('[data-t]'); if (!b) return; const t = +b.dataset.t;
  $$('#les [data-t],#uit [data-t]').forEach(a => a.setAttribute('aria-pressed', a.dataset.t === b.dataset.t));
  $('#tijd').textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; $('#stand').style.left = t / 27.1 + '%';
};

// Filmpje: speelt alleen als het in beeld is, en niet vanzelf voor wie liever weinig beweging ziet.
const film = $('#film');
if (film) {
  const k = $('#filmknop'); let zelfGestopt = matchMedia('(prefers-reduced-motion:reduce)').matches;
  film.onplay = () => { k.textContent = k.dataset.stop }; film.onpause = () => { k.textContent = k.dataset.speel };
  k.onclick = () => { zelfGestopt = !film.paused; zelfGestopt ? film.pause() : film.play() };
  new IntersectionObserver(([e]) => { if (!e.isIntersecting) film.pause(); else if (!zelfGestopt) film.play().catch(() => {}) }, { threshold: .4 }).observe(film);
}

// Donker papier: het blad verandert, de inkt schuift mee zoals in de app.
$('.tinten').onclick = e => {
  const b = e.target.closest('button'), n = $('#nacht'); if (!b) return;
  $$('.tinten button').forEach(a => a.setAttribute('aria-pressed', a === b));
  n.style.setProperty('--t', b.dataset.n || '#fff'); n.classList.toggle('donker', !!b.dataset.n);
};

// Selectie: verslepen, draaien, groter maken.
const vel = $('#vel'), keuze = $('#keuze'), kleuren = ['#1f3f99', '#d2352b', '#1e8e4e', '#7a3fc4']; let kl = 0;
const st = { x: 0, y: 0, hoek: -.05, maat: 1, spiegel: 1 }; let doet = null;
const zet = () => {
  keuze.style.transform = `translate(${st.x}px,${st.y}px) rotate(${st.hoek}rad) scale(${st.maat})`; $('.menu').style.transform = `translateX(-50%) scale(${1 / st.maat})`;
  $('.zon').style.transform = `scaleX(${st.spiegel})`; $('.inhoud').style.flexDirection = st.spiegel < 0 ? 'row-reverse' : 'row';
};
const hart = () => { const r = vel.getBoundingClientRect(); return { x: r.left + st.x + keuze.offsetWidth / 2, y: r.top + st.y + keuze.offsetHeight / 2 } };
const binnen = () => { st.x = klem(st.x, -keuze.offsetWidth * .3, vel.clientWidth - keuze.offsetWidth * .7); st.y = klem(st.y, 96, vel.clientHeight - keuze.offsetHeight * .8) };
keuze.onpointerdown = e => { if (e.button || e.target.closest('.menu')) return; const h = hart(); doet = { wat: e.target.closest('.greep')?.dataset.g, x: e.clientX - st.x, y: e.clientY - st.y, d: Math.hypot(e.clientX - h.x, e.clientY - h.y) / st.maat }; keuze.setPointerCapture(e.pointerId) };
keuze.onpointermove = e => {
  if (!doet) return; const h = hart(), dx = e.clientX - h.x, dy = e.clientY - h.y;
  if (doet.wat === 'draai') { st.hoek = Math.atan2(dy, dx) + Math.PI / 2; if (Math.abs(st.hoek) < .05) st.hoek = 0 }
  else if (doet.wat === 'groot') st.maat = klem(Math.hypot(dx, dy) / doet.d, .55, 1.35);
  else { st.x = e.clientX - doet.x; st.y = e.clientY - doet.y; binnen() }
  zet();
};
keuze.onpointerup = keuze.onpointercancel = () => { doet = null };
keuze.onkeydown = e => { if (e.target !== keuze) return; const s = { ArrowLeft: [-14, 0], ArrowRight: [14, 0], ArrowUp: [0, -14], ArrowDown: [0, 14] }[e.key]; if (s) { e.preventDefault(); st.x += s[0]; st.y += s[1]; binnen(); zet() } };
$('.menu').onclick = e => {
  const m = e.target.dataset.m;
  if (m === 'kleur') { vel.style.color = kleuren[kl = (kl + 1) % 4]; $('.zon').style.stroke = kl ? kleuren[kl] : '' }
  if (m === 'spiegel') { st.spiegel *= -1; zet() }
  if (m === 'tekst') e.target.setAttribute('aria-pressed', keuze.classList.toggle('typt'));
};
st.x = (vel.clientWidth - keuze.offsetWidth) / 2; st.y = (vel.clientHeight - keuze.offsetHeight) / 2 + 40; zet();
}
