/* Recorrido virtual: lógica de la aplicación.
   El contenido se edita en js/config.js; este archivo normalmente no se toca. */
{
const C = window.TOUR, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], body = document.body, root = document.documentElement;
const ESP = Object.fromEntries(C.espacios.map(s => [s.id, s]));
const PL = Object.fromEntries(C.plantas.map(p => [p.id, p]));
const PT = C.puntos || {};   // escenas que no son interiores: entrada, fachada
const NUM = Object.fromEntries([...C.espacios.map((s, i) => [s.id, s.num ?? i + 1]), ...Object.entries(PT).map(([k, v]) => [k, v.num ?? ''])].map(([k, n]) => [k, String(n).padStart(2, '0')]));
const nameOf = id => ESP[id]?.nombre || PT[id]?.nombre || id;
const EDITOR = /[?&]editor\b/.test(location.search) || location.hash === '#editor';
const IMG = C.imagenes || {}, P = C.proyecto || {}, M = C.marca || {};
const sleep = ms => new Promise(r => setTimeout(r, ms));
const frame = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
const fill = (tpl, o) => tpl.replace(/\{(\w+)\}/g, (m, k) => o[k] ?? '');
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const log = (...a) => console.info('[tour]', ...a);
const stats = d => Object.entries(d || {}).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');

let t = +C.momentoInicial || 0, cur = null, busy = false, floor = C.plantas[0]?.id, sel = null, planAir = false;

/* ---------- marca y tema (oscuro por defecto) ---------- */
if (M.fuenteURL) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = M.fuenteURL; document.head.append(l) }
if (M.tipografia) root.style.setProperty('--font', `"${M.tipografia}",system-ui,-apple-system,"Segoe UI",sans-serif`);
let tema = 'oscuro'; try { tema = localStorage.getItem('tour-tema') || 'oscuro' } catch (e) {}
function theme() {
  const dark = tema !== 'claro', p = (dark ? M.oscuro : M.claro) || {};
  root.dataset.theme = dark ? 'dark' : 'light';
  for (const [k, v] of [['--bg', p.fondo], ['--ink', p.tinta], ['--acc', p.acento]]) v ? root.style.setProperty(k, v) : root.style.removeProperty(k);
  $('meta[name=theme-color]').content = p.fondo || '#0b0c0b';
}
$('#bTheme').onclick = () => { tema = tema === 'claro' ? 'oscuro' : 'claro'; try { localStorage.setItem('tour-tema', tema) } catch (e) {} theme(); drawPlan() };
theme();

document.title = (P.nombre || 'Proyecto') + ' · Recorrido virtual';
$('#logo').innerHTML = P.logo ? `<img src="${esc(P.logo)}" alt="${esc(P.nombre)}">` : esc(P.nombre);
$('#brand').innerHTML = P.logo ? `<img src="${esc(P.logo)}" alt="${esc(P.nombre)}">` : `<b>${esc(P.nombre)}</b><span>${esc(P.ubicacion || '')}</span>`;
$('#lema').textContent = P.lema || ''; $('#cred').textContent = P.creditos || '';
$('#heroOver').textContent = P.ubicacion || ''; $('#heroT').textContent = P.nombre || ''; $('#heroD').textContent = P.descripcion || '';
$('#heroStats').innerHTML = stats(P.datos);

/* ---------- recursos ---------- */
const missing = new Set();
const variants = v => !v ? [] : typeof v === 'string' ? [v] : (t >= .5 && v.noche ? [v.noche, v.dia] : [v.dia || v.noche]).filter(Boolean);
function loadImg(url) {
  return new Promise(res => {
    if (!url || missing.has(url)) return res(null);
    const i = new Image(); i.decoding = 'async';
    i.onload = () => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()).then(() => res(i));
    i.onerror = () => { missing.add(url); log('falta', url); res(null) };
    i.src = url;
  });
}
const pool = new Map();
function getVid(url) {
  let v = pool.get(url);
  if (v) { pool.delete(url); pool.set(url, v); return v }
  v = document.createElement('video');
  v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); v.preload = 'auto';
  v.addEventListener('error', () => { if (!missing.has(url)) log('falta', url, '→ transición simulada'); missing.add(url) });
  v.src = url; pool.set(url, v);
  for (const [k, o] of pool) { if (pool.size <= 8) break; if (!o.isConnected) { o.removeAttribute('src'); o.load(); pool.delete(k) } }
  return v;
}
const preloadClip = list => { const u = list.find(x => !missing.has(x)); if (u) getVid(u) };
const clip = $('#clip'), clipBox = $('#clipBox'), spin = $('#spin');
async function playClip(list) {
  for (const url of list) {
    if (missing.has(url)) continue;
    const v = getVid(url), sp = setTimeout(() => spin.hidden = false, 300);
    try { v.currentTime = 0 } catch (e) {}
    clipBox.replaceChildren(v);
    const ok = await Promise.race([v.play().then(() => true, () => false), sleep(15000).then(() => false)]);
    clearTimeout(sp); spin.hidden = true;
    if (!ok) { v.pause(); if (v.error || v.networkState === 3) missing.add(url); continue }
    clip.classList.add('on');
    await new Promise(res => { v.onended = res; $('#skip').onclick = res; v.onerror = res });
    v.onended = v.onerror = null;
    return v;
  }
  clipBox.replaceChildren(); return null;
}
async function hideClip() { clip.classList.remove('on'); await sleep(400); if (!clip.classList.contains('on')) { clipBox.querySelector('video')?.pause(); clipBox.replaceChildren() } }

