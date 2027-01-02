// The Nexlevr master sheet. The repos come from repos.json in Nexlevr/.github; nothing is listed here by hand.
import {Peel} from './peel.js?v=1';

const SHEET = ['https://raw.githubusercontent.com/Nexlevr/.github/main/repos.json', 'https://cdn.jsdelivr.net/gh/Nexlevr/.github@main/repos.json'];
const ORG = 'https://api.github.com/orgs/Nexlevr/repos?type=public&sort=created&per_page=100';
const LOOK = {new: 'red', learn: 'cream', build: 'ink', play: 'red', 'open-source': 'paper'};              // colour of each section
const SPANS = {1: [8], 2: [4, 4], 3: [3, 3, 3], 4: [4, 4, 6, 6], 5: [4, 4, 4, 4, 4], 6: [5, 4, 3, 3, 3, 3]}; // how wide each sticker is, out of 12
// Stickers on the title, by name, then where each one goes: x, y, size, tilt. On wide screens the numbers are shares of the title's own box, on phones of the whole first screen.
const PILE = ['65-janeesh-working', '62-robot-laptop', '09-typewriter', '17-brain-in-shades', '67-janeesh-megaphone', '78-founder-badge'];
const WIDE = [[.41, .15, .15, -7], [.565, .555, .185, 7], [.93, .62, .175, 7], [.335, .565, .15, -8], [.765, .14, .125, 6], [1.03, .36, .13, 9]];
const TALL = [[.27, .23, .42, -9], [.74, .18, .4, 8], [.8, .635, .38, -6], [.2, .645, .34, 9], [.52, .69, .26, -3], [.93, .44, .24, 10]];

// The named stickers, in order. If one has left the sheet, the next free one takes its spot.
const pick = (list, row) => { const named = PILE.map(n => list.find(x => row(x)?.sticker === n)), spare = list.filter(x => !named.includes(x)); return named.map(x => x || spare.shift()).filter(Boolean); };
const $ = s => document.querySelector(s), root = document.documentElement, main = $('#sheet'), q = $('#q'), panel = $('#open'), tag = $('#tag');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const inout = t => t < .5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2, out = t => 1 - (1 - t) ** 4, slap = t => t < 1 ? 1 - Math.cos(t * Math.PI * 1.5) * (1 - t) ** 2 : 1;
const el = (t, p = {}, ...kids) => { const n = document.createElement(t); for (const k in p) k in n ? n[k] = p[k] : n.setAttribute(k, p[k]); n.append(...kids.flat().filter(k => k != null && k !== false)); return n; };
const safe = u => /^https:\/\//.test(u || '') ? u : 'https://github.com/Nexlevr', norm = s => String(s || '').toLowerCase(), slug = r => norm((r.repo || r.title).split('/').pop()).replace(/[^a-z0-9]+/g, '-');
const breaks = s => s.split(/(?<=[-_/])/).flatMap((x, i) => i ? [el('wbr'), x] : [x]); // long repo names may wrap after a hyphen
const pic = name => `stickers/${encodeURIComponent(name)}.webp`, rawPic = name => `https://raw.githubusercontent.com/Nexlevr/Nexlevr-Assets/main/stickers/${encodeURIComponent(name)}.webp`;

let data, items = [], about = {}, view = 'stickers', open = null, glx = null, hero = [];
try { glx = new Peel($('#layer canvas')); root.classList.add('gl'); } catch (e) { $('#layer').remove(); } // without WebGL the stickers are normal pictures

