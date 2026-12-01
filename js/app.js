import { LESSONS, LEVELS, allPaths } from './lessons.js';
import { Board, PALETTE, TOOLS, K } from './board.js';
import { Guide } from './guide.js';
import * as store from './store.js';
import { sfx, speak, stopSpeak, onTalk, audioCfg, preload, hasRecording } from './audio.js';
import { P } from './phrases.js';
import { confetti, floatStars, mascot } from './fx.js';

const app = document.getElementById('app');
let state = store.load();
const save = () => store.save(state);
const applySettings = () => { audioCfg.voice = state.settings.voice; audioCfg.sound = state.settings.sound; };
applySettings();

const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const $ = (sel, root = document) => root.querySelector(sel);
const pick = (arr) => arr[(Math.random() * arr.length) | 0];
const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);

onTalk((on) => document.body.classList.toggle('talking', !!on));

const BASE_STAMPS = ['⭐', '❤️', '🌈', '🌼', '🎈', '🍓', '🦄', '👑', '🍭', '☁️'];
const earnedStickers = () => LESSONS.filter((l) => state.stars[l.id]).map((l) => l.emoji);


// ---------- router ----------
let cleanup = null;
const screens = {};
function go(name, ...args) {
  cleanup?.();
  cleanup = null;
  stopSpeak();
  app.replaceChildren();
  document.querySelectorAll('.overlay').forEach((o) => o.remove());
  cleanup = screens[name](...args) || null;
  window.scrollTo(0, 0);
}

function jump(el) {
  if (!el) return;
  el.classList.remove('jump');
  void el.offsetWidth;
  el.classList.add('jump');
}

function overlay(html) {
  const o = h(`<div class="overlay">${html}</div>`);
  document.body.append(o);
  return o;
}

function toast(text) {
  const t = h(`<div class="toast">${esc(text)}</div>`);
  document.body.append(t);
  setTimeout(() => t.remove(), 2200);
}

// Every lesson is open so the child can pick freely; the map order only suggests easy → hard.
const unlocked = () => true;
const starRow = (n, total = 3) => Array.from({ length: total }, (_, i) => `<span class="${i < n ? 'on' : ''}">★</span>`).join('');

// Greeting with the child's name if it was recorded (npm run voice -- <name>), else the plain one.
function greet(name) {
  speak(name && hasRecording(P.helloName(name)) ? P.helloName(name) : P.hello);
}

// ---------- splash ----------
screens.splash = () => {
  const el = h(`
    <div class="screen splash">
      <div class="splash-mascot">${mascot()}</div>
      <h1 class="logo"><span>Р</span><span>и</span><span>с</span><span>о</span><span>в</span><span>а</span><span>ш</span><span>к</span><span>а</span></h1>
      <button class="btn big pulse" id="start">▶&nbsp; Начать</button>
    </div>`);
  app.append(el);
  $('#start', el).onclick = () => {
    sfx.unlock();
    sfx.pop();
    const n = state.name.trim();
    greet(n);
    go('home', true);
  };
};

