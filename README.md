# Kringle

A Christmas word game. Trace strands of lights up a scraggly little tree to spell words, and find the one word that lights the whole thing.

## Run it

```sh
npm start   # then open http://localhost:8080 (needs Python 3)
npm test
```

The game is plain HTML, CSS and JavaScript in `public/`, with no build step. Pushing to `main` runs the tests and deploys `public/` to GitHub Pages.

## Change the puzzles

Spoilers ahead: the answers live in `scripts/choices.js`.

```sh
npm install                          # word lists, only needed for generating
npm run generate -- <10-letter word>  # survey the best layouts for a word or phrase
npm run generate -- --write          # rebuild public/puzzles.js from choices.js
```

## Credits

Word lists are derived from SCOWL. See `public/CREDITS.txt`.

© 2026 Peter Glotfelty
