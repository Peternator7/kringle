import { MIN_LENGTH, NEIGHBORS, SIZE, STARTS, UNLOCK_PERCENT, scoreWord, wordFor } from './tree.js';
import { PUZZLES } from './puzzles.js';
import { drawTree, lightAt, pathLine, startSnow } from './scene.js';

const RANKS = [
  [0, 'Bare Twig'], [10, 'Snow Angel'], [25, 'Caroler'], [UNLOCK_PERCENT, 'Merry Elf'],
  [55, 'Reindeer'], [75, 'Santa’s Helper'], [100, 'Kris Kringle'],
];
const DECOR_AT = { garland: 25, ornaments: 55, presents: 75 };
const STORE = 'kringle:v1';

const $ = (id) => document.getElementById(id);
const tree = $('tree');
const calm = matchMedia('(prefers-reduced-motion: reduce)');

// ---- Saved progress ----
function load() {
  let raw = {};
  try { raw = JSON.parse(localStorage.getItem(STORE)) || {}; } catch { /* unavailable or damaged: start fresh */ }
  const found = {};
  for (const p of PUZZLES) {
    const saved = Array.isArray(raw.found?.[p.id]) ? raw.found[p.id] : [];
    found[p.id] = [...new Set(saved)].filter((w) => p.common.includes(w) || p.bonus.includes(w));
  }
  return { seen: !!raw.seen, current: Number.isInteger(raw.current) ? raw.current : 0, found };
}
function save() {
  try { localStorage.setItem(STORE, JSON.stringify(state)); } catch { /* private mode: play on without saving */ }
}
const state = load();

const sum = (words) => words.reduce((n, w) => n + scoreWord(w), 0);
const percentOf = (p) => Math.floor((sum(state.found[p.id]) / sum(p.common)) * 100);
const rankOf = (percent) => RANKS.findLast(([at]) => percent >= at)[1];
const isUnlocked = (n) => n === 0 || (n < PUZZLES.length && isUnlocked(n - 1) && percentOf(PUZZLES[n - 1]) >= UNLOCK_PERCENT);
if (!isUnlocked(state.current)) state.current = 0;

let puzzle = PUZZLES[state.current];
let path = [];
let busy = false; // true while the full-tree animation runs
let timer = 0;

// ---- Drawing ----
function showLit(lit) {
  for (const el of tree.querySelectorAll('[data-i]')) el.classList.toggle('on', lit.includes(Number(el.dataset.i)));
  const wire = pathLine(lit);
  if (wire) $('wire').setAttribute('d', wire);
  $('wire').style.opacity = wire ? 1 : 0;
}
function say(text, kind = '') {
  $('readout').textContent = text;
  $('readout').className = kind;
}
function showPath() {
  clearTimeout(timer);
  tree.classList.remove('fail');
  showLit(path);
  say(path.length ? wordFor(puzzle.letters, path) : '', 'word');
  $('clear').disabled = !path.length;
  $('submit').disabled = path.length < MIN_LENGTH;
}
function fadeAfter(ms) {
  $('clear').disabled = $('submit').disabled = true;
  clearTimeout(timer);
  timer = setTimeout(() => { tree.classList.remove('fail'); showLit([]); }, ms);
}

