# Rally

An in-person trivia duel for one shared screen. Showtime is the selected visual direction.

## Local development

Use Node.js 24 and npm. From the directory containing package.json run

    npm ci
    npm run dev

Open the local URL printed by Vite. Run `npm run check` to test and build, then `npm run preview` to serve dist locally. No secrets or API keys required.

## Play

Select EN or 繁中. Open Topics for alternating vetoes or start with flags. Players answer aloud. One operator clicks Correct or Pass. Only the active clock runs. Correct reveals the answer for 500 ms before switching sides. Pass costs 3 seconds and keeps the same side. The higher remaining time wins when questions run out. Ties display as draws. Reloading resets the session.

## Development

- src/main.js handles the screen, controls and timer.
- src/packs.js contains three sample packs. Keep entries trusted static content until user input is safely rendered.
- src/style.css contains the Showtime theme.
- tests/duel.test.js uses jsdom and a controlled clock.
- public includes flag-icons and Barlow Condensed with license files.
- GitHub Actions runs checks on pushes and pull requests. There is no deployment step.

## Product scope

The current demo uses two fixed teams. The 45-second starting clock and 3-second penalty are prototype defaults. Planned work includes configurable rosters, topic ownership and draws, user packs, tournament scheduling, redraw and player borrowing, dedicated hosts, rotating referees and self-adjudication. Accounts, billing and device sync are outside this initial scaffold.