// ---------- the page
const links = r => [el('a', {href: safe(r.link), 'aria-label': `${r.title}: ${r.repo ? 'repo' : 'open'}`}, r.repo ? 'Repo' : 'Open'), r.live && r.live !== r.link && el('a', {href: safe(r.live), 'aria-label': r.title + ': live site'}, 'Live site')];
const slot = r => { const s = el('span', {className: 'st'}); if (!glx) { const i = el('img', {alt: '', loading: 'lazy', src: pic(r.sticker)}); i.onerror = () => { i.onerror = null; i.src = rawPic(r.sticker); }; s.append(i); } return s; };
const cell = (r, span) => { const c = el('article', {className: 'cell'}, slot(r), el('h3', {}, el('button', {type: 'button'}, breaks(r.title))), el('p', {}, r.what)); c.dataset.id = r.key; if (span) { c.style.setProperty('--s', span); c.style.setProperty('--h', innerWidth > 760 ? {3: '19.5vw', 4: '23vw', 5: '25vw', 6: '28vw', 8: '32vw'}[span] : ''); } return c; };
const row = r => { const c = el('li', {className: 'row'}, slot(r), el('button', {type: 'button'}, el('b', {}, breaks(r.title))), el('p', {}, r.what), el('div', {className: 'go'}, links(r))); c.dataset.id = r.key; return c; };
const rich = s => s.split(/(\[[^\]]+\]\([^)]+\))/).map(x => { const m = x.match(/^\[([^\]]+)\]\(([^)]+)\)$/); return m ? el('a', {href: safe(m[2])}, m[1]) : x; });
const found = () => { const w = norm(q.value).split(/\s+/).filter(Boolean); return w.length ? items.filter(r => w.every(x => norm([r.title, r.what, r.repo, r.original, r.group, r.section, about[r.repo]?.description].join(' ')).includes(x))) : null; };

function build() {
  const hits = found(); $('#say').textContent = hits ? hits.length ? `${hits.length} found` : 'Nothing found' : ''; const secs = data.sections.filter(s => items.some(r => r.section === s.id));
  if (hits && !hits.length) return [el('section', {className: 'sec cream'}, el('div', {className: 'none'}, el('h2', {}, 'No sticker for that.'), el('p', {}, 'Try a shorter word, or look at the whole sheet.'), el('button', {className: 'stk', type: 'button', onclick() { q.value = ''; render(true); q.focus(); }}, 'Show the whole sheet')))];
  if (view === 'list') return [el('section', {className: 'sec cream', id: 'all'}, el('h2', {}, hits ? 'Found' : 'The list'), el('div', {className: 'list'}, secs.flatMap(s => { const mine = (hits || items).filter(r => r.section === s.id); return mine.length ? [el('h3', {className: 'part', id: hits ? '' : s.id}, s.title), el('ul', {}, mine.map(row))] : []; })))];
  if (hits) return [el('section', {className: 'sec cream', id: 'all'}, el('h2', {}, 'Found'), el('div', {className: 'grid'}, hits.map(r => cell(r, 3))))];
  return secs.map(s => {
    const mine = items.filter(r => r.section === s.id), look = LOOK[s.id] || 'cream', intro = span => { const p = el('p', {className: 'intro'}, rich(s.intro)); p.style.setProperty('--s', span); return p; };
    if (s.groups) return el('section', {className: 'sec ' + look, id: s.id}, el('h2', {}, s.title), el('div', {className: 'grid'}, intro(6)), s.groups.map(g => { const x = mine.filter(r => (r.group || 'more') === g.id); return x.length ? el('div', {className: 'small'}, el('h3', {}, g.title), el('div', {className: 'grid'}, x.map(r => cell(r)))) : null; }));
    const sp = SPANS[mine.length]; return el('section', {className: 'sec ' + look, id: s.id}, el('h2', {}, s.title), el('div', {className: 'grid'}, intro(mine.length === 3 || mine.length > 5 ? 3 : 4), mine.map((r, i) => cell(r, sp ? sp[i] : 3))));
  });
}
function tabs() {
  $('#tabs').replaceChildren(...data.sections.filter(s => items.some(r => r.section === s.id)).map(s => { const b = el('button', {type: 'button', onclick() { if (q.value) { q.value = ''; render(); } go(s.id); }}, s.nav); b.dataset.to = s.id; return b; }));
}
const go = (id, jump) => { const t = document.getElementById(id); if (t) scrollTo({top: t.getBoundingClientRect().top + scrollY + (view === 'list' ? -20 : 0), behavior: calm || jump ? 'auto' : 'smooth'}); };