// ---------- home: the lesson map ----------
screens.home = (greeted = false) => {
  const n = state.name.trim();
  const done = LESSONS.filter((l) => state.stars[l.id]).length;
  const nextIdx = LESSONS.findIndex((l, i) => unlocked(i) && !state.stars[l.id]);
  const el = h(`
    <div class="screen home">
      <header class="topbar">
        <div class="hello">
          <div class="mascot-sm" id="mascot">${mascot()}</div>
          <div class="bubble">${n ? `Привет, ${esc(n)}!` : 'Привет!'} Что нарисуем сегодня?</div>
        </div>
        <nav class="nav">
          <button data-go="studio" class="navbtn c-orange"><span>🎨</span>Рисовать</button>
          <button data-go="gallery" class="navbtn c-blue"><span>🖼️</span>Галерея</button>
          <button data-go="stickers" class="navbtn c-pink"><span>🏅</span>Наклейки <b>${done}</b></button>
          <button data-go="parents" class="navbtn tiny" aria-label="Для родителей">⚙️</button>
        </nav>
      </header>
      <h2 class="map-title">Учимся рисовать</h2>
      <div class="mode" role="group" aria-label="Где рисуем">
        <button data-mode="screen" class="${state.settings.paper ? '' : 'sel'}"><span>📱</span>На экране</button>
        <button data-mode="paper" class="${state.settings.paper ? 'sel' : ''}"><span>📄</span>На бумаге</button>
      </div>
      <div class="map" id="map"></div>
    </div>`);
  app.append(el);

  el.querySelectorAll('[data-mode]').forEach((b) => {
    b.onclick = () => {
      state.settings.paper = b.dataset.mode === 'paper';
      save();
      el.querySelectorAll('[data-mode]').forEach((x) => x.classList.toggle('sel', x === b));
      sfx.pop();
      jump(b);
      speak(state.settings.paper ? P.modePaper : P.modeScreen);
    };
  });

  const map = $('#map', el);
  let lastLevel = 0;
  let row = null; // grid of circles for the current level
  LESSONS.forEach((l, i) => {
    if (l.level !== lastLevel) {
      lastLevel = l.level;
      map.append(h(`<div class="level-h">${LEVELS[l.level]}</div>`));
      row = h('<div class="level-row"></div>');
      map.append(row);
    }
    const open = unlocked(i);
    const stars = state.stars[l.id] || 0;
    const node = h(`
      <div class="stop">
        <button class="node ${open ? '' : 'locked'} ${i === nextIdx ? 'current' : ''}" style="--c:${l.color}" aria-label="${l.title}">
          <span class="em">${open ? l.emoji : '🔒'}</span>
        </button>
        <div class="label">${l.title}</div>
        <div class="stars">${open ? starRow(stars) : ''}</div>
      </div>`);
    $('.node', node).onclick = () => {
      if (!open) { sfx.nope(); speak(P.locked); jump($('.node', node)); return; }
      sfx.pop();
      go('lesson', l.id);
    };
    row.append(node);
  });

  el.querySelectorAll('[data-go]').forEach((b) => { b.onclick = () => { sfx.tap(); go(b.dataset.go); }; });
  $('#mascot', el).onclick = () => { jump($('#mascot', el)); sfx.pop(); speak(pick(P.mascotTaps)); };

  if (!greeted && nextIdx >= 0) speak(P.letsDraw(LESSONS[nextIdx]));
  setTimeout(() => $('.node.current', el)?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 300);
};

// ---------- toolbox ----------
function toolbox(board, tools) {
  const stamps = [...new Set([...earnedStickers(), ...BASE_STAMPS])];
  const el = h(`
    <div class="toolbox">
      <div class="tools">${tools.map((t) => `<button class="tool" data-tool="${t}" aria-label="${TOOLS[t].name}">${TOOLS[t].icon}</button>`).join('')}</div>
      <div class="sizes">${[0, 1, 2].map((i) => `<button class="size" data-size="${i}" aria-label="Размер ${i + 1}"><i style="--d:${8 + i * 10}px"></i></button>`).join('')}</div>
      <div class="palette">${PALETTE.map(([c, n]) => `<button class="swatch" data-color="${c}" aria-label="${n}" style="--c:${c}"></button>`).join('')}</div>
      <div class="stamps">${stamps.map((s) => `<button class="stampbtn" data-stamp="${s}">${s}</button>`).join('')}</div>
    </div>`);
  const sync = () => {
    el.querySelectorAll('[data-tool]').forEach((b) => b.classList.toggle('sel', b.dataset.tool === board.tool));
    el.querySelectorAll('[data-size]').forEach((b) => b.classList.toggle('sel', +b.dataset.size === board.size));
    el.querySelectorAll('[data-color]').forEach((b) => b.classList.toggle('sel', b.dataset.color === board.color));
    el.querySelectorAll('[data-stamp]').forEach((b) => b.classList.toggle('sel', b.dataset.stamp === board.stamp));
    const t = board.tool;
    el.style.setProperty('--cur', t === 'eraser' ? '#ddd' : board.color);
    $('.sizes', el).hidden = t === 'fill';
    $('.palette', el).hidden = ['eraser', 'stamp', 'rainbow', 'glitter'].includes(t);
    $('.stamps', el).hidden = t !== 'stamp';
  };
  el.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    sfx.tap();
    if (b.dataset.tool) { board.tool = b.dataset.tool; speak(TOOLS[board.tool].name); }
    if (b.dataset.size) board.size = +b.dataset.size;
    if (b.dataset.color) { board.color = b.dataset.color; speak(PALETTE.find(([c]) => c === board.color)[1]); }
    if (b.dataset.stamp) board.stamp = b.dataset.stamp;
    jump(b);
    sync();
  };
  sync();
  el.sync = sync;
  return el;
}

