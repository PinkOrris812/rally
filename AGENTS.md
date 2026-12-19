# Working on Rally

Read [PRD.md](PRD.md), [GAME_RULES.md](GAME_RULES.md) and [DESIGN.md](DESIGN.md) for the product decisions. [README.md](README.md) describes the playable prototype. Keep confirmed rules distinct from sample values, implementation suggestions and unresolved choices.

## Local workflow

Use Node.js 24 and npm. Run `npm ci` from the repository root, then `npm run dev`. Run `npm run check` before handoff. This runs Node tests and the Vite production build. Preview the build with `npm run preview`. GitHub Actions runs checks on pushes and pull requests. There is no automatic deployment. The earlier private design preview is a separate project.

## Code map and conventions

- The app uses Vite, JavaScript modules and CSS. Follow existing formatting. Keep npm's lockfile current when changing dependencies. Do not commit dist, node_modules, credentials or local environment files.
- [src/main.js](src/main.js) currently owns rendering, delegated actions and clock transitions. Check the current state before processing input. Account for elapsed monotonic time before judging a turn and clear delayed callbacks on reset.
- [src/packs.js](src/packs.js) holds trusted sample arrays. The first two entries are bilingual topic and prompt labels. The remaining rows contain a clue and answers. Never interpolate untrusted player names or uploaded content into innerHTML. Use textContent and validated asset references.
- [src/style.css](src/style.css) defines the stage and responsive rules. Keep both locales usable. Preserve the third-party notices in public.
- [tests/duel.test.js](tests/duel.test.js) uses jsdom and controlled time. Add deterministic regression cases for changed rules. For visual changes, exercise the affected flow on phone and desktop and report any checks that could not run.

## Suggested first implementation

Extract a small duel state module with explicit inputs for the clock, selected pack and two sides. Keep DOM rendering separate. Replace hard-coded dependencies together, including timer resets, progress-ring scaling, results, veto arithmetic and question counts. Keep the existing quick start working. Add tests for non-default durations, custom names, changed pack lengths and a reset during reveal.

Treat this as a suggested starting point. Follow the user's current task. Document any new gameplay default and update the applicable handoff document when a decision changes.
