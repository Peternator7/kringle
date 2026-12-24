import test from 'node:test';
import assert from 'node:assert/strict';
import {
  NEIGHBORS, SIZE, STARTS, UNLOCK_PERCENT, buildTrie, findWords, fullTreePaths, isValidPath, scoreWord,
} from '../public/tree.js';
import { PUZZLES } from '../public/puzzles.js';

//      0
//     1 2
//    3 4 5
//   6 7 8 9
test('words start in the bottom row only', () => {
  assert.deepEqual(STARTS, [6, 7, 8, 9]);
  for (let i = 0; i < SIZE; i++) assert.equal(isValidPath([i]), STARTS.includes(i));
});

test('steps can go down, sideways and up', () => {
  assert.ok(isValidPath([6, 7, 3, 1, 0, 2]));
  assert.ok(isValidPath([6, 3, 1, 2, 5]));
  assert.ok(isValidPath([6, 3, 1, 0]));
  assert.ok(isValidPath([7, 4, 2, 5, 9]));
});

test('skipped, repeated and empty paths fail', () => {
  assert.ok(!isValidPath([]));
  assert.ok(!isValidPath([6, 1]));
  assert.ok(!isValidPath([0, 1, 3, 6]));
  assert.ok(!isValidPath([6, 8]));
  assert.ok(!isValidPath([6, 3, 5]));
  assert.ok(!isValidPath([6, 3, 6]));
  assert.ok(!isValidPath([6, 3, 4, 7, 6]));
});

test('touching is mutual', () => {
  NEIGHBORS.forEach((list, i) => list.forEach((j) => assert.ok(NEIGHBORS[j].includes(i))));
  assert.deepEqual([...NEIGHBORS[4]].sort(), [1, 2, 3, 5, 7, 8]);
});

test('scoring', () => {
  assert.equal(scoreWord('ab'), 0);
  assert.equal(scoreWord('owl'), 1);
  assert.equal(scoreWord('snow'), 2);
  assert.equal(scoreWord('flake'), 5);
  assert.equal(scoreWord('snowflake'), 9);
  assert.equal(scoreWord('snowflakes'), 20);
});

test('every full-tree path is valid and covers all lights', () => {
  for (const p of fullTreePaths()) assert.ok(isValidPath(p) && p.length === SIZE);
});

test('there are three different puzzles', () => {
  assert.equal(PUZZLES.length, 3);
  assert.equal(new Set(PUZZLES.map((p) => p.id)).size, 3);
});

for (const p of PUZZLES) {
  test(`puzzle ${p.fullTree}`, () => {
    const all = [...p.common, ...p.bonus];
    assert.equal(p.letters.length, SIZE);
    assert.equal(new Set(all).size, all.length, 'no duplicates');
    const traced = findWords(p.letters, buildTrie(all));
    for (const w of all) assert.ok(traced.has(w) && isValidPath(traced.get(w)), `${w} is traceable`);
    assert.ok(p.common.includes(p.fullTree));
    assert.equal(new Set(traced.get(p.fullTree)).size, SIZE);
    assert.deepEqual(p.common.filter((w) => w.length === SIZE), [p.fullTree]);
    const total = p.common.reduce((n, w) => n + scoreWord(w), 0);
    assert.ok(total - scoreWord(p.fullTree) >= total * UNLOCK_PERCENT / 100, 'unlock never needs the full-tree word');
  });
}