function showProgress() {
  const found = state.found[puzzle.id];
  const percent = percentOf(puzzle);
  $('rank-name').textContent = rankOf(percent);
  $('score').textContent = `${sum(found)} pts`;
  $('bar-fill').style.width = `${Math.min(100, percent)}%`;
  $('bar-goal').style.left = `${UNLOCK_PERCENT}%`;
  $('bar-goal').hidden = state.current === PUZZLES.length - 1;
  $('next').hidden = !isUnlocked(state.current + 1);
  for (const el of tree.querySelectorAll('[data-decor]')) el.style.display = percent >= DECOR_AT[el.dataset.decor] ? '' : 'none';
  tree.classList.toggle('solved', found.includes(puzzle.fullTree));

  $('tabs').replaceChildren(...PUZZLES.map((_, n) => {
    const b = document.createElement('button');
    const open = isUnlocked(n);
    b.textContent = open ? n + 1 : '🔒';
    b.disabled = !open;
    b.setAttribute('aria-label', `Puzzle ${n + 1}${open ? '' : ', locked'}`);
    if (n === state.current) b.setAttribute('aria-current', 'true');
    b.onclick = () => openPuzzle(n);
    return b;
  }));

  const common = found.filter((w) => puzzle.common.includes(w));
  $('found-title').textContent = `${common.length} of ${puzzle.common.length} words`;
  const lengths = [...new Set(puzzle.common.map((w) => w.length))].sort((a, b) => a - b);
  const groups = lengths.map((n) => {
    const got = common.filter((w) => w.length === n).sort();
    const left = puzzle.common.filter((w) => w.length === n).length - got.length;
    return [n === SIZE ? 'Lights the whole tree' : `${n} letters`, left ? `${left} to find` : 'all found', got];
  });
  const bonus = found.filter((w) => puzzle.bonus.includes(w)).sort();
  if (bonus.length) groups.push(['Bonus words', String(bonus.length), bonus]);
  $('found-list').replaceChildren(...groups.map(([title, note, words]) => {
    const div = document.createElement('div');
    div.className = 'group';
    const h = document.createElement('h3');
    h.textContent = `${title} · ${note}`;
    const p = document.createElement('p');
    p.textContent = words.join(', ');
    p.classList.toggle('full', words.includes(puzzle.fullTree));
    div.append(h, p);
    return div;
  }));
}

function openPuzzle(n) {
  if (busy) return;
  state.current = n;
  puzzle = PUZZLES[n];
  path = [];
  save();
  tree.querySelectorAll('.light').forEach((el, i) => {
    const letter = puzzle.letters[i].toUpperCase();
    el.querySelector('text').textContent = letter;
    el.setAttribute('aria-label', `${letter}${STARTS.includes(i) ? ', starting light' : ''}`);
  });
  showProgress();
  showPath();
  say('Start with a light in the bottom row');
}

// ---- Playing a word ----
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

async function celebrate(lit) {
  busy = true;
  showLit([]);
  await wait(450);
  for (let i = 1; i <= lit.length; i++) {
    showLit(lit.slice(0, i));
    await wait(calm.matches ? 60 : 190);
  }
  tree.classList.add('flare');
  await wait(1500);
  tree.classList.remove('flare');
  busy = false;
}

async function submit() {
  if (busy || !path.length) return;
  const lit = path;
  const word = wordFor(puzzle.letters, lit);
  path = [];
  const fail = (text) => { tree.classList.add('fail'); say(text); fadeAfter(450); };
  if (word.length < MIN_LENGTH) return fail(`Words need at least ${MIN_LENGTH} letters`);
  const found = state.found[puzzle.id];
  if (found.includes(word)) { say(`Already found ${word.toUpperCase()}`); return fadeAfter(700); }
  const isBonus = puzzle.bonus.includes(word);
  if (!isBonus && !puzzle.common.includes(word)) return fail(`${word.toUpperCase()} isn’t in the word list`);

  const before = rankOf(percentOf(puzzle));
  const nextWasOpen = isUnlocked(state.current + 1);
  found.push(word);
  save();
  const after = rankOf(percentOf(puzzle));

  const notes = [`${word.toUpperCase()} +${scoreWord(word)}`];
  if (word === puzzle.fullTree) notes[0] = `The whole tree is lit! +${scoreWord(word)}`;
  else if (isBonus) notes.push('bonus word');
  if (puzzle.common.every((w) => found.includes(w))) notes.push('every word found!');
  else if (!nextWasOpen && isUnlocked(state.current + 1)) notes.push('next puzzle unlocked!');
  else if (after !== before && word !== puzzle.fullTree) notes.push(`you’re a ${after}!`);
  say(notes.join(' · '), 'good');

  if (word === puzzle.fullTree) {
    $('clear').disabled = $('submit').disabled = true;
    await celebrate(lit);
  }
  showProgress();
  fadeAfter(1100);
}

