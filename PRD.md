# Rally product requirements

Rally is a working title for a bilingual, in-person trivia game. A group shares a screen, answers aloud and takes turns against another side. Organisers can play with ready-made packs or build an event around the things their friends know.

## Confirmed product decisions

| Area | Requirement |
| --- | --- |
| Audience | A publicly available web app for groups, with in-person play first. The repository is public. |
| Setup | Let organisers choose participants, team count, team size, matchups and whose topics can enter a draw. Offer compatible options with defaults. |
| Competition | Two sides per duel, regardless of the number of entrants in the event. See [game rules](GAME_RULES.md). |
| Content | Provide common topics such as fruits, vegetables and flags. Let players suggest a topic by name, upload their own pack or select an existing pack. |
| Hosting | Dedicated host, rotating referee and self-adjudication. Players can play without a dedicated host. |
| Languages | Traditional Chinese and English at launch. |
| Visual identity | [Showtime](DESIGN.md) for live play. |
| Business model | Freemium. No agreed prices, quotas or paid features yet. |

## Reference event

Six friends each submit a topic before choosing a teammate. Three pairs play A vs B, B vs C and C vs A. An idle player may temporarily help one side. Preserve the link from each topic to its submitter when teams form. This is one playable configuration. Two pairs playing one duel should work too, with no idle team.

## Baseline at handoff

The repository runs a single-screen prototype with two named sides with a configurable clock, one operator, three sample packs (flags, arithmetic and missing letters), two languages and a duel result. It opens on a bilingual landing page with practice, quick flags and custom setup. Setup lets the organiser select eligible packs and draw three for alternating vetoes. Player submissions can supplement or replace built-ins. One local game can be resumed in the same browser. The opt-in connected mode uses anonymous Supabase sessions and a seeded question library. It needs a configured project.

## Proposed delivery order

1. **Configurable local duel.** Implemented for two side names, shared starting duration, eligible topics, draw, vetoes and result. Flags remains the quick start. Individual rosters belong to event setup.
2. **Local event.** Three-team fixtures, optional roster notes, rotating referee teams, match history and standings are available locally. The optional lobby supports manual or shuffled pairs, player-owned text submissions and eligibility filtering. Redraw and borrowing are optional local rules.
3. **Content creation.** Make packs reusable across events. Review suggested titles, select existing content or import questions and images. Preview answers before play. Resolve storage, moderation and asset rights before sharing packs.
4. **Connected play.** Explore optional phones for joining, private referee controls and player actions. Decide on persistence and identity before selecting a backend.

These milestones are proposals. The first slice succeeds when a group can complete a duel in either language without editing code, changing devices or opening developer tools. Verify at least one two-team game and one event with an idle team. Track tournament scoring, hosting disputes and draw exceptions in [game rules](GAME_RULES.md). Account requirements, remote play, voice recognition and AI-generated content remain undecided.
