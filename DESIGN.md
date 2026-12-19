# Showtime design direction

The selected direction is A, Showtime. Build the live experience around the question, the active side and the time left. A person across the room should know whose turn it is without reading a control panel.

## Starting palette

These values come from the active body.A theme in [src/style.css](src/style.css). The base body variables include colours from a previous experiment.

| Role | Value | Usage |
| --- | --- | --- |
| Stage | #070C29 | Deep navy background |
| Overhead light | #292D82 | Soft radial light and subtle rays |
| Side one | #3BF6FF | Cyan clock, triangle and highlights |
| Side two | #FF5094 | Pink clock, diamond and highlights |
| Primary text | #FAFAF9 | Prompts and controls |

The bundled Barlow Condensed font carries the clock digits and Latin display labels. Use a legible system fallback for Traditional Chinese. Keep the bundled licences with the assets. Rally is a working brand. Use original graphics and sounds.

## Screen hierarchy

- **Setup and library.** Proposed quieter surfaces with clear labels, visible defaults and validation near the affected setting.
- **Match reveal and veto.** Show both sides, then three candidates. Name the side that must act. Mark a removed topic with visible text or a strike and disable the control. Announce the surviving topic before starting either clock.
- **Live duel.** Centre the question between circular clocks on large screens. On narrow screens put the question above both clocks. Use team names, shapes and turn labels alongside colour. Keep inactive time legible. Preserve image proportions and use a solid backing for flags.
- **Answer and result.** Reserve the full 500 ms for the answer, with both clocks stopped. Keep the question area stable. Show the winning side or draw and both final balances. Distinguish a duel result from overall standings.

## Review checks for future changes

Test at 1280 × 720 and 390 × 844 in both languages. Try long names, a text clue and a flag. Check keyboard focus, enlarged text, low-motion preferences and colour-independent turn cues. Keep countdown updates out of screen-reader live announcements. Announce turn changes and results. No answer should leak to the shared display before reveal, including through filenames or accessible labels.

Countdown audio, entrance animations, full-screen transitions and a private presenter view are proposals. Effects should never advance the game or consume response time.
