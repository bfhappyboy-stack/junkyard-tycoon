// Mini-games for the junk-yard spots: four quick touch games (5-20 s each). Pure DOM, no libraries.
//   needle  - stop the swinging needle inside the green zone (3 throws)
//   rush    - tap the button as fast as you can for 8 s
//   simon   - watch the bolts light up, then repeat the pattern (two rounds)
//   whack   - tap the 🔩 that pop out of the holes, never the 💣
// playMini({ game, title, icon, boostLine, onStart, onFinish(score) -> html, onClose }) shows the intro, runs the game,
// then a result panel. Score is 0..1. onStart fires when Play is pressed (that is when a use is spent).
const RULES = {
  needle: 'Stop the needle inside the green zone. Three throws, and it gets faster each time.',
  rush: 'Tap the big button as fast as you can. You have 8 seconds once you start.',
  simon: 'Watch the lights, then tap the same order. Two rounds: 3 lights, then 5.',
  whack: 'Tap the 🔩 as they pop up. Don’t touch the 💣!',
};
const STAR_TXT = ['Nothing this time', 'Not bad', 'Great!', 'Perfect!'];
export const stars = s => (s < 0.2 ? 0 : s < 0.5 ? 1 : s < 0.8 ? 2 : 3);

let root = null, active = null;
function ensureRoot() {
  if (root) return root;
  root = document.createElement('div'); root.id = 'mg';
  document.body.appendChild(root);
  return root;
}
export const isMiniOpen = () => !!active;

export function playMini(o) {
  if (active) return;
  const r = ensureRoot();
  const sess = { closed: false, timers: [], raf: 0 };
  active = sess;
  r.innerHTML = '';
  r.classList.add('show');
  const box = document.createElement('div'); box.className = 'mgbox'; box.dataset.game = o.game; box.dataset.state = 'intro';
  r.appendChild(box);
  const later = (fn, ms) => { const id = setTimeout(() => { if (!sess.closed) fn(); }, ms); sess.timers.push(id); return id; };
  const onFrame = fn => { const tick = t => { if (sess.closed) return; fn(t); sess.raf = requestAnimationFrame(tick); }; sess.raf = requestAnimationFrame(tick); };
  const close = played => {
    if (sess.closed) return;
    sess.closed = true; sess.timers.forEach(clearTimeout); cancelAnimationFrame(sess.raf);
    r.classList.remove('show'); r.innerHTML = ''; active = null;
    o.onClose && o.onClose(played);
  };
  box.innerHTML = `<div class="mgtitle">${o.icon} ${o.title}</div><div class="mgboost">${o.boostLine}</div>
    <div class="mgrules">${RULES[o.game]}</div>
    <div class="mgbtns"><button id="mgCancel" class="ghost">Not now</button><button id="mgPlay" class="go">▶ Play</button></div>`;
  box.querySelector('#mgCancel').addEventListener('click', () => close(false));
  box.querySelector('#mgPlay').addEventListener('click', () => {
    if (box.dataset.state !== 'intro') return;
    box.dataset.state = 'play';
    o.onStart && o.onStart();
    box.innerHTML = `<div class="mgtitle">${o.icon} ${o.title}</div><div class="mgboost">${o.boostLine}</div><div class="mgstage" id="mgStage"></div>`;
    GAMES[o.game](box, box.querySelector('#mgStage'), { later, onFrame, finish });
  });
  let finished = false;
  function finish(score) {
    if (finished || sess.closed) return; finished = true;
    score = Math.max(0, Math.min(1, score));
    box.dataset.state = 'result'; box.dataset.score = score.toFixed(3);
    const st = stars(score);
    const html = o.onFinish ? o.onFinish(score) : '';
    box.innerHTML = `<div class="mgtitle">${o.icon} ${o.title}</div>
      <div class="mgstars" data-stars="${st}">${'⭐'.repeat(st)}${'☆'.repeat(3 - st)}</div>
      <div class="mgrate">${STAR_TXT[st]}</div><div class="mgres" id="mgResult">${html}</div>
      <div class="mgbtns"><button id="mgDone" class="go">Collect</button></div>`;
    box.querySelector('#mgDone').addEventListener('click', () => close(true));
  }
}