/* ---------- exterior ---------- */
const facD = $('#facD'), facN = $('#facN'), facImgD = $('#facImgD'), facImgN = $('#facImgN'), ext = $('#ext');
let facState = 'off'; // off | video | dayonly | stills | fallback
function setupFacade() {
  if (facState !== 'off') return;
  const f = C.videos?.fachada || {};
  facState = 'video';
  const svg = () => { facState = 'fallback'; facImgD.hidden = facImgN.hidden = true; $('#extFb').hidden = false; applyT() };
  const fail = () => {
    if (facState === 'fallback' || facState === 'stills') return;
    facD.hidden = facN.hidden = true; facD.removeAttribute('src'); facN.removeAttribute('src');
    const fi = IMG.fachada || {};
    if (!fi.dia) return svg();
    facState = 'stills'; log('faltan videos de fachada → renders fijos');
    facImgD.onerror = () => { missing.add(fi.dia); svg() };
    facImgD.onload = placeExtPins;
    facImgD.src = fi.dia; facImgD.hidden = false;
    facImgN.onerror = () => { facImgN.hidden = true };
    if (fi.noche) { facImgN.src = fi.noche; facImgN.hidden = false }
    applyT();
  };
  facD.onerror = fail;
  facN.onerror = () => { if (facState === 'video') { facState = 'dayonly'; facN.hidden = true; applyT() } };
  facD.onloadedmetadata = placeExtPins;
  if (!f.dia) return fail();
  facD.src = f.dia;
  if (f.noche) facN.src = f.noche; else facN.onerror();
  facD.addEventListener('timeupdate', () => { if (facState === 'video' && Math.abs(facN.currentTime - facD.currentTime) > .2) facN.currentTime = facD.currentTime });
}
const playFacade = () => { if (facState === 'video' || facState === 'dayonly') { facD.play().catch(() => {}); if (facState === 'video') facN.play().catch(() => {}) } };
const pauseFacade = () => { facD.pause(); facN.pause() };
document.addEventListener('visibilitychange', () => document.hidden ? pauseFacade() : body.dataset.v === 'ext' && playFacade());