// Draws the page again. Stickers already on screen fly from where they were to where they now belong.
function render(top) {
  const before = new Map(); for (const s of S.values()) if (s.at && s.show > .3) before.set(s, {...s.at, y: s.at.y - scrollY});
  main.replaceChildren(...build()); $('#view').textContent = view === 'list' ? 'Stickers' : 'List';
  if (top) { const y = main.getBoundingClientRect().top + scrollY; if (scrollY > y || q.value || top === 2) scrollTo(0, y); }
  measure(); const now = performance.now(); let n = 0;
  for (const s of S.values()) { const b = before.get(s); s.fly = null; if (b && s.box && !calm) { const t = place(s, scrollY); s.fly = {x: b.x - t.x, y: b.y + scrollY - t.y, w: b.w / t.w, r: b.rot - t.rot, from: now + Math.min(n++ * 14, 260), ms: 760}; } }
  wake(1400); mark();
}

// ---------- the stickers
const S = new Map(), PADY = 220; let order = [], vw = 1, vh = 1, until = 0, running = false, last = 0, vel = 0, oldY = 0, ptr = null, over = null, drag = null, dragged = false, wipe = {k: 0, from: 0, to: 0, t: 0};
const hash = s => { let h = 7; for (const c of s) h = h * 31 + c.charCodeAt(0) >>> 0; return h; };
function adopt() { // one sticker per repo
  for (const r of items) if (!S.has(r.key)) { const h = hash(r.key); S.set(r.key, {r, tx: null, tilt: ((h % 100) / 100 - .5) * .15, show: 0, hov: 0, press: 0, hold: 0, o: {k: 0, from: 0, to: 0, t: 0}, free: [0, 0], loose: [0, 0], dir: [.707, -.707], bend: [0, 0], born: 0}); order.push(r.key); }
}
function measure() {
  vw = root.clientWidth; vh = innerHeight; const y = scrollY; for (const s of S.values()) s.box = null;
  for (const c of main.querySelectorAll('[data-id]')) { const s = S.get(c.dataset.id), b = c.querySelector('.st').getBoundingClientRect(); if (s) { s.box = {x: b.left, y: b.top + y, w: b.width, h: b.height}; s.cell = c; } }
  const h = $('.hero').getBoundingClientRect(), tall = vw / vh < .85, g = document.createRange(); g.selectNodeContents($('h1')); const tb = g.getBoundingClientRect(); S.forEach(s => { s.hero = null; }); hero = [];
  if (!calm && !q.value) pick([...main.querySelectorAll('[data-id]')], c => S.get(c.dataset.id)?.r).forEach((c, i) => { const p = (tall ? TALL : WIDE)[i], s = S.get(c.dataset.id), b = tall ? {left: 0, top: h.top, width: vw, height: h.height} : tb; s.hero = {x: b.left + p[0] * b.width, y: b.top + y + p[1] * b.height, s: p[2] * b.width, r: p[3] * Math.PI / 180, i}; hero.push(s); });
  if (glx) { const d = Math.min(devicePixelRatio || 1, vw < 800 ? 2 : 1.75), H = vh + PADY * 2; if (glx.w !== vw || glx.h !== H || glx.dpr !== d) glx.size(vw, H, d); } wake();
}
// Where a sticker belongs at this scroll position, before anyone touches it. Page coordinates.
function place(s, y) {
  const b = s.box, ar = s.tx?.ar || 1, w = Math.min(b.w * .96, b.h * ar), T = {x: b.x + w / 2, y: b.y + b.h - w / ar / 2, w, rot: b.h < 100 ? 0 : s.tilt, t: 1, air: 0};
  if (!s.hero) return T; const H = s.hero, from = vh * .06 + H.i * 14, to = clamp(T.y - vh * .78, vh * .55, vh * .93 + H.i * 9), t = clamp((y - from) / (to - from)), e = inout(t) * .6 + t * .4, hw = H.s * Math.min(1, ar ** .5) * (ar > 1 ? 1 : ar ** .5);
  return {x: mix(H.x + s.loose[0], T.x, e), y: mix(H.y + s.loose[1], T.y, e), w: mix(hw, T.w, e), rot: mix(H.r, T.rot, e) + Math.sin(t * Math.PI) * (H.i % 2 ? .3 : -.3), t, air: Math.sin(t * Math.PI)};
}
function want(s) { // load a picture when it is about to be needed
  if (s.asked) return; s.asked = true; const i = new Image(); i.crossOrigin = 'anonymous'; i.decoding = 'async'; let second = false;
  i.onload = () => { s.tx = glx.load(i, vw < 800 ? 440 : 640); wake(1500); }; i.onerror = () => { if (!second) { second = true; i.src = rawPic(s.r.sticker); } }; i.src = pic(s.r.sticker);
}
const tween = (a, now, ms) => { const t = ms ? clamp((now - a.t) / ms) : 1; a.k = mix(a.from, a.to, inout(t)); return t < 1; }, aim = (a, to) => { a.from = a.k; a.to = to; a.t = performance.now(); wake(1200); };
const wake = (ms = 500) => { until = Math.max(until, performance.now() + ms); if (!running && glx) { running = true; last = performance.now(); requestAnimationFrame(frame); } };

