// Pure rules for Kringle, shared by the game, the generator and the tests.
// Lights are numbered 0-9 from the star down, left to right: rows of 1, 2, 3, 4.

export const ROWS = 4;
export const POSITIONS = [];
for (let row = 0; row < ROWS; row++) {
  for (let col = 0; col <= row; col++) POSITIONS.push({ row, col });
}
export const SIZE = POSITIONS.length;
export const STAR = 0;
export const STARTS = POSITIONS.flatMap((p, i) => (p.row === ROWS - 1 ? [i] : []));
export const MIN_LENGTH = 3;
export const FULL_TREE_BONUS = 10;
export const UNLOCK_PERCENT = 40;

const indexOf = (row, col) => POSITIONS.findIndex((p) => p.row === row && p.col === col);

export const NEIGHBORS = POSITIONS.map(({ row, col }) =>
  [[row, col - 1], [row, col + 1], [row + 1, col], [row + 1, col + 1], [row - 1, col - 1], [row - 1, col]]
    .map(([r, c]) => indexOf(r, c))
    .filter((i) => i >= 0));

export function isValidPath(path) {
  return path.length > 0
    && STARTS.includes(path[0])
    && new Set(path).size === path.length
    && path.every((light, i) => i === 0 || NEIGHBORS[path[i - 1]].includes(light));
}

export const wordFor = (letters, path) => path.map((i) => letters[i]).join('');

export function scoreWord(word) {
  if (word.length < MIN_LENGTH) return 0;
  if (word.length < 5) return word.length - 2;
  return word.length + (word.length === SIZE ? FULL_TREE_BONUS : 0);
}

export function buildTrie(words) {
  const root = {};
  for (const word of words) {
    let node = root;
    for (const ch of word) node = node[ch] ??= {};
    node.end = true;
  }
  return root;
}

// Every word in the trie that can be traced, mapped to one path that spells it.
export function findWords(letters, trie) {
  const found = new Map();
  const walk = (light, parent, path) => {
    const node = parent[letters[light]];
    if (!node) return;
    const next = [...path, light];
    if (node.end) {
      const word = wordFor(letters, next);
      if (!found.has(word)) found.set(word, next);
    }
    for (const n of NEIGHBORS[light]) if (!next.includes(n)) walk(n, node, next);
  };
  for (const start of STARTS) walk(start, trie, []);
  return found;
}

export function fullTreePaths() {
  const paths = [];
  const walk = (path) => {
    if (path.length === SIZE) return void paths.push(path);
    for (const n of NEIGHBORS[path.at(-1)]) if (!path.includes(n)) walk([...path, n]);
  };
  for (const start of STARTS) walk([start]);
  return paths;
}