// puntos sobre la fachada: % de la imagen → pantalla, respetando object-fit: cover
function placeExtPins() {
  const m = facState === 'stills' ? facImgD : facState === 'video' || facState === 'dayonly' ? facD : null;
  const iw = m?.naturalWidth || m?.videoWidth, ih = m?.naturalHeight || m?.videoHeight;
  const W = innerWidth, H = innerHeight;
  $$('#extPins .pin').forEach(b => {
    if (!iw) { b.hidden = true; return }
    const k = Math.max(W / iw, H / ih), x = (W - iw * k) / 2 + iw * k * b.dataset.x / 100, y = (H - ih * k) / 2 + ih * k * b.dataset.y / 100;
    b.hidden = x < 20 || x > W - 20 || y < 80 || y > H - 40;
    b.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`;
  });
}
$('#extPins').innerHTML = (C.puntosFachada || []).filter(p => ESP[p.a] || PT[p.a]).map(p => `<button class="pin" data-a="${esc(p.a)}" data-x="${+p.x}" data-y="${+p.y}"><i>${NUM[p.a]}</i><span>${esc(p.nombre || nameOf(p.a))}</span></button>`).join('');
$('#extPins').onclick = e => { const b = e.target.closest('.pin'); if (b) act(b.dataset.a) };
const seekFacade = sec => { if (facState === 'video' || facState === 'dayonly') { try { facD.currentTime = sec; facN.currentTime = sec } catch (e) {} } };

/* ---------- día y noche ---------- */
const mixc = (a, b, k) => 'rgb(' + a.map((v, i) => Math.round(v + (b[i] - v) * k)).join() + ')';
const PAL = { sky1: [[120, 180, 225], [8, 14, 30]], sky2: [[214, 236, 248], [30, 46, 78]], house: [[236, 230, 220], [66, 72, 84]], win: [[150, 190, 210], [255, 196, 112]], road: [[92, 96, 100], [28, 31, 36]], grass: [[120, 150, 100], [24, 38, 34]], orb: [[255, 226, 140], [226, 234, 255]] };
function applyT() {
  if (facState === 'fallback') { for (const k in PAL) ext.style.setProperty('--' + k, mixc(PAL[k][0], PAL[k][1], t)); ext.style.setProperty('--stars', Math.max(0, (t - .4) * 1.7)); $('#orb').setAttribute('cx', 140 + 520 * t) }
  facN.style.opacity = t; facImgN.style.opacity = t;
  const dim = `brightness(${1 - .62 * t}) saturate(${1 - .4 * t})`;
  facD.style.filter = facState === 'dayonly' ? dim : '';
  facImgD.style.filter = facState === 'stills' && facImgN.hidden ? dim : '';
  imN.style.opacity = imN.hidden ? 0 : t;
  ibgN.style.opacity = t;
  imD.style.filter = imN.hidden ? dim : '';   // sin render de noche: se oscurece el de día
  giroV.style.filter = /noche/.test(giroV.dataset.u || '') ? '' : dim;   // sin video de noche: se oscurece el de día
  if (giroOn) giroUrl(cur).then(u => { if (giroOn && u && u !== giroV.dataset.u) { const k = giroV.currentTime; giroV.src = giroV.dataset.u = u; giroV.currentTime = k; giroV.play().catch(() => {}) } });
}
// anima el control de día y noche hasta x (0 día, 1 noche)
const setT = (x, ms = 0) => new Promise(res => {
  const t0 = t, st = performance.now();
  const f = now => { const k = ms ? Math.min(1, (now - st) / ms) : 1; t = t0 + (x - t0) * (k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2); $('#dn').value = t * 100; applyT(); k < 1 ? requestAnimationFrame(f) : res() };
  ms ? requestAnimationFrame(f) : f(st);
});
$('#dn').value = t * 100;
$('#dn').oninput = e => { t = e.target.value / 100; applyT() };
// control propio: se toca o arrastra en toda la pastilla (el deslizador nativo es muy pequeño en celular)
{
  const box = $('.dn'), inp = $('#dn'), [sun, moon] = box.querySelectorAll('svg');
  let drag = null;
  const at = e => { const r = inp.getBoundingClientRect(); t = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); inp.value = t * 100; applyT() };
  box.addEventListener('pointerdown', e => {
    e.preventDefault();
    if (giroOn) {   // con el video de giro corriendo: se pausa, vuelve la imagen y entonces cambia a día o noche
      const r = inp.getBoundingClientRect(), ic = e.target.closest('svg');
      const x = ic ? (ic === sun ? 0 : 1) : (Math.abs(t - Math.max(0, Math.min(1, (e.clientX - r.left) / r.width))) < .15 ? (t < .5 ? 1 : 0) : Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)));
      stopGiro(); sleep(700).then(() => setT(x, 1200)); return;
    }
    if (e.target.closest('svg')) { setT(e.target.closest('svg') === sun ? 0 : 1, 600); return }
    drag = e.pointerId; box.setPointerCapture(e.pointerId); at(e);
  });
  box.addEventListener('pointermove', e => { if (drag === e.pointerId) at(e) });
  const end = e => { if (drag === e.pointerId) drag = null };
  box.addEventListener('pointerup', end); box.addEventListener('pointercancel', end);
  box.addEventListener('click', e => e.preventDefault());   // que la etiqueta no reenvíe el clic al input
}

/* ---------- escena interior: la imagen completa del área, de día y de noche ---------- */
const scene = $('#scene'), frameEl = $('#frame'), imD = $('#imD'), imN = $('#imN'), ibgD = $('#ibgD'), ibgN = $('#ibgN');
let hs = [], geo = null;
const cache = new Map();
// fondo difuminado: un cuadro de la fachada de día y de noche
{ const f = IMG.fondoInterior || {}; if (f.dia) ibgD.style.backgroundImage = `url("${f.dia}")`; if (f.noche) ibgN.style.backgroundImage = `url("${f.noche}")` }
function loadPano(s) {   // carga las imágenes de día y de noche del espacio
  let e = cache.get(s.id); if (e) return e.p;
  e = {};
  e.p = Promise.all([loadImg(s.render?.dia), loadImg(s.render?.noche)]).then(([d, n]) => {
    if (!d && !n) { log('falta el render de', s.id, '→ imagen de relleno'); e.d = RELLENO.pano(s, 0).toDataURL('image/jpeg', .8); e.n = RELLENO.pano(s, 1).toDataURL('image/jpeg', .8); e.w = 2048; e.h = 1024; return e }
    const a = d || n; e.d = a.src; e.n = d && n ? n.src : null; e.w = a.naturalWidth; e.h = a.naturalHeight; return e;
  });
  cache.set(s.id, e);
  return e.p;
}
// la imagen se ajusta completa al espacio libre entre la barra superior y los controles de abajo
function layout() {
  if (!cur) return;
  const e = cache.get(cur.id); if (!e?.w) return;
  const W = innerWidth, H = innerHeight, mob = W <= 760, short = H <= 520 && W > H;   // short: celular en horizontal
  const top = Math.round(($('.top').getBoundingClientRect().bottom || 70) + (short ? 6 : mob ? 14 : 18));
  const bottom = short ? 10 : mob ? 150 : 128, side = short ? 10 : mob ? 12 : 32;
  const aw = W - side * 2, ah = Math.max(120, H - top - bottom);
  const k = Math.min(aw / e.w, ah / e.h), dw = Math.round(e.w * k), dh = Math.round(e.h * k);
  const ox = Math.round((W - dw) / 2), oy = Math.round(top + (ah - dh) / 2);
  geo = { W, H, dw, dh, ox, oy };
  Object.assign(frameEl.style, { left: ox + 'px', top: oy + 'px', width: dw + 'px', height: dh + 'px' });
  $('#rotTip').style.top = (oy + dh + 14) + 'px';
  for (const o of hs) o.e.style.transform = `translate(${ox + dw * o.x / 100}px,${oy + dh * o.y / 100}px)`;
  if (EDITOR) $('#edPos').textContent = `x: ${((W / 2 - ox) / dw * 100).toFixed(1)}, y: ${((H / 2 - oy) / dh * 100).toFixed(1)}`;
}
function size() { placeExtPins(); layout() }
addEventListener('resize', size);
const panTo = () => Promise.resolve();   // la imagen ya se ve completa: no hay que desplazarla
addEventListener('keydown', e => { if (e.key === 'Escape') closeList() });

/* ---------- tarjetas de espacios ---------- */
const cardHTML = s => `<button class="card glass" data-id="${esc(s.id)}">${s.miniatura ? `<img src="${esc(s.miniatura)}" alt="" loading="lazy">` : '<span class="ph"></span>'}<span><span class="n">${NUM[s.id]}</span><b>${esc(s.nombre)}</b><small>${esc(s.subtitulo || PL[s.planta]?.nombre || '')}</small></span></button>`;
$('#cardsInt').innerHTML = C.espacios.map(cardHTML).join('');
$('#cardsInt').onclick = e => { const b = e.target.closest('.card'); if (b) { closeList(); go(b.dataset.id, 'jump') } };
const closeList = () => { $('#cardsInt').classList.remove('open'); body.classList.remove('list'); $('#bList').classList.remove('on') };
$('#bList').onclick = () => { const o = $('#cardsInt').classList.toggle('open'); body.classList.toggle('list', o) };

/* ---------- espacios ---------- */
const lvl = s => PL[s.planta]?.nombre || '';
function show(s, vista) {
  const e = cache.get(s.id);
  cur = s; sel = s.id; floor = s.planta; stopGiro();
  imD.src = e.d; imN.src = e.n || e.d; imN.hidden = !e.n;
  $('#hs').replaceChildren();
  hs = (s.hotspots || []).filter(h => ESP[h.a] || h.a === 'fachada').map(h => {
    const b = document.createElement('button'); b.className = 'hs' + (ESP[h.a] ? '' : ' out');
    b.innerHTML = `<i>${NUM[h.a]}</i><span>${esc(nameOf(h.a))}</span>`;
    b.setAttribute('aria-label', 'Ir a ' + nameOf(h.a));
    b.onclick = () => h.a === 'fachada' ? (busy || panTo(h.x).then(() => toExt())) : go(h.a, 'hotspot');
    $('#hs').append(b);
    return { e: b, x: +h.x || 50, y: +h.y || 50 };
  });
  applyT(); layout();
  // el botón de giro solo aparece si el área tiene video; se precarga para que arranque al instante
  $('#bRot').hidden = true;
  giroUrl(s).then(u => { if (cur !== s) return; $('#bRot').hidden = !u; if (u && giroV.dataset.u !== u) { giroV.src = giroV.dataset.u = u; giroV.preload = 'auto'; giroV.load() } });
  armIdle();
  const p = $('#ipanel');
  if (!p.dataset.init) { p.dataset.init = 1; p.classList.add('min') }   // la ficha empieza plegada para no tapar los hotspots
  const wasMin = p.classList.contains('min');
  p.innerHTML = `<p class="over">${esc(lvl(s))} · Espacio ${NUM[s.id]}</p><h2>${esc(s.nombre)}</h2>${s.descripcion ? `<p>${esc(s.descripcion)}</p>` : ''}<dl class="stats">${stats(s.datos)}</dl><button class="more">${wasMin ? '+ Ver ficha' : '− Ocultar ficha'}</button>`;
  p.querySelector('.more').onclick = () => { const m = p.classList.toggle('min'); p.querySelector('.more').textContent = m ? '+ Ver ficha' : '− Ocultar ficha' };
  $$('.card').forEach(b => b.classList.toggle('on', b.dataset.id === s.id));
  try { history.replaceState(null, '', '#' + s.id) } catch (e) {}
  (s.hotspots || []).forEach(h => { if (ESP[h.a]) { loadPano(ESP[h.a]); preloadClip(clipUrls(s, h)) } else if (h.a === 'fachada' && C.videos?.salida) preloadClip([C.videos.salida]) });
  updSeq();
}
function clipUrls(from, h) {
  if (h.video) return variants(h.video);
  const o = { de: from.id, a: h.a }, d = fill(C.rutas.transicion, o);
  return t >= .5 && C.rutas.transicionNoche ? [fill(C.rutas.transicionNoche, o), d] : [d];
}
async function go(id, via) {
  const s = ESP[id]; if (!s || busy) return;
  if (body.dataset.v !== 'int') return enter(id);
  if (s === cur) return;
  busy = true; body.classList.add('busy');
  const h = via === 'hotspot' && cur ? (cur.hotspots || []).find(x => x.a === id) : null;
  const ld = loadPano(s), I = $('#int');
  if (h) {
    await panTo(h.x);
    const v = await playClip(clipUrls(cur, h));
    if (v) { await ld; show(s, h.llegada); await frame(); hideClip(); done(); return }
  }
  const cls = h ? 'warp' : 'fadeo';
  I.classList.add(cls); await sleep(h ? 600 : 360); await ld; show(s, h?.llegada); await frame(); I.classList.remove(cls);
  await sleep(300); done();
}
const done = () => { busy = false; body.classList.remove('busy'); armIdle() };
function setView(v) {
  body.dataset.v = v;
  $$('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.go === v));
  if (v === 'ext') { setupFacade(); playFacade(); placeExtPins(); try { history.replaceState(null, '', '#fachada') } catch (e) {} } else pauseFacade();
  if (v === 'plan') { drawPlan(); try { history.replaceState(null, '', '#plantas') } catch (e) {} }
  if (v === 'int' && cur) try { history.replaceState(null, '', '#' + cur.id) } catch (e) {}
  if (v !== 'int') { stopGiro(); clearTimeout(idleT) } else armIdle();
  updSeq();
}
/* entrar a la casa: desde la fachada siempre de día, con el video de entrada */
async function enter(id) {
  if (busy) return; busy = true; body.classList.add('busy'); closeList();
  const from = body.dataset.v, s = ESP[id] || (from === 'int' && cur) || ESP[C.inicio] || C.espacios[0], ld = loadPano(s);
  const conVideo = from === 'ext' || id === 'entrada';
  let v = null;
  if (conVideo) {
    if (from === 'ext' && t > 0) await setT(0, 900); else setT(0);   // de noche: fundido a la toma de día
    v = await playClip(variants(C.videos?.entrada));
  }
  await ld;
  if (v) { show(s); setView('int'); await frame(); hideClip() }
  else if (from === 'ext') { ext.classList.add('enter'); await sleep(950); show(s); setView('int'); await sleep(900) }
  else { show(s); setView('int'); await sleep(500) }
  ext.classList.remove('enter'); done();
}
/* salir a la fachada: del interior con el video de entrada en reversa; de plantas, con la llegada */
async function toExt() {
  const from = body.dataset.v;
  if (busy || from === 'ext') return; busy = true; body.classList.add('busy'); closeList(); stopGiro();
  setupFacade();
  let v = null;
  if (from === 'int') v = await playClip(variants(C.videos?.salida));
  else if (from === 'plan' && planAir) v = await playClip(variants(C.videos?.plantasVuelta || C.videos?.llegada));
  if (from === 'int') { setT(0); seekFacade(+C.videos?.fachadaEmpate || 0) } else if (v) seekFacade(0);
  setView('ext'); await frame(); if (v) hideClip();
  await sleep(400); done();
}
/* plantas: desde la fachada con el video de llegada en reversa; el último cuadro queda de fondo */
const planBg = $('#planBg');
function paintPlanBg(src) {
  const w = src.videoWidth || src.naturalWidth, h = src.videoHeight || src.naturalHeight; if (!w) return;
  planBg.width = w; planBg.height = h; planBg.getContext('2d').drawImage(src, 0, 0, w, h); planBg.classList.add('ok');
}
async function toPlan() {
  const from = body.dataset.v;
  if (busy || from === 'plan') return; busy = true; body.classList.add('busy'); closeList();
  let v = null;
  if (from === 'ext') v = await playClip(variants(C.videos?.llegadaReversa));
  if (v) { paintPlanBg(v); planAir = true }
  else { planAir = false; if (!planBg.classList.contains('ok')) loadImg(IMG.llegada).then(i => i && paintPlanBg(i)) }
  setView('plan'); await frame(); if (v) hideClip();
  await sleep(300); done();
}
/* cualquier escena por id: espacio, 'entrada' o 'fachada' */
function act(id) {
  if (id === 'fachada') return toExt();
  if (id === 'entrada') return enter('entrada');
  if (body.dataset.v === 'int') return go(id, 'jump');
  return enter(id);
}
function goView(v) {
  if (busy) return; closeList();
  if (v === 'ext') return toExt();
  if (v === 'plan') return toPlan();
  if (body.dataset.v === 'plan' && cur) return setView('int');
  return enter(body.dataset.v === 'plan' ? C.inicio : undefined);
}
/* flechas anterior / siguiente */
const SEQ = (C.secuencia || ['fachada', ...C.espacios.map(s => s.id)]).filter(id => ESP[id] || id === 'fachada');
const seqHere = () => { const v = body.dataset.v; return v === 'int' ? cur?.id : v === 'plan' ? sel : 'fachada' };
const seqTo = d => { const i = SEQ.indexOf(seqHere()); return SEQ[((i < 0 ? (d > 0 ? -1 : 0) : i) + d + SEQ.length) % SEQ.length] };
function seqStep(d) {
  if (busy || !SEQ.length || body.dataset.v === 'splash') return;
  const to = seqTo(d);
  if (to === seqHere()) return;
  if (to === 'fachada') return toExt();
  if (body.dataset.v === 'int') return go(to, (cur?.hotspots || []).some(h => h.a === to) ? 'hotspot' : 'jump');
  return enter(to);
}
function updSeq() {
  if (!SEQ.length) return;
  $('#bPrev').title = 'Anterior: ' + nameOf(seqTo(-1)); $('#bNext').title = 'Siguiente: ' + nameOf(seqTo(1));
  $('#bPrev').setAttribute('aria-label', $('#bPrev').title); $('#bNext').setAttribute('aria-label', $('#bNext').title);
}
$('#bPrev').onclick = () => seqStep(-1); $('#bNext').onclick = () => seqStep(1);
$$('[data-go]').forEach(b => b.onclick = () => goView(b.dataset.go));

/* ---------- plantas ---------- */
const planImg = $('#planImg'), peek = $('#peek');
const SUB = { entrada: 'Entrar a la casa', fachada: 'Vista exterior' }, GO = { entrada: 'Entrar a la casa', fachada: 'Ir a la fachada' };
function drawPlan() {
  const p = PL[floor] || C.plantas[0]; if (!p) return; floor = p.id;
  const sp = C.espacios.filter(s => s.planta === p.id);
  const pts = [...sp.map(s => ({ id: s.id, x: s.plano?.x, y: s.plano?.y })), ...(p.puntos || []).filter(q => PT[q.a]).map(q => ({ id: q.a, x: q.x, y: q.y }))]
    .sort((a, b) => NUM[a.id].localeCompare(NUM[b.id]));
  planPts = pts;
  if (!pts.some(q => q.id === sel)) sel = sp[0]?.id || pts[0]?.id;
  $('#levels').innerHTML = C.plantas.length > 1 ? C.plantas.map(q => `<button data-f="${esc(q.id)}" class="${q.id === p.id ? 'on' : ''}">${esc(q.nombre)}</button>`).join('') : '';
  const want = p.imagen && !missing.has(p.imagen) ? p.imagen : 'relleno:' + p.id + root.dataset.theme;
  if (planImg.dataset.k !== want) {
    planImg.dataset.k = want; planImg.alt = 'Isometría de ' + p.nombre;
    planImg.onerror = () => { missing.add(p.imagen); drawPlan() };
    planImg.src = want.startsWith('relleno:') ? RELLENO.planta(p, sp, root.dataset.theme === 'dark') : want;
  }
  $('#pins').innerHTML = pts.map(q => `<button class="pin${sel === q.id ? ' on' : ''}${ESP[q.id] ? '' : ' out'}" data-id="${esc(q.id)}" style="left:${+q.x || 50}%;top:${+q.y || 50}%;transform:translate(-50%,-50%)" aria-label="${esc(nameOf(q.id))}"><i>${NUM[q.id]}</i></button>`).join('');
  const s = ESP[sel];
  $('#pcard').innerHTML = sel ? `<button class="back" data-list>← Lista de espacios</button><span class="num">${NUM[sel]}</span><div><p class="over">${esc(p.nombre)} · ${s ? 'Espacio' : 'Exterior'}</p><h2>${esc(nameOf(sel))}</h2><p>${esc(s ? s.subtitulo || '' : SUB[sel] || '')}</p></div><div class="acts"><button class="btn solid" data-in="${esc(sel)}">${s ? 'Entrar al espacio' : GO[sel] || 'Ir'}</button><button class="btn line" data-next>Siguiente ›</button></div>` : '';
  updSeq();
}
let planPts = [];
function showPeek(id, el) {
  const s = ESP[id]; if (!s?.miniatura || !el) { peek.hidden = true; return }
  peek.innerHTML = `<img src="${esc(s.miniatura)}" alt=""><p>${NUM[id]} · ${esc(s.nombre)}</p>`;
  peek.style.left = el.style.left; peek.style.top = el.style.top; peek.classList.toggle('below', parseFloat(el.style.top) < 45); peek.hidden = false;
}
$('#pins').addEventListener('pointerover', e => { const b = e.target.closest('.pin'); if (b && e.pointerType === 'mouse') showPeek(b.dataset.id, b) });
$('#pins').addEventListener('pointerout', e => { if (e.target.closest('.pin')) peek.hidden = true });
let lastPin = 0;   // doble clic en un hotspot: ir a ese lugar
$('#plan').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.f) { floor = b.dataset.f; sel = null; drawPlan() }
  else if (b.classList.contains('pin')) {
    const coarse = matchMedia('(pointer:coarse)').matches;
    const now = performance.now(), dbl = sel === b.dataset.id && now - (lastPin || 0) < 450; lastPin = now;
    if (dbl || (sel === b.dataset.id && coarse)) { peek.hidden = true; return act(sel) }
    sel = b.dataset.id; drawPlan(); if (coarse) showPeek(sel, $(`#pins .pin[data-id="${sel}"]`));
  }
  else if (b.dataset.in) act(b.dataset.in);
  else if (b.dataset.next !== undefined) { const i = planPts.findIndex(q => q.id === sel); sel = planPts[(i + 1) % planPts.length].id; drawPlan() }
  else if (b.dataset.list !== undefined) { (cur ? Promise.resolve(setView('int')) : enter(sel)).then(() => { $('#cardsInt').classList.add('open'); body.classList.add('list') }) }
});