// ---------- scoring a step (kind: never fails, 1..3 stars) ----------
function densify(points) {
  const out = [];
  points.forEach(([x, y], i) => {
    if (i) {
      const [px, py] = points[i - 1];
      const n = Math.floor(Math.hypot(x - px, y - py) / 3);
      for (let k = 1; k < n; k++) out.push([px + ((x - px) * k) / n, py + ((y - py) * k) / n]);
    }
    out.push([x, y]);
  });
  return out;
}

function scoreStep(guide, paths, ops) {
  const strokes = ops.filter((o) => o.type === 'stroke' && o.tool !== 'eraser');
  if (!strokes.length) return 0;
  const target = paths.flatMap((d) => guide.sample(d, 6));
  const mine = strokes.flatMap((o) => densify(o.points.map(([x, y]) => [x / K, y / K])));
  const near = (p, arr, r) => arr.some((q) => (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 <= r * r);
  const coverage = target.filter((t) => near(t, mine, 18)).length / target.length;
  const precision = mine.filter((p) => near(p, target, 24)).length / mine.length;
  let s = coverage > 0.7 ? 3 : coverage > 0.4 ? 2 : 1;
  if (precision < 0.5 && s > 1) s--;
  return s;
}

// ---------- lesson ----------
screens.lesson = (id) => {
  const L = LESSONS.find((x) => x.id === id);
  const idx = LESSONS.indexOf(L);
  const { paper, help } = state.settings;
  const el = h(`
    <div class="screen lesson ${paper ? 'paper' : ''}">
      <div class="lesson-top">
        <button class="iconbtn" id="back" aria-label="Назад">⬅️</button>
        <div class="dots" id="dots"></div>
        <div class="ltitle">${L.emoji} ${L.title}</div>
      </div>
      <div class="lesson-main">
        <div class="stage" id="stage"></div>
        <aside class="side">
          <div class="coach">
            <div class="mascot-md" id="mascot">${mascot()}</div>
            <div class="bubble big" id="say"></div>
          </div>
          <div id="tools"></div>
          <div class="actions">
            <button class="iconbtn" id="replay" aria-label="Показать ещё раз">🔁</button>
            <button class="iconbtn" id="undo" aria-label="Отменить">↩️</button>
            <button class="btn go" id="next">Готово ✓</button>
          </div>
        </aside>
      </div>
    </div>`);
  app.append(el);

  const stage = $('#stage', el);
  const board = new Board(stage);
  const guide = new Guide(stage);
  const sayEl = $('#say', el);
  const nextBtn = $('#next', el);
  const tools = $('#tools', el);
  board.enabled = false;

  let phase = 'outline';
  let step = 0;
  let stepStart = 0;
  let colorStart = 0;
  const results = [];
  let current = []; // path elements of the current step (after its animation)

  const say = (text, queue = false) => { sayEl.textContent = text; speak(text, { queue }); };

  const renderDots = () => {
    $('#dots', el).innerHTML = L.steps.map((_, i) =>
      `<i class="${i < step || phase !== 'outline' ? 'done' : i === step ? 'now' : ''}"></i>`).join('')
      + `<i class="paint ${phase === 'color' ? 'now' : ''}">🎨</i>`;
  };

  if (!paper) {
    tools.append(toolbox(board, ['pencil', 'eraser']));
    board.size = 1;
  } else {
    tools.append(h(`<div class="paper-card"><div class="big">📄✏️</div><div>Рисуй на листочке</div><div class="count" id="count"></div></div>`));
    $('#undo', el).hidden = true;
  }

  // Construction-line steps switch the pencil to thin light grey, like drawing "lightly".
  let normalPencil = null;
  function lightPencil(on) {
    if (on && !normalPencil) {
      normalPencil = { color: board.color, size: board.size };
      board.color = '#B8BDC7';
      board.size = 0;
    } else if (!on && normalPencil) {
      Object.assign(board, normalPencil);
      normalPencil = null;
    }
    $('.toolbox', el)?.sync();
  }

  async function showStep(queue = false) {
    renderDots();
    const s = L.steps[step];
    if (paper) $('#count', el).textContent = `Шаг ${step + 1} из ${L.steps.length}`;
    guide.clear();
    L.steps.slice(0, step).forEach((p) => p.paths.forEach((d) =>
      guide.add(d, p.light ? 'g-light' : paper ? 'g-ref' : help === 'trace' ? 'g-prev' : 'g-none')));
    if (!paper) lightPencil(!!s.light);
    say(s.say, queue);
    board.enabled = false;
    nextBtn.disabled = true;
    const els = await guide.animate(s.paths, 'g-anim', paper ? 1.7 : 1);
    if (!els || phase !== 'outline' || L.steps[step] !== s) return;
    current = els;
    current.forEach((p) => p.setAttribute('class', paper ? 'g-anim' : help === 'trace' ? 'g-trace' : 'g-fade'));
    board.enabled = !paper;
    nextBtn.disabled = false;
  }

  function nextStep() {
    if (!paper) {
      const ops = board.ops.slice(stepStart);
      const s = scoreStep(guide, L.steps[step].paths, ops);
      if (!s) {
        sfx.nope();
        say(help === 'trace' ? P.traceHint : P.watchHint);
        jump($('#mascot', el));
        return;
      }
      results.push(s);
      floatStars(stage, s);
      [...Array(s)].forEach((_, i) => sfx.star(i));
      say(pick(P.praise[s]));
    } else {
      results.push(3);
      sfx.step();
      if (step < L.steps.length - 1) say(pick(P.paperPraise));
    }
    jump($('#mascot', el));
    step++;
    stepStart = board.ops.length;
    if (step < L.steps.length) showStep(true);
    else if (paper) finishPaper();
    else startColor();
  }

  function startColor() {
    phase = 'color';
    renderDots();
    guide.clear();
    board.borderPaths = allPaths(L);
    colorStart = board.ops.length;
    board.tool = 'fill';
    board.color = '#FFD93D';
    tools.replaceChildren(toolbox(board, ['fill', 'marker', 'rainbow', 'glitter', 'stamp', 'eraser']));
    $('#replay', el).hidden = true;
    nextBtn.textContent = 'Готово 🎉';
    sfx.step();
    say(P.colorTime, true);
    board.enabled = true;
    nextBtn.disabled = false;
  }

  async function finish() {
    board.enabled = false;
    const stars = Math.max(1, Math.round(results.reduce((a, b) => a + b, 0) / results.length));
    const isNew = !state.stars[L.id];
    state.stars[L.id] = Math.max(state.stars[L.id] || 0, stars);
    save();
    const blob = await board.toBlob();
    try { await store.addArt(blob, L.title); } catch { /* storage full or blocked */ }
    celebrate({ L, idx, stars, isNew, img: URL.createObjectURL(blob) });
  }

  function finishPaper() {
    phase = 'photo';
    renderDots();
    guide.clear();
    allPaths(L).forEach((d) => guide.add(d, 'g-ref'));
    say(P.paperColor, true);
    tools.replaceChildren(h(`
      <label class="btn photo">📷 Сфотографировать<input type="file" accept="image/*" capture="environment" hidden></label>`));
    $('input', tools).onchange = async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      try { await store.addArt(f, L.title); toast('Сохранено в галерею!'); } catch { toast('Не получилось сохранить'); }
    };
    $('#replay', el).hidden = true;
    $('#undo', el).hidden = true;
    nextBtn.textContent = 'Готово 🎉';
  }

  nextBtn.onclick = () => {
    sfx.tap();
    if (phase === 'outline') nextStep();
    else if (phase === 'color') finish();
    else if (phase === 'photo') {
      const isNew = !state.stars[L.id];
      state.stars[L.id] = 3;
      save();
      celebrate({ L, idx, stars: 3, isNew, img: null });
    }
  };
  $('#undo', el).onclick = () => {
    const ok = board.undo(phase === 'color' ? colorStart : stepStart);
    ok ? sfx.tap() : sfx.nope();
  };
  $('#replay', el).onclick = () => {
    if (phase !== 'outline') return;
    sfx.tap();
    showStep();
  };
  $('#back', el).onclick = () => { sfx.tap(); go('home'); };
  $('#mascot', el).onclick = () => { jump($('#mascot', el)); speak(sayEl.textContent); };

  preload([...L.steps.map((s) => s.say), ...Object.values(P.praise).flat(), ...P.paperPraise, P.colorTime, P.paperStart, P.paperColor]);
  if (paper) { say(P.paperStart); showStep(true); } else showStep();
  return () => guide.clear();
};