function hit(x, y) { // topmost sticker under a point on the page
  for (let i = order.length - 1; i >= 0; i--) { const s = S.get(order[i]), a = s.at; if (!a || !s.tx || s.show < .5 || open && s !== open) continue; const dx = x - a.x, dy = y - a.y, c = Math.cos(-a.rot), n = Math.sin(-a.rot); if (s.tx.solid((dx * c - dy * n) / a.w, (dx * n + dy * c) / (a.w / s.tx.ar))) return s; }
  return null;
}
const lift = s => { const k = s.r.key; order = order.filter(x => x !== k); order.push(k); };

function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000), y = scrollY, ease = k => 1 - Math.exp(-dt * k); last = now; vel = mix(vel, clamp((y - oldY) / Math.max(dt, .008) / 2600, -1, 1), ease(9)); oldY = y; let busy = Math.abs(vel) > .004;
  glx.canvas.style.transform = `translate3d(0,${y - PADY}px,0)`; glx.begin(vw / 2, vh / 2 + PADY);
  busy = tween(wipe, now, calm ? 0 : 620) || busy; if (root.classList.contains('opened')) { panel.style.clipPath = `inset(${(1 - wipe.k) * 100}% 0 0 0)`; if (!wipe.k && !wipe.to) closed(); }
  const cover = wipe.k > 0 ? wipe.k * vh + PADY : 0, h = ptr && !drag ? hit(ptr.x, ptr.y + y) : null; if (!drag) setOver(h && !h.o.to ? h : document.activeElement?.matches?.('[data-id] button:focus-visible') ? S.get(document.activeElement.closest('[data-id]').dataset.id) : null);
  const big = open && panel.querySelector('.big')?.getBoundingClientRect();
  for (const key of order) {
    const s = S.get(key); if (!s.box) { if (s.show > .01 && s.at) s.show = mix(s.show, 0, ease(16)); else { s.show = 0; continue; } }
    const p = s.box ? place(s, y) : {...s.at, t: 1, air: 0}, mid = p.y - y; if (!s.tx) { if (mid > -vh && mid < vh * 2.2) want(s); continue; }
    if (s.box) { if (!s.born) s.born = now + (s.hero ? 120 + s.hero.i * 95 : 0); if (now < s.born) { busy = true; continue; } s.show = clamp((now - s.born) / (s.hero ? 130 : 220)); }
    const birth = s.hero && !calm ? slap(clamp((now - s.born) / 420)) : 1; if (birth < 1 || s.show < 1) busy = true;
    const moving = tween(s.o, now, calm ? 0 : 820), o = s.o.k, arc = Math.sin(o * Math.PI); busy = busy || moving;
    s.hov = mix(s.hov, over === s ? 1 : 0, ease(11)); s.hold = mix(s.hold, drag?.s === s && drag.moved ? 1 : 0, ease(13)); s.press = mix(s.press, drag?.s === s && !drag.moved ? 1 : 0, ease(18)); if (Math.abs(s.hov - (over === s)) > .004 || s.hold > .004 || s.press > .004) busy = true;
    let {x, y: py, w, rot, air} = p, far = 0; if (s.fly) { const t = clamp((now - s.fly.from) / s.fly.ms), k = 1 - inout(t); x += s.fly.x * k; py += s.fly.y * k; w *= mix(1, s.fly.w, k); rot += s.fly.r * k; far = Math.sin(t * Math.PI) * Math.min(1, Math.hypot(s.fly.x, s.fly.y) / 300); if (t >= 1) s.fly = null; else busy = true; }
    const home = {x, y: py - y + PADY, w, rot}; x += s.free[0]; py += s.free[1];
    if (o > 0 && s.big) { const b = open === s && big ? big : s.big, bw = Math.min(b.width, b.height * s.tx.ar); if (open === s && big) s.big = big; x = mix(x, b.left + b.width / 2, o); py = mix(py, b.top + b.height / 2 + y, o); w = mix(w, bw, o); rot = mix(rot, -.045, o) + arc * .22; if (ptr && o === 1 && !calm) { s.look = mix(s.look || 0, (ptr.x / vw - .5) * .07, ease(5)); rot += s.look; if (Math.abs(s.look - (ptr.x / vw - .5) * .07) > .001) busy = true; } }
    w *= mix(1.55, 1, birth); const z = air * 120 + far * 90 + s.hold * 85 + s.hov * 5 + arc * 230 + o * 26 + (1 - birth) * 160, pull = clamp(s.hov * .31 + s.press * .12 + air * .34 + far * .3 + arc * .62, 0, .78) * Math.min(w, w / s.tx.ar * 1.2);
    s.bend[0] = mix(s.bend[0], s.hold * clamp((drag?.vx || 0) * -.05, -1, 1), ease(10)); s.bend[1] = mix(s.bend[1], s.hold * clamp((drag?.vy || 0) * -.05, -1, 1) + (calm ? 0 : vel * .62 * (1 - o)), ease(10)); if (Math.hypot(...s.bend) > .01) busy = true;
    s.at = {x, y: py, w, rot, t: p.t}; const Y = py - y + PADY, r = Math.hypot(w, w / s.tx.ar) * .75 + 60; if (Y < -r || Y > vh + PADY * 2 + r) continue;
    glx.cut(cover); if (p.t === 1 && s.box && (o > .02 || Math.hypot(...s.free) > 6)) glx.gap(s.tx, home, look(s), .13);
    glx.cut(o > .3 ? 0 : cover);
    glx.draw(s.tx, {x, y: Y, w, rot, z, dir: s.dir, peel: pull, bend: s.bend, alpha: s.show, gloss: clamp(s.hov + o + s.hold), sheen: ptr ? (ptr.x - x) / w * .5 : -.9});
  }
  if (drag) { drag.vx *= .86; drag.vy *= .86; busy = true; } if (busy) until = Math.max(until, now + 120);
  if (now < until) requestAnimationFrame(frame); else running = false;
}
const look = s => ({red: [.25, 0, 0], ink: [1, .93, .85]})[view === 'list' || q.value ? '' : LOOK[s.r.section]] || [.07, .05, .03];
function setOver(s) {
  if (s === over) return; over = s; root.style.cursor = s ? open ? 'default' : 'grab' : ''; tag.classList.toggle('show', !!(s && !open && s.at.t < .6)); if (!s) return; tag.textContent = s.r.title;
  if (s.hov < .2 && ptr) { const a = s.at, dx = ptr.x - a.x, dy = ptr.y + scrollY - a.y; s.dir = [dx < 0 ? -.707 : .707, dy < 0 ? -.707 : .707]; } // the corner nearest the cursor lifts
  if (!open) lift(s);
}