/* volver a ver el video de entrada al recorrido y quedarse en la fachada */
async function replayIntro() {
  if (busy) return; busy = true; body.classList.add('busy'); closeList(); stopGiro(); clearTimeout(idleT);
  setupFacade(); setT(0);
  const v = await playClip(variants(C.videos?.llegada));
  seekFacade(0); setView('ext'); await frame(); if (v) hideClip();
  await sleep(400); done();
}
$('#bHome').onclick = replayIntro;

/* ---------- controles ---------- */
$('#enter').onclick = () => enter();
/* giro: video en loop del área (video/{id}_video.mp4). Se activa con el botón «Giro»
   o solo, tras unos segundos sin tocar nada (config: giroAuto). Se detiene con el botón o al cambiar de escena. */
const giroV = $('#giro'), giroOk = new Map(); let giroOn = false, giroTry = 0, idleT = null;
const exists = u => {
  if (!giroOk.has(u)) giroOk.set(u, fetch(u, { method: 'HEAD' }).then(r => r.ok && !/text\/html/.test(r.headers.get('content-type') || ''), () => false));
  return giroOk.get(u);
};
async function giroUrl(s) {
  if (!s || !C.rutas?.giro) return null;
  const o = { id: s.id }, d = s.giro?.dia || s.giro || fill(C.rutas.giro, o), n = s.giro?.noche || (C.rutas.giroNoche && fill(C.rutas.giroNoche, o));
  for (const u of (t >= .5 && n ? [n, d] : [d]).filter(x => typeof x === 'string')) if (await exists(u)) return u;
  return null;
}
async function startGiro() {
  if (giroOn || busy || body.dataset.v !== 'int') return;
  const s0 = cur, u = await giroUrl(s0); if (!u || cur !== s0) return;
  const id = ++giroTry; giroOn = true; clearTimeout(idleT);
  const b = $('#bRot'); b.classList.add('on', 'wait');
  if (giroV.dataset.u !== u) { giroV.src = giroV.dataset.u = u; giroV.load() }
  try { giroV.currentTime = 0 } catch (e) {}
  // la imagen sigue visible hasta que el video tenga cuadros; así nunca queda la pantalla en negro
  const ready = new Promise(res => { if (giroV.readyState >= 3) return res(true); const f = () => res(true); giroV.addEventListener('playing', f, { once: true }); giroV.addEventListener('canplay', f, { once: true }); setTimeout(() => res(false), 12000) });
  const ok = await giroV.play().then(() => true, () => false) && await ready;
  if (id !== giroTry || !giroOn) return;
  b.classList.remove('wait');
  if (!ok) { log('no se pudo reproducir', u); stopGiro(); return }
  body.classList.add('giro-on');
}
function stopGiro() {
  if (!giroOn) return;
  giroOn = false; giroTry++; body.classList.remove('giro-on'); giroV.pause(); $('#bRot').classList.remove('on', 'wait');
  armIdle();
}
const toggleGiro = () => giroOn ? stopGiro() : startGiro();
// giro automático tras unos segundos sin interacción en el área
function armIdle() {
  clearTimeout(idleT);
  const secs = C.giroAuto ?? 10;
  if (!secs || giroOn || body.dataset.v !== 'int') return;
  idleT = setTimeout(() => { if (!document.hidden && body.dataset.v === 'int' && !giroOn && !busy) startGiro() }, secs * 1000);
}
['pointerdown', 'pointermove', 'keydown', 'wheel'].forEach(ev => addEventListener(ev, () => { if (!giroOn) armIdle() }, { passive: true }));
giroV.addEventListener('error', () => { if (giroV.dataset.u) giroOk.set(giroV.dataset.u, Promise.resolve(false)); stopGiro() });
$('#bRot').onclick = toggleGiro;