function celebrate({ L, idx, stars, isNew, img }) {
  const next = LESSONS[idx + 1];
  const o = overlay(`
    <div class="card celebrate">
      <div class="bigstars">${[0, 1, 2].map((i) => `<span class="${i < stars ? 'on' : ''}" style="animation-delay:${0.3 + i * 0.25}s">★</span>`).join('')}</div>
      ${img ? `<img class="art" src="${img}" alt="">` : ''}
      ${isNew ? `<div class="newsticker">Новая наклейка! <span class="stk">${L.emoji}</span></div>` : ''}
      <div class="row">
        <button class="btn soft" data-a="again">🔁 Ещё раз</button>
        <button class="btn soft" data-a="home">🗺️ Карта</button>
        ${next ? `<button class="btn go" data-a="next">Дальше ${next.emoji}</button>` : ''}
      </div>
    </div>`);
  confetti();
  sfx.win();
  [...Array(stars)].forEach((_, i) => setTimeout(() => sfx.star(i), 600 + i * 250));
  speak(pick(P.cheer));
  speak(pick(P.cheer2), { queue: true });
  if (isNew) speak(P.newSticker, { queue: true });
  o.onclick = (e) => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (!a) return;
    sfx.tap();
    if (img) URL.revokeObjectURL(img);
    if (a === 'again') go('lesson', L.id);
    if (a === 'home') go('home');
    if (a === 'next') go('lesson', next.id);
  };
}

