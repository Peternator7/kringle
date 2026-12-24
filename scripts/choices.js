// Hand-made decisions that shape the generated puzzles.

// The shipped puzzles, easiest first. Letters read from the star down, left to right.
export const CHOSEN = [
  { word: 'snowflakes', letters: 'seknalsowf' },
  { word: 'nutcracker', letters: 'kecrtanucr' },
  { word: 'gingersnap', letters: 'resngnigap' },
];
// Never accepted.
export const BLOCKED = new Set([]);
// Accepted, but only as bonus finds.
export const DEMOTED = new Set(['agings']);
// Counted as common even though the word list ranks them as obscure.
export const PROMOTED = ['sugarplums'];