/* ---------- inicio ---------- */
// «Iniciar recorrido» siempre abre con el video de entrada al recorrido y se queda en la fachada
// (aunque la dirección recuerde la última escena visitada, p. ej. #sala)
const intro = C.videos?.llegada;
if (intro) getVid(intro);
if (IMG.llegada) { const pre = new Image(); pre.src = IMG.llegada }
$('#start').disabled = false; $('#start').textContent = 'Iniciar recorrido';
$('#start').onclick = async () => {
  setupFacade();
  body.dataset.v = 'intro';
  const v = await playClip(intro ? [intro] : []);
  if (v) { setView('ext'); hideClip() }
  else if (IMG.llegada && !missing.has(IMG.llegada)) flyFallback();
  else setView('ext');
};
function flyFallback() {
  const a = $('#aer');
  setView('ext'); body.dataset.v = 'intro'; ext.style.opacity = 1;
  a.onerror = () => { missing.add(IMG.llegada); a.hidden = true; ext.classList.remove('flyimg') };
  a.src = IMG.llegada; a.hidden = false; ext.classList.add('flyimg');
  setTimeout(() => { setView('ext'); ext.style.opacity = '' }, 2700);
  setTimeout(() => { ext.classList.remove('flyimg'); a.hidden = true }, 3700);
}
if (C.videos?.logo) {
  const lv = $('#logoVid');
  lv.onerror = () => { lv.hidden = true; $('#logo').hidden = false };
  lv.src = C.videos.logo; lv.hidden = false; $('#logo').hidden = true;
  lv.play().catch(() => {});
}
size(); applyT();