// ---------- free drawing studio ----------
screens.studio = () => {
  const el = h(`
    <div class="screen lesson studio">
      <div class="lesson-top">
        <button class="iconbtn" id="back" aria-label="Назад">⬅️</button>
        <div class="ltitle">🎨 Мастерская</div>
        <div class="spacer"></div>
        <button class="iconbtn" id="pages" aria-label="Раскраски">📄</button>
        <button class="iconbtn" id="clear" aria-label="Новый лист">🗑️</button>
      </div>
      <div class="lesson-main">
        <div class="stage" id="stage"></div>
        <aside class="side">
          <div id="tools"></div>
          <div class="actions">
            <button class="iconbtn" id="undo" aria-label="Отменить">↩️</button>
            <button class="btn go" id="save">Сохранить 💾</button>
          </div>
        </aside>
      </div>
    </div>`);
  app.append(el);
  const board = new Board($('#stage', el));
  board.color = '#FF4D4D';
  board.tool = 'marker';
  $('#tools', el).append(toolbox(board, ['pencil', 'marker', 'rainbow', 'glitter', 'fill', 'stamp', 'eraser']));
  speak(P.studio);

  let armed = false;
  $('#clear', el).onclick = (e) => {
    if (board.isEmpty()) return;
    if (!armed) {
      armed = true;
      sfx.tap();
      jump(e.currentTarget);
      toast('Нажми ещё раз, чтобы взять новый лист');
      setTimeout(() => { armed = false; }, 2500);
      return;
    }
    armed = false;
    board.clear();
    sfx.pop();
  };
  $('#undo', el).onclick = () => (board.undo() ? sfx.tap() : sfx.nope());
  $('#back', el).onclick = () => { sfx.tap(); go('home'); };
  $('#save', el).onclick = async () => {
    if (board.isEmpty()) { sfx.nope(); speak(P.drawFirst); return; }
    const blob = await board.toBlob();
    try {
      await store.addArt(blob, 'Мой рисунок');
      confetti(80);
      sfx.win();
      toast('Сохранено в галерею!');
      speak(P.saved);
    } catch { toast('Не получилось сохранить'); }
  };
  $('#pages', el).onclick = () => {
    sfx.tap();
    speak(P.pickPage);
    const o = overlay(`
      <div class="card pages">
        <h2>Раскраски</h2>
        <div class="pagegrid">${LESSONS.map((l) => `
          <button class="pagebtn" data-id="${l.id}" style="--c:${l.color}">
            <svg viewBox="0 0 400 400">${allPaths(l).map((d) => `<path d="${d}"/>`).join('')}</svg>
            <span>${l.title}</span>
          </button>`).join('')}</div>
        <button class="btn soft" data-close>✕ Закрыть</button>
      </div>`);
    o.onclick = (e) => {
      const b = e.target.closest('.pagebtn');
      if (b) {
        const l = LESSONS.find((x) => x.id === b.dataset.id);
        board.clear();
        board.commit({ type: 'outline', paths: allPaths(l) });
        board.tool = 'fill';
        $('.toolbox', el).sync();
        sfx.pop();
        speak(l.title);
        speak(P.pageColor, { queue: true });
        o.remove();
      } else if (e.target.closest('[data-close]') || e.target === o) o.remove();
    };
  };
};

