# Rally

An in-person trivia duel for one shared screen. Showtime is the selected visual direction.

## Local development

Use Node.js 24 and npm. From the directory containing package.json run

    npm ci
    npm run dev

Open the local URL printed by Vite. Run `npm run check` to test and build, then `npm run preview` to serve dist locally. No secrets or API keys required.

## Play

Select EN or 繁中. Start immediately with flags or open Setup to configure a duel. Quick flags in Setup restores the prototype defaults. Switching language keeps the current settings and game.

1. Enter two non-blank names (up to 32 characters) and a shared starting time (1–999 whole seconds per side). The defaults are ATLAS, NOVA and 45 seconds.
2. Select at least three eligible topics. With the three bundled packs, all must be selected. Draw three topics randomises their order without duplicates.
3. Side 1 removes a topic, then side 2 removes another. Check the surviving topic and press Start duel. Side 1 answers first. Reset during selection restores the same draw. During play it restarts the selected pack with the configured clocks.

Enable **Opponent judges** in Setup for untimed answer checking. Say the answer aloud, tap Reveal and let the other team choose Correct or Incorrect. Incorrect costs three seconds and keeps the same side. During a dispute, leave the answer visible until both sides agree.

In default referee mode, players answer aloud. One operator clicks Correct or Pass. Only the active clock runs. Correct reveals the answer for 500 ms before switching sides. Pass costs 3 seconds and keeps the same side. The higher remaining time wins when questions run out. Ties display as draws. Reloading resets the session.

## Three-team event

Choose **Setup → Three-team event**. Enter distinct team names and optionally list each team's players in the adjacent field. Choose **View fixtures** to see the schedule and the idle team assigned to referee each match.

Draw and veto topics before each duel. At the result, **Reset** replays the unrecorded match. **Record result** saves it to the in-memory standings and moves to the next fixture. After three matches the board shows all scores. Leaving through Setup asks before clearing results. Reloading clears the event.

## Development

- src/main.js handles the screen, controls and browser scheduling.
- src/event.js schedules the three fixtures and tracks results.
- src/duel.js handles draws, vetoes and clock transitions using monotonic milliseconds. tests/state.test.js exercises the rules directly.
- src/packs.js contains three sample packs. Keep entries trusted static content until user input is safely rendered.
- src/style.css contains the Showtime theme.
- tests/duel.test.js uses jsdom and a controlled clock.
- public includes flag-icons and Barlow Condensed with license files.
- GitHub Actions runs checks on pushes and pull requests. There is no deployment step.

## Product scope

The demo supports single duels and three-team events. The 45-second starting clock and 3-second penalty are prototype defaults. Planned work includes individual player assignment, topic ownership, user packs, custom schedules, redraw and player borrowing, dedicated hosts and self-adjudication. Accounts, billing and device sync are outside this initial scaffold.