/* ---------- modo editor: ?editor ---------- */
if (EDITOR) {
  $('#ed').hidden = false;
  $('#edCopy').onclick = () => navigator.clipboard?.writeText($('#edPos').textContent).then(() => { $('#edCopy').textContent = 'Copiado'; setTimeout(() => $('#edCopy').textContent = 'Copiar', 1200) }, () => {});
  $('#edCheck').onclick = async () => {
    const L = $('#edList'); if (!L.hidden) { L.hidden = true; return }
    L.hidden = false; L.textContent = 'Revisando…';
    const req = [], add = (u, opc) => u && req.push([u, opc]), vv = C.videos || {};
    add(vv.logo); add(IMG.fachada?.dia); add(IMG.fachada?.noche); add(IMG.llegada);
    add(vv.llegada); add(vv.llegadaReversa); add(vv.plantasVuelta); add(vv.fachada?.dia); add(vv.fachada?.noche); variants(vv.entrada).forEach(u => add(u)); variants(vv.salida).forEach(u => add(u));
    C.espacios.forEach(s => {
      add(fill(C.rutas.pano, { id: s.id, momento: 'dia' })); add(fill(C.rutas.pano, { id: s.id, momento: 'noche' }));
      add(s.miniatura, true); add(s.render?.dia, true); add(s.render?.noche, true);
      if (C.rutas.giro) add(fill(C.rutas.giro, { id: s.id }), true);
      (s.hotspots || []).forEach(h => {
        if (h.video) { variants(h.video).forEach(u => add(u)); return }
        if (!ESP[h.a]) return;
        add(fill(C.rutas.transicion, { de: s.id, a: h.a }), true);
        if (C.rutas.transicionNoche) add(fill(C.rutas.transicionNoche, { de: s.id, a: h.a }), true);
      });
    });
    C.plantas.forEach(p => add(p.imagen)); add(P.logo);
    const res = await Promise.all(req.map(([u, o]) => fetch(u, { method: 'HEAD', cache: 'no-store' }).then(r => [u, o, r.ok], () => [u, o, false])));
    const listos = res.filter(r => r[2]).length, falt = res.filter(r => !r[2] && !r[1]).length;
    L.innerHTML = `<p>${listos} de ${res.length} archivos listos · faltan ${falt} obligatorios</p>` + res.map(([u, o, ok]) => `${ok ? '<b>✓</b>' : '<s>✗</s>'} ${esc(u)}${o ? ' (opcional)' : ''}`).join('<br>');
  };
}
}