const rnd = (a, b) => a + Math.random() * (b - a);
const GAMES = {
  needle(box, stage, { later, onFrame, finish }) {
    const speeds = [1.0, 1.3, 1.6], widths = [0.2, 0.16, 0.13];
    stage.innerHTML = `<div class="nrd" id="mgRound">Throw 1 / 3</div>
      <div class="nbar" id="mgBar"><div class="nzone" id="mgZone"></div><div class="nneedle" id="mgNeedle"></div></div>
      <div class="nmsg" id="mgMsg">&nbsp;</div><button class="mgact" id="mgAct">✋ STOP</button>`;
    const zone = stage.querySelector('#mgZone'), needle = stage.querySelector('#mgNeedle'), msg = stage.querySelector('#mgMsg'), rd = stage.querySelector('#mgRound');
    let round = 0, scores = [], c = 0.5, w = 0.2, t0 = performance.now(), live = false, pos = 0, tmo = 0;
    function begin() {
      c = rnd(0.22, 0.78); w = widths[round]; t0 = performance.now(); live = true;
      zone.style.left = ((c - w / 2) * 100) + '%'; zone.style.width = (w * 100) + '%';
      box.dataset.zone0 = (c - w / 2).toFixed(3); box.dataset.zone1 = (c + w / 2).toFixed(3); box.dataset.round = round + 1;
      rd.textContent = `Throw ${round + 1} / 3`; msg.innerHTML = '&nbsp;';
      tmo = later(() => stop(true), 6000);
    }
    const posAt = now => { const ph = ((now - t0) / 1000 * speeds[round]) % 2; return ph < 1 ? ph : 2 - ph; };
    box.__needle = () => ({ pos: live ? posAt(performance.now()) : pos, c, w, speed: speeds[round], live, round: round + 1, t0 }); // test hook
    function stop(timeout) {
      if (!live) return; live = false; clearTimeout(tmo);
      if (!timeout) pos = posAt(performance.now()); // score where the needle is right now, not at the last frame
      const d = Math.abs(pos - c), hw = w / 2;
      const s = timeout ? 0 : d <= hw / 3 ? 1 : d <= hw ? 0.8 : Math.max(0, 0.3 - (d - hw) * 2);
      scores.push(s); box.dataset.scores = scores.map(x => x.toFixed(2)).join(',');
      msg.textContent = timeout ? 'Too slow!' : s >= 1 ? 'Bullseye!' : s >= 0.8 ? 'In the zone' : s > 0 ? 'Close…' : 'Missed';
      round++;
      if (round >= 3) later(() => finish(scores.reduce((a, b) => a + b, 0) / 3), 800);
      else later(begin, 800);
    }
    onFrame(now => {
      if (live) pos = posAt(now);
      needle.style.left = (pos * 100) + '%'; box.dataset.pos = pos.toFixed(3);
    });
    const hit = e => { e.preventDefault(); stop(false); };
    stage.querySelector('#mgAct').addEventListener('pointerdown', hit);
    stage.querySelector('#mgBar').addEventListener('pointerdown', hit);
    begin();
  },
  rush(box, stage, { later, onFrame, finish }) {
    stage.innerHTML = `<div class="rcnt" id="mgCount">0</div><div class="rtime"><i id="mgTime"></i></div>
      <button class="mgact big" id="mgAct">TAP!</button><div class="nmsg" id="mgMsg">Tap to start the clock</div>`;
    const cnt = stage.querySelector('#mgCount'), bar = stage.querySelector('#mgTime'), btn = stage.querySelector('#mgAct'), msg = stage.querySelector('#mgMsg');
    const DUR = 8000, GOAL = 40;
    let taps = 0, t0 = 0, done = false;
    box.dataset.taps = 0;
    const idle = later(() => { if (!t0) end(); }, 8000);
    function end() { if (done) return; done = true; msg.textContent = 'Time!'; btn.disabled = true; later(() => finish(Math.min(1, taps / GOAL)), 500); }
    btn.addEventListener('pointerdown', e => {
      e.preventDefault(); if (done) return;
      if (!t0) { t0 = performance.now(); clearTimeout(idle); msg.textContent = 'Go go go!'; }
      taps++; cnt.textContent = taps; box.dataset.taps = taps;
      btn.classList.remove('pulse'); void btn.offsetWidth; btn.classList.add('pulse');
    });
    onFrame(now => {
      if (!t0 || done) return;
      const f = Math.min(1, (now - t0) / DUR); bar.style.width = (100 - f * 100) + '%';
      if (f >= 1) end();
    });
  },
  simon(box, stage, { later, finish }) {
    const lens = [3, 5], COL = ['#e63946', '#3a86ff', '#52b788', '#ffb703'], SYM = ['🔩', '⚙️', '🔧', '🔨'];
    stage.innerHTML = `<div class="nrd" id="mgRound">Watch…</div><div class="spads">${COL.map((c, i) => `<button class="spad" id="mgPad${i}" data-i="${i}" style="--c:${c}">${SYM[i]}</button>`).join('')}</div><div class="nmsg" id="mgMsg">&nbsp;</div>`;
    const pads = [...stage.querySelectorAll('.spad')], rd = stage.querySelector('#mgRound'), msg = stage.querySelector('#mgMsg');
    let round = 0, seq = [], idx = 0, correct = 0, accept = false, idleT = 0;
    const flash = (i, ms = 380) => { pads[i].classList.add('lit'); later(() => pads[i].classList.remove('lit'), ms); };
    function startRound() {
      seq = Array.from({ length: lens[round] }, () => Math.floor(Math.random() * 4)); idx = 0; accept = false;
      box.dataset.phase = 'watch'; box.dataset.seq = seq.join(','); box.dataset.round = round + 1;
      rd.textContent = `Round ${round + 1} / 2: watch…`; msg.innerHTML = '&nbsp;';
      seq.forEach((p, n) => later(() => flash(p, 400), 700 + n * 620));
      later(() => { accept = true; box.dataset.phase = 'repeat'; rd.textContent = `Round ${round + 1} / 2: your turn`; armIdle(); }, 700 + seq.length * 620);
    }
    function armIdle() { clearTimeout(idleT); idleT = later(() => endRound(false), 8000); }
    function endRound(ok) {
      accept = false; clearTimeout(idleT); box.dataset.phase = 'between';
      msg.textContent = ok ? 'Perfect run!' : 'Wrong one…';
      round++;
      if (round >= lens.length) later(() => finish(correct / lens.reduce((a, b) => a + b, 0)), 800);
      else later(startRound, 900);
    }
    pads.forEach(p => p.addEventListener('pointerdown', e => {
      e.preventDefault(); if (!accept) return;
      const i = +p.dataset.i; flash(i, 220);
      if (i === seq[idx]) { idx++; correct++; box.dataset.correct = correct; armIdle(); if (idx >= seq.length) endRound(true); }
      else endRound(false);
    }));
    startRound();
  },
  whack(box, stage, { later, finish }) {
    stage.innerHTML = `<div class="nrd" id="mgRound">Points: <b id="mgPts">0</b></div><div class="wgrid">${Array.from({ length: 9 }, (_, i) => `<button class="hole" id="mgHole${i}" data-i="${i}"></button>`).join('')}</div><div class="nmsg" id="mgMsg">Tap 🔩 — not 💣</div>`;
    const holes = [...stage.querySelectorAll('.hole')], pts$ = stage.querySelector('#mgPts');
    const kinds = ['g', 'g', 'g', 'g', 'g', 'g', 'g', 'g', 'g', 'b', 'b', 'b'];
    for (let i = kinds.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [kinds[i], kinds[j]] = [kinds[j], kinds[i]]; }
    let n = 0, pts = 0; box.dataset.pts = 0;
    const open = new Set();
    function spawn() {
      const free = holes.map((_, i) => i).filter(i => !open.has(i));
      const i = free[Math.floor(Math.random() * free.length)], k = kinds[n], h = holes[i];
      open.add(i); h.className = 'hole up ' + (k === 'g' ? 'good' : 'bomb'); h.textContent = k === 'g' ? '🔩' : '💣'; h.dataset.k = k;
      const up = n < 5 ? 1000 : 820;
      later(() => { if (open.has(i)) { open.delete(i); h.className = 'hole'; h.textContent = ''; } }, up);
      n++;
      if (n < kinds.length) later(spawn, n < 5 ? 850 : 680); else later(() => finish(Math.min(1, pts / 8)), up + 500);
    }
    holes.forEach(h => h.addEventListener('pointerdown', e => {
      e.preventDefault(); const i = +h.dataset.i; if (!open.has(i)) return;
      open.delete(i); const k = h.dataset.k;
      if (k === 'g') { pts++; h.className = 'hole hit'; h.textContent = '✨'; } else { pts = Math.max(0, pts - 1); h.className = 'hole boom'; h.textContent = '💥'; }
      pts$.textContent = pts; box.dataset.pts = pts;
      later(() => { h.className = 'hole'; h.textContent = ''; }, 300);
    }));
    later(spawn, 500);
  },
};