// ---------- hands
const away = s => Math.hypot(...s.free) > 6 || Math.hypot(...s.loose) > 6, free = e => !e.target.closest?.('#dock,header,a,input'), tagAt = e => { tag.style.transform = `translate(${Math.min(e.clientX + 16, vw - 130)}px,${e.clientY + 20}px)`; };
addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse') return; ptr = free(e) || drag ? {x: e.clientX, y: e.clientY} : null; tagAt(e); wake();
  if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY + scrollY - drag.y; if (!drag.moved && Math.hypot(dx, dy) > 5) { drag.moved = true; lift(drag.s); tag.classList.remove('show'); root.style.cursor = 'grabbing'; }
  if (drag.moved) { drag.vx = mix(drag.vx, e.movementX, .4); drag.vy = mix(drag.vy, e.movementY, .4); drag.f[0] = drag.fx + dx; drag.f[1] = drag.fy + dy; }
}, {passive: true});
document.addEventListener('pointerleave', () => { ptr = null; wake(); });
addEventListener('pointerdown', e => { dragged = false; if (!glx || open || e.pointerType !== 'mouse' || e.button || !free(e)) return; const s = hit(e.clientX, e.clientY + scrollY); if (!s) return; e.preventDefault(); const f = s.at.t < .5 ? s.loose : s.free; drag = {s, f, x: e.clientX, y: e.clientY + scrollY, fx: f[0], fy: f[1], vx: 0, vy: 0, moved: false}; wake(); });
addEventListener('pointerup', () => { if (!drag) return; dragged = drag.moved; drag = null; root.style.cursor = ''; over = null; $('#back').hidden = ![...S.values()].some(away); wake(900); });
addEventListener('click', e => {
  if (dragged) { dragged = false; e.preventDefault(); e.stopPropagation(); return; } if (!free(e) || open || e.ctrlKey || e.metaKey) return;
  const s = (glx && hit(e.clientX, e.clientY + scrollY)) || S.get(e.target.closest('[data-id]')?.dataset.id); if (s) { e.preventDefault(); show(s); }
}, true);
document.addEventListener('focusin', () => wake()); document.addEventListener('focusout', () => wake());
$('#back').onclick = () => { const now = performance.now(); let n = 0; for (const s of S.values()) if (away(s)) { const k = s.at.t < .5 ? 1 : 0; s.fly = {x: s.free[0] + s.loose[0] * k, y: s.free[1] + s.loose[1] * k, w: 1, r: 0, from: now + n++ * 50, ms: 640}; s.free[0] = s.free[1] = s.loose[0] = s.loose[1] = 0; } $('#back').hidden = true; wake(1500); };

