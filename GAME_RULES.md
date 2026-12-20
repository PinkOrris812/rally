# Rally game rules

## Agreed mechanics

A game can contain multiple duels. Each duel has exactly two sides. Answers are spoken aloud. A person records the outcome. The app does not need to detect voices or determine who spoke first.

1. Determine eligible topics using the organiser's settings. Topic ownership and the right to veto are separate.
2. Randomly present three eligible topics. Each side removes one in turn. The remaining topic is played.
3. Only the answering side's clock counts down. Players on that side answer aloud.
4. On Correct, freeze both clocks and show the answer for 500 ms. Then give the other side a fresh question.
5. A side whose time reaches zero loses. When the pack runs out first, the side with more time left wins.

### Who judges?

| Mode | Intended responsibility | Still to decide |
| --- | --- | --- |
| Dedicated host | A non-player judges both sides. | Private answer display on a single device. |
| Rotating referee | An idle participant judges this duel. | Fallback if nobody is idle or the referee is borrowed. |
| Self-adjudication | The active side records its own result. | Challenge window, adjudicator and clock restoration. |

Hostless play still needs human input. A shared keyboard or phone controls could provide that input. The current demo uses shared buttons.

### Lifelines requested for the reference event

- **Redraw** lets a side request a replacement topic. Decide whether it replaces a candidate, the entire draw or the final survivor. Define what happens when no alternative exists.
- **Borrow a player** lets a side recruit a player from an idle team for this duel. Keep the original roster intact. Decide consent, priority for competing requests, referee eligibility and whether both sides can borrow.

In the local prototype each team can replace the last remaining candidate once per event on its veto turn if a spare pack exists. Each team may borrow a consenting idle player once per event before starting a duel. In referee mode the other idle player remains available to judge. The loan expires at the next draw.

## Current prototype behaviour

These defaults describe existing code and can change.

| Event | Behaviour |
| --- | --- |
| Start | Side 1 answers first. Names default to ATLAS and NOVA. Each side starts with 45 seconds unless the organiser chooses another duration. |
| Selection | Draw three distinct eligible packs at random. Fewer than three blocks the draw with an explanation. Side 1 vetoes first, then side 2. The default flags duel bypasses selection. |
| Incorrect guess | No button press. The active clock continues. |
| Pass | Subtract three seconds, clamp to zero and keep the same side for the next question if play continues. |
| Pause | Account for elapsed time first. Resume from the stored balance. Hiding the tab pauses a running clock. |
| Final answer | Complete the reveal before announcing the result. Equal raw balances produce a draw. |
| Reset | Cancel pending reveal, restore both configured clocks and return to the first question. |

## Regression examples

- After 1.2 seconds of play, Correct leaves 43.8 and 45 seconds. Neither balance changes during the reveal. Repeated clicks during the reveal cannot advance twice.
- Passing with 2.5 seconds left ends the duel at zero. An answer received after expiration cannot revive the clock.
- On the last question, 12.4 beats 11.7 regardless of the number answered. Compare actual balances before display rounding.
- Reset during the reveal must prevent a delayed turn change. Switching language must preserve the current question, clocks and turn.
- A vetoed topic cannot be selected again in the same draw.

## Local event prototype

Teams play A vs B, B vs C and C vs A. The first listed team vetoes and answers first. The idle team referees using the shared controls. Player lists are labels only. Each fixture starts a fresh topic draw from the same eligible pool. Topics and questions can repeat.

Only Record result advances the schedule. The board awards three points for a win, one for a draw and zero for a loss. Equal points use cumulative remaining time minus opponents’ remaining time. Equal points and margins produce joint winners. Return fixtures reverse the sides for another three matches.

## Decisions before expanded tournament play

Confirm who vetoes and answers first, what to do with fewer than three eligible topics, whether discarded topics return, repeated questions, and how to resolve equal times in elimination matches. Choose event scoring and tie-breakers separately from duel results. A three-way circular tie is possible even if every duel has a winner.

## Opponent review

With **Opponent judges** enabled, the answering side speaks before tapping Reveal. Both clocks freeze after elapsed time is charged. The opposing side checks the visible answer and selects Correct to switch sides or Incorrect to keep the answering side and deduct three seconds. Either decision advances the question. Pass still skips directly. Resolve disputes aloud before confirming. Even the final answer waits for a verdict. An expired clock ends play immediately.

This shared-screen mode relies on trust. The idle team rests in three-team events. The default referee flow retains its automatic 500 ms reveal.

## Lobby and recovery defaults

A single duel can use four players and an event can use six. Each player occupies one slot and owns at most one text pack. The player's number follows them through swaps. Each submission counts as a separate pack even if titles match. The draw always includes selected built-ins in its candidate pool. With the playing-teams filter enabled, submissions from the idle pair sit out. Setup checks each fixture has at least three eligible packs.

Reload offers a local save. Running clocks resume paused. A confirmed automatic reveal advances once on recovery. A pending opponent verdict stays frozen. A saved match cannot score twice.
