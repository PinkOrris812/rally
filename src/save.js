import { catalogue } from "./catalogue.js";
import { packs } from "./packs.js";
import { createEvent } from "./event.js";
import { createDuel, createVeto } from "./duel.js";

export const key = "rally.local.v1";
export function encode({ draft, en, setup, board, tournament, veto, duel }) {
  const all = library(draft);
  return JSON.stringify({
    en,
    setup,
    board,
    draft: {
      ...draft,
      eligible: [...draft.eligible].map((p) => packs.indexOf(p)),
    },
    event:
      !setup && tournament
        ? { teams: tournament.teams, results: tournament.results }
        : null,
    draw:
      !setup && !board && veto
        ? veto.topics.map((p) => [all.indexOf(p), veto.remaining.has(p)])
        : null,
    duel:
      !setup && !board
        ? {
            pack: veto ? 0 : all.indexOf(duel.pack),
            names: duel.names,
            phase: duel.phase,
            team: duel.team,
            time: duel.time,
            stats: duel.stats,
            index: duel.index,
            order: veto ? undefined : duel.order,
          }
        : null,
  });
}
export function library(draft) {
  return packs.concat(
    draft.lobby.filter((p) => p.pack).map((p) => p.pack),
    catalogue,
  );
}
export function decode(raw) {
  const { draft, en, setup, board, event, draw, duel: saved } = JSON.parse(raw);
  if (
    !Array.isArray(draft.lobby) ||
    draft.lobby.length > 6 ||
    draft.names.length !== 2 ||
    draft.players.length !== 3
  )
    throw Error("Invalid lobby");
  draft.extra ??= [];
  draft.eligible = new Set(draft.eligible.map((i) => packs[i]).filter(Boolean));
  const all = library(draft);
  let tournament,
    veto,
    duel = createDuel(packs[0]);
  if (event) {
    tournament = createEvent(event.teams, draft.returnLeg);
    for (const result of event.results) {
      if (
        ![0, 1, null].includes(result.winner) ||
        !result.time.every(Number.isFinite) ||
        result.time.length !== 2 ||
        !tournament.current
      )
        throw Error("Invalid fixture");
      tournament.results.push({ ...result, fixture: tournament.current });
    }
  }
  if (board && !tournament) throw Error("Missing event");
  if (draw) {
    const topics = draw.map(([i]) => all[i]);
    if (
      topics.length !== 3 ||
      new Set(topics).size !== 3 ||
      topics.includes(undefined)
    )
      throw Error("Invalid topics");
    veto = createVeto(topics);
    for (const [i, remaining] of draw) if (!remaining) veto.remove(all[i]);
  }
  if (!board && !setup) {
    duel = createDuel(
      all[saved.pack],
      {
        names: saved.names,
        seconds: Number(draft.seconds),
        opponent: draft.opponent,
      },
      saved,
    );
  }
  return { draft, en, setup, board, tournament, veto, duel };
}