// ---------- gallery ----------
screens.gallery = () => {
  const el = h(`
    <div class="screen gallery">
      <div class="lesson-top">
        <button class="iconbtn" id="back" aria-label="Назад">⬅️</button>
        <div class="ltitle">🖼️ Мои рисунки</div>
      </div>
      <div class="grid" id="grid"></div>
    </div>`);
  app.append(el);
  $('#back', el).onclick = () => { sfx.tap(); go('home'); };
  const urls = [];
  const render = async () => {
    const grid = $('#grid', el);
    grid.replaceChildren();
    let items = [];
    try { items = await store.listArt(); } catch { /* ignore */ }
    if (!items.length) {
      grid.append(h(`<div class="empty"><div class="mascot-md">${mascot()}</div><p>Здесь будут твои рисунки!</p></div>`));
      speak(P.galleryEmpty);
      return;
    }
    speak(P.gallery);
    for (const it of items) {
      const u = URL.createObjectURL(it.blob);
      urls.push(u);
      const b = h(`<button class="thumb"><img src="${u}" alt=""><span>${esc(it.title)}</span></button>`);
      b.onclick = () => view(it, u);
      grid.append(b);
    }
  };
  const view = (it, u) => {
    sfx.pop();
    const o = overlay(`
      <div class="card viewer">
        <img src="${u}" alt="">
        <div class="row">
          <a class="btn soft" href="${u}" download="${esc(it.title)}.png">⬇️ Скачать</a>
          <button class="btn soft" data-del>🗑️ Удалить</button>
          <button class="btn go" data-close>✕</button>
        </div>
      </div>`);
    o.onclick = async (e) => {
      if (e.target.closest('[data-del]')) {
        if (!confirm('Удалить этот рисунок?')) return;
        await store.deleteArt(it.id);
        o.remove();
        render();
      } else if (e.target.closest('[data-close]') || e.target === o) o.remove();
    };
  };
  render();
  return () => urls.forEach((u) => URL.revokeObjectURL(u));
};

