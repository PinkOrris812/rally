# Rally

An in-person trivia duel for one shared screen. Showtime is the selected visual direction.

## Local development

Use Node.js 24 and npm. From the directory containing package.json run

    npm ci
    npm run dev

Open the local URL printed by Vite. Run `npm run check` to test and build, then `npm run preview` to serve dist locally. No secrets or API keys required.

## Play

Select EN or 繁中. Select Quick duel for flags, Try three questions to practise, or Create a game to configure play. Quick flags in Setup restores the prototype defaults. Switching language keeps the current settings and game.

1. Enter two non-blank names (up to 32 characters) and a shared starting time (1–999 whole seconds per side). The defaults are ATLAS, NOVA and 45 seconds.
2. Select at least three eligible topics. Select built-ins or search Question library for eight additional bilingual packs. The library previews include answers, so browse before handing over the screen. Draw three topics randomises their order without duplicates.
3. Side 1 removes a topic, then side 2 removes another. Check the surviving topic and press Start duel. Side 1 answers first. Reset during selection restores the same draw. During play it restarts the selected pack with the configured clocks.

Enable **Opponent judges** in Setup for untimed answer checking. Say the answer aloud, tap Reveal and let the other team choose Correct or Incorrect. Incorrect costs three seconds and keeps the same side. During a dispute, leave the answer visible until both sides agree.

In default referee mode, players answer aloud. One operator clicks Correct or Pass. Only the active clock runs. Correct reveals the answer for 500 ms before switching sides. Pass costs 3 seconds and keeps the same side. The higher remaining time wins when questions run out. Ties display as draws.

## Three-team event

Choose **Setup → Three-team event**. Enter distinct team names and optionally list each team's players in the adjacent field. Choose **View fixtures** to see the schedule and the idle team assigned to referee each match.

Draw and veto topics before each duel. At the result, **Reset** replays the unrecorded match. **Record result** saves it to the standings and moves to the next fixture. After three matches the board shows all scores. Leaving through Setup asks before clearing results.

## Play with friends

1. Open **Setup → Player lobby & topics**. Use Single duel for four people or Three-team event for six. Leave the lobby empty for a game with team names only.
2. Add a name per player. The number beside each name distinguishes players who share a name. Each player can open **Add topic**, enter a title and type one clue and answer per line. Use one vertical bar per line, for example `7 × 8 | 56`. Each field allows 80 characters. Save the topic before passing the screen along. Other players should look away while answers are entered.
3. Pick a slot to swap players, or shuffle once the lobby is full. The submission moves with the player. Roster notes only apply to games without a lobby.
4. Choose built-ins and optionally restrict submissions to the playing teams. Check **Topics per match** before proceeding. Every fixture needs three eligible packs.
5. For a quick rehearsal, use a three-second clock and Pass once per match. To try opponent judging, use a longer clock and select Reveal after answering. For the default referee flow, someone on the idle team operates the buttons.

## Extra controls

- Open Match options to enable sound, a three-second countdown, lifelines or a second leg. Pause after a wrong judgement and choose Undo decision. Results can also be corrected before recording. The undo history lasts for one action in the open tab.
- Import a two-column CSV with one clue and answer per line. The optional first row is `Clue,Answer`. A JPEG, PNG or WebP of up to 3 MB can replace the first clue with a picture. Keep a text clue in that row. Images are resized locally.
- Enable Shuffle questions for a new permutation per duel. Restrict player contributions to playing teams or the resting pair. Built-in selections are separate.
- After the last fixture, share the text summary, replay the schedule, edit teams or choose Finish to clear local progress.

## Optional phone rooms

See [Supabase setup](supabase/README.md). This mode requires an authenticated backend. Without its public project settings the site runs the complete shared-device journey. Never add private credentials to the repository.

## Saving and privacy

One game is saved locally per browser origin, including names, draft answers and scores. Keep a single tab open. Refresh and choose **Resume** or **Discard**. A running game returns paused. A pending opponent decision waits for a verdict. A confirmed timed reveal advances once. Abrupt closure may lose the last second of play. If storage is unavailable, the game continues in memory with a warning. Local file storage varies by browser. This is a shared-device game with no private answer screen or cloud sync.

## Development

- src/main.js handles the screen, controls and browser scheduling.
- src/event.js schedules the three fixtures and tracks results.
- src/duel.js handles draws, vetoes and clock transitions using monotonic milliseconds. tests/state.test.js exercises the rules directly.
- src/packs.js contains three sample packs. src/catalogue.js adds eight bilingual packs. Local player packs can include a picture on the first clue.
- src/lobby.js and src/topics.js manage pairs and text submissions. src/save.js serialises game state and restores pack references.
- src/style.css contains the Showtime theme.
- tests/duel.test.js uses jsdom and a controlled clock.
- public includes flag-icons and Barlow Condensed with license files.
- GitHub Actions checks pushes and pull requests. Publish Rally tests main and deploys dist with the /rally/ base path using GitHub Pages. The gh-pages branch holds the older static snapshot.

## Product scope

The demo supports single duels and three-team events. The 45-second starting clock and 3-second penalty are prototype defaults. Match options include a countdown, sound, lifelines and return legs. Permanent accounts and billing are outside this version.