// ---------- one repo, opened
const when = d => { const days = Math.round((new Date(d) - Date.now()) / 864e5), f = new Intl.RelativeTimeFormat('en', {numeric: 'auto'}); return days > -14 ? f.format(Math.min(days, 0), 'day') : days > -60 ? f.format(Math.round(days / 7), 'week') : days > -700 ? f.format(Math.round(days / 30.4), 'month') : f.format(Math.round(days / 365), 'year'); };
const LICENCE = {custom: 'See the repo', 'see the repo': 'See the repo', 'none stated': 'None stated'};
function show(s, turn) {
  const r = s.r, g = about[r.repo] || {}, back = open?.cell || s.cell, list = [...main.querySelectorAll('[data-id]')].map(c => c.dataset.id), i = list.indexOf(r.key), step = n => S.get(list[(i + n + list.length) % list.length]);
  if (open && open !== s) aim(open.o, 0); const was = open; open = s; s.back = was?.back || back; panel.className = ({red: 'ink', ink: 'red', cream: 'red', paper: 'red'})[view === 'list' ? 'cream' : LOOK[r.section]] || 'red';
  const more = g.description && norm(g.description) !== norm(r.what) ? g.description.length > 230 ? g.description.slice(0, 230).replace(/\s+\S*$/, '') + '…' : g.description : '', by = r.original ? el('a', {href: 'https://github.com/' + encodeURI(r.original)}, r.original.split('/')[0]) : 'Nexlevr';
  const facts = [['Made by', by], r.licence && ['Licence', LICENCE[r.licence] || r.licence], g.pushed_at && ['Last change', when(g.pushed_at)]].filter(Boolean), art = el('div', {className: 'big'}); if (!glx) art.append(el('img', {alt: '', src: pic(r.sticker)}));
  const keys = [el('a', {className: 'stk ' + (panel.className === 'red' ? 'dark' : ''), href: safe(r.live || r.link)}, r.live ? 'Open the live site' : r.repo ? 'Open the repo' : 'Open ' + r.title), r.live && r.live !== r.link && el('a', {className: 'stk pale', href: safe(r.link)}, 'Open the repo'), r.original && el('a', {className: 'stk pale', href: 'https://github.com/' + encodeURI(r.original)}, 'See the original')];
  panel.replaceChildren(el('div', {className: 'in'}, art, el('div', {}, el('h2', {id: 'name', className: r.title.length > 13 ? 'long' : ''}, breaks(r.title)), el('p', {className: 'what'}, r.what), more && el('p', {className: 'about'}, more), el('dl', {}, facts.flatMap(([a, b]) => [el('dt', {}, a), el('dd', {}, b)])), el('div', {className: 'keys'}, keys)), list.length > 1 && el('div', {className: 'turn'}, el('button', {type: 'button', onclick: () => show(step(-1), true)}, 'Back: ' + step(-1).r.title), el('button', {type: 'button', onclick: () => show(step(1), true)}, 'Next: ' + step(1).r.title))),
    el('div', {className: 'top'}, el('button', {className: 'stk pale', type: 'button', id: 'shut', onclick: shut}, 'Stick it back')));
  root.classList.add('opened'); for (const x of document.querySelectorAll('header,.hero,main,.add,footer,#dock')) x.inert = true; panel.scrollTop = 0; tag.classList.remove('show'); history.replaceState(null, '', '#' + slug(r));
  if (glx) { s.big = panel.querySelector('.big').getBoundingClientRect(); s.dir = [.707, -.707]; lift(s); aim(s.o, 1); if (!turn) aim(wipe, 1); } else panel.style.clipPath = 'none'; $('#shut').focus({preventScroll: true});
}
function shut() { if (!open) return; const s = open; history.replaceState(null, '', location.pathname); if (glx) { aim(s.o, 0); aim(wipe, 0); } open = null; over = null; for (const x of document.querySelectorAll('[inert]')) x.inert = false; (s.cell?.isConnected ? s.cell : s.back)?.querySelector('button')?.focus({preventScroll: true}); if (!glx) closed(); }
function closed() { root.classList.remove('opened'); panel.replaceChildren(); panel.style.clipPath = ''; }
addEventListener('keydown', e => {
  if (open) { if (e.key === 'Escape') shut(); else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') panel.querySelector(`.turn button:${e.key === 'ArrowRight' ? 'last' : 'first'}-child`)?.click(); else if (e.key === 'Tab') { const f = [...panel.querySelectorAll('a,button')], i = f.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } } return; }
  if (e.key === '/' && document.activeElement !== q) { e.preventDefault(); q.focus(); } else if (e.key === 'Escape' && q.value) { q.value = ''; render(); }
});

// ---------- dock
const mark = () => { let at = ''; if (!q.value) for (const b of $('#tabs').children) { const t = document.getElementById(b.dataset.to); if (t && t.getBoundingClientRect().top < vh * .5) at = b.dataset.to; } const f = $('#add').getBoundingClientRect().top < vh * .4; for (const b of $('#tabs').children) b.setAttribute('aria-current', !f && b.dataset.to === at); };
addEventListener('scroll', () => { wake(); mark(); }, {passive: true}); panel.addEventListener('scroll', () => wake(), {passive: true}); let wait; addEventListener('resize', () => { clearTimeout(wait); wait = setTimeout(() => { if (data) { measure(); pile(); } }, 80); });
q.oninput = () => { clearTimeout(q.t); q.t = setTimeout(() => render(1), 110); }; $('#view').onclick = () => { view = view === 'list' ? 'stickers' : 'list'; render(2); };
const settle = () => { if (data) { measure(); pile(); } }; document.fonts?.ready.then(settle); document.fonts?.addEventListener('loadingdone', settle);

// ---------- start
const keyed = r => ({...r, key: r.repo || r.title});
function pile() { // the same title stickers as plain pictures, when there is no WebGL or the person prefers less motion
  if (glx && !calm) return; $('.pile')?.remove(); const tall = innerWidth / innerHeight < .85, H = $('.hero').getBoundingClientRect(), g = document.createRange(); g.selectNodeContents($('h1')); const t = g.getBoundingClientRect(), b = tall ? {left: 0, top: 0, width: H.width, height: H.height} : {left: t.left, top: t.top - H.top, width: t.width, height: t.height}, h = el('div', {className: 'pile', 'aria-hidden': 'true'});
  pick(items, r => r).forEach((r, i) => { const p = (tall ? TALL : WIDE)[i], k = p[2] * b.width, m = el('img', {alt: '', src: pic(r.sticker)}); m.style.cssText = `left:${b.left + p[0] * b.width - k / 2}px;top:${b.top + p[1] * b.height - k / 2}px;width:${k}px;height:${k}px;transform:rotate(${p[3]}deg)`; h.append(m); }); $('.hero').append(h);
}
async function newest() { // repos made since the last hourly update show up at once, and every repo gets its latest description and date
  const res = await fetch(ORG); if (!res.ok) return; const all = (await res.json()).filter(x => !x.private); for (const x of all) about[x.full_name] = {description: x.description, pushed_at: x.pushed_at};
  const known = new Set([...items.map(x => norm(x.repo)), ...data.ignore.map(norm)]), ids = new Set(items.map(x => x.id).filter(Boolean)), places = new Set(data.sections.map(s => s.id)), used = new Set(items.map(r => r.sticker)), spare = (data.stickers || []).filter(s => !used.has(s));
  const fresh = all.filter(x => !known.has(norm(x.full_name)) && !ids.has(x.id)).map((x, i) => keyed({repo: x.full_name, title: x.name.replace(/[-_.]+/g, ' '), what: x.description || 'New from Nexlevr', section: (x.topics || []).find(t => places.has(t) && t !== 'open-source') || 'new', link: x.html_url, live: x.homepage || '', sticker: spare[i % spare.length] || '06-robot-standing'}));
  if (fresh.length) { items = sorted([...items, ...fresh]); adopt(); tabs(); render(); }
}
const sorted = list => { const at = Object.fromEntries(data.sections.map((s, i) => [s.id, i])); return list.map((r, i) => [r, i]).sort((a, b) => (at[a[0].section] ?? 99) - (at[b[0].section] ?? 99) || a[1] - b[1]).map(x => x[0]); };
(async () => {
  for (const u of SHEET) { try { const r = await fetch(u); if (r.ok) { data = await r.json(); break; } } catch {} }
  if (!data) { main.replaceChildren(el('section', {className: 'sec cream'}, el('div', {className: 'none'}, el('h2', {}, 'The sheet did not open.'), el('p', {}, 'Check your connection and reload the page.'), el('a', {className: 'stk', href: 'https://github.com/Nexlevr'}, 'See the repos on GitHub')))); return; }
  items = sorted(data.items.map(r => keyed({sticker: '06-robot-standing', ...r}))); adopt(); tabs(); render(); pile();
  const to = decodeURIComponent(location.hash.slice(1)), s = to && [...S.values()].find(x => slug(x.r) === to); if (s && s.cell) { scrollTo(0, Math.max(0, s.cell.getBoundingClientRect().top + scrollY - vh * .2)); show(s); } else if (to) go(to, true);
  newest().catch(() => {});
})();
if (window.__test) Object.assign(window.__test, {S, show, shut, render, hit, get order() { return order; }});
