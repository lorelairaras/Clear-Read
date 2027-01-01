# Contributing

1. Use Node 22 or newer.
2. `npm ci --ignore-scripts`
3. `npm run dev`
4. Before you send a change: `npm run check`, `npm run build`, `npm run e2e`.

## Rules that protect readers

- A wording rule must keep the meaning in **every** sentence where it can match. Add a test with a sentence that should change and one that should not.
- Never weaken a meaning check to make a test pass.
- Do not open or tune rules on `benchmark/heldout_v3.0.0.json`. Use the `benchmark/dev*.json` files. `heldout.json` (sentences) and `heldout-questions_v2.0.0.json` are older sets that now belong to development.
- Filipino wording needs review by someone who reads Filipino well.
- Use made-up documents only. Never add a real person's document.
- Keep interface text short and plain, in both languages.

Commits follow Conventional Commits, for example `fix: keep exceptions with their rule`.