// ---------- sticker book ----------
screens.stickers = () => {
  const got = LESSONS.filter((l) => state.stars[l.id]).length;
  const el = h(`
    <div class="screen stickers">
      <div class="lesson-top">
        <button class="iconbtn" id="back" aria-label="Назад">⬅️</button>
        <div class="ltitle">🏅 Мои наклейки: ${got} из ${LESSONS.length}</div>
      </div>
      <div class="book">${LESSONS.map((l) => {
        const s = state.stars[l.id] || 0;
        return `<button class="sticker ${s ? 'got' : ''} ${s === 3 ? 'gold' : ''}" data-id="${l.id}">
          <span class="em">${s ? l.emoji : '❔'}</span>
          <span class="nm">${s ? l.title : '???'}</span>
          ${s ? `<span class="stars">${starRow(s)}</span>` : ''}
        </button>`;
      }).join('')}</div>
      <p class="hint">Три звезды — и наклейка становится золотой ✨</p>
    </div>`);
  app.append(el);
  $('#back', el).onclick = () => { sfx.tap(); go('home'); };
  el.querySelectorAll('.sticker').forEach((b) => {
    b.onclick = () => {
      const l = LESSONS.find((x) => x.id === b.dataset.id);
      jump(b);
      if (state.stars[l.id]) { sfx.pop(); speak(l.title); } else { sfx.nope(); speak(P.stickerLocked); }
    };
  });
  speak(got ? P.stickers : P.stickersNone);
};

// ---------- parents ----------
screens.parents = () => {
  const a = 4 + ((Math.random() * 6) | 0);
  const b = 5 + ((Math.random() * 5) | 0);
  const el = h(`
    <div class="screen parents">
      <div class="lesson-top">
        <button class="iconbtn" id="back" aria-label="Назад">⬅️</button>
        <div class="ltitle">⚙️ Для родителей</div>
      </div>
      <form class="card gate" id="gate">
        <p>Чтобы открыть настройки, решите пример:</p>
        <p class="sum">${a} × ${b} = ?</p>
        <input id="ans" inputmode="numeric" autocomplete="off" aria-label="Ответ">
        <button class="btn go">Открыть</button>
      </form>
    </div>`);
  app.append(el);
  $('#back', el).onclick = () => { sfx.tap(); go('home'); };
  $('#gate', el).onsubmit = (e) => {
    e.preventDefault();
    if (+$('#ans', el).value === a * b) { $('#gate', el).replaceWith(settingsForm()); } else { sfx.nope(); $('#ans', el).value = ''; }
  };
};

function settingsForm() {
  const s = state.settings;
  const f = h(`
    <form class="card settings">
      <label class="field">Имя ребёнка (Карандашик будет здороваться)
        <input name="name" maxlength="20" value="${esc(state.name)}" placeholder="Например, Аня">
        <small>Хранится только на этом устройстве.</small>
      </label>
      <label class="check"><input type="checkbox" name="voice" ${s.voice ? 'checked' : ''}> Голосовые подсказки</label>
      <label class="check"><input type="checkbox" name="sound" ${s.sound ? 'checked' : ''}> Звуки</label>
      <fieldset>
        <legend>Как помогать на уроке</legend>
        <label class="check"><input type="radio" name="help" value="trace" ${s.help === 'trace' ? 'checked' : ''}> Обводка по пунктиру (4–6 лет)</label>
        <label class="check"><input type="radio" name="help" value="watch" ${s.help === 'watch' ? 'checked' : ''}> Смотри и повтори без пунктира (6+ лет)</label>
      </fieldset>
      <label class="check"><input type="checkbox" name="paper" ${s.paper ? 'checked' : ''}> Рисую на бумаге (приложение только показывает шаги)</label>
      <div class="row">
        <button type="button" class="btn soft" id="test">🔊 Проверить голос</button>
        <button type="button" class="btn soft danger" id="reset">Сбросить прогресс</button>
      </div>
      <p class="note">Без рекламы, без подписки, без интернета. Рисунки и прогресс хранятся только в этом браузере.</p>
    </form>`);
  const sync = () => {
    const d = new FormData(f);
    state.name = (d.get('name') || '').toString().trim();
    Object.assign(state.settings, {
      voice: d.has('voice'), sound: d.has('sound'), help: d.get('help'),
      paper: d.has('paper'),
    });
    applySettings();
    save();
  };
  f.oninput = f.onchange = sync;
  f.onsubmit = (e) => e.preventDefault();
  $('#test', f).onclick = () => { sync(); greet(state.name); };
  $('#reset', f).onclick = () => {
    if (!confirm('Сбросить звёзды, наклейки и настройки? Рисунки в галерее останутся.')) return;
    state = store.reset();
    applySettings();
    go('home');
  };
  return f;
}

// ---------- start ----------
go('splash');
if ('serviceWorker' in navigator && window.isSecureContext) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