// Adds a light to the path, or steps back if it is the previous one.
function visit(light) {
  if (!path.length) {
    if (!STARTS.includes(light)) return false;
    path = [light];
  } else if (light === path.at(-2)) path = path.slice(0, -1);
  else if (!path.includes(light) && NEIGHBORS[path.at(-1)].includes(light)) path = [...path, light];
  else return false;
  showPath();
  return true;
}

// A tap: extend, step back, submit by tapping the last light again, or start over.
function press(light) {
  if (light === path.at(-1)) return 'last';
  if (visit(light)) return 'moved';
  if (!path.length) say('Start with a light in the bottom row');
  else if (path.includes(light)) say('Each light works once per word');
  else if (STARTS.includes(light)) { path = [light]; showPath(); return 'moved'; }
  else say('Pick a light that touches the last one');
  return 'none';
}
function pressLast() {
  if (path.length === 1) { path = []; showPath(); } else submit();
}

// ---- Input ----
let drag = null;
function toTree(e) {
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(tree.getScreenCTM().inverse());
  return [p.x, p.y];
}
tree.addEventListener('pointerdown', (e) => {
  if (busy || drag || e.button) return;
  const at = toTree(e);
  const light = lightAt(...at, 44);
  if (light < 0) return;
  drag = { id: e.pointerId, at, moved: false, result: press(light) };
  tree.setPointerCapture(e.pointerId);
});
tree.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id || drag.result === 'none') return;
  const to = toTree(e);
  // Walk the segment in small steps so a quick swipe doesn't skip lights.
  const [x, y] = drag.at;
  const steps = Math.max(1, Math.ceil(Math.hypot(to[0] - x, to[1] - y) / 8));
  for (let i = 1; i <= steps; i++) {
    const light = lightAt(x + ((to[0] - x) * i) / steps, y + ((to[1] - y) * i) / steps, 32);
    if (light >= 0 && light !== path.at(-1) && visit(light)) drag.moved = true;
  }
  drag.at = to;
});
tree.addEventListener('pointerup', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const { moved, result } = drag;
  drag = null;
  if (moved || result === 'last') pressLast();
});
tree.addEventListener('pointercancel', () => { drag = null; });
// Keep the page still while tracing, but let it scroll from anywhere else on the tree.
tree.addEventListener('touchstart', (e) => {
  if (lightAt(...toTree(e.touches[0]), 44) >= 0) e.preventDefault();
}, { passive: false });
tree.addEventListener('keydown', (e) => {
  const el = e.target.closest?.('.light');
  if (!el || busy || (e.key !== 'Enter' && e.key !== ' ')) return;
  e.preventDefault();
  if (press(Number(el.dataset.i)) === 'last') pressLast();
});

$('clear').onclick = () => { if (!busy) { path = []; showPath(); } };
$('submit').onclick = submit;
$('next').onclick = () => { openPuzzle(state.current + 1); scrollTo({ top: 0 }); };
$('help').onclick = () => $('how').showModal();
$('how').addEventListener('close', () => { state.seen = true; save(); });

$('share').onclick = async () => {
  const found = state.found[puzzle.id];
  const lines = [
    `Kringle 🎄 Puzzle ${state.current + 1}`,
    `${rankOf(percentOf(puzzle))} · ${sum(found)} points`,
    `${found.filter((w) => puzzle.common.includes(w)).length} of ${puzzle.common.length} words`,
  ];
  if (found.includes(puzzle.fullTree)) lines.push('⭐ Lit the whole tree!');
  if (!/^(localhost|127\.|\[::1)/.test(location.hostname)) lines.push(location.origin + location.pathname);
  const text = lines.join('\n');
  let ok = true;
  try { await navigator.clipboard.writeText(text); } catch {
    // Clipboard access needs https, so fall back when testing over a local network.
    const box = Object.assign(document.createElement('textarea'), { value: text });
    document.body.append(box);
    box.select();
    ok = document.execCommand('copy');
    box.remove();
  }
  $('share').textContent = ok ? 'Copied!' : 'Couldn’t copy';
  setTimeout(() => { $('share').textContent = 'Copy result'; }, 1600);
};

drawTree(tree);
startSnow($('snow'));
openPuzzle(state.current);
if (!state.seen) $('how').showModal();
