import { test } from "node:test";
import assert from "node:assert/strict";
import { encode, decode } from "../src/save.js";
import { createEvent } from "../src/event.js";
import { packs } from "../src/packs.js";
import { createDuel, createVeto } from "../src/duel.js";
test("recover fixture, veto identity, paused clock and pending verdict", () => {
  const pack = [
    ["T", "T"],
    ["Q", "Q"],
    ["x", "a"],
    ["y", "b"],
  ];
  const draft = {
    lobby: [{ pack }],
    names: ["A", "B"],
    players: ["", "", ""],
    eligible: new Set(packs),
    seconds: 10,
    opponent: true,
  };
  const duel = createDuel(pack, draft);
  const tournament = createEvent(["A", "B", "C"]);
  tournament.record(tournament.current, {
    phase: "end",
    pack,
    winner: 0,
    time: [15, 0],
  });
  const veto = createVeto([pack, packs[1], packs[2]]);
  veto.remove(packs[1]);
  const reload = (v) => decode(encode({ draft, duel, tournament, veto: v }));
  const state = reload(veto);
  assert.equal(state.tournament.current.referee, 0);
  assert.equal(state.veto.remove(packs[2]), state.draft.lobby[0].pack);
  duel.play(0);
  duel.tick(1000);
  assert.equal(reload().duel.phase, "paused");
  duel.reveal(1200);
  const restored = reload().duel;
  assert.equal(restored.phase, "review");
  restored.confirm(true, 99999);
  assert.deepEqual(restored.time, [8800, 10000]);
  assert.equal(restored.index, 1);
});
test("timed reveals advance exactly once on recovery", () => {
  const d = createDuel(packs[0]);
  d.play(0);
  d.judge(true, 100);
  const restored = createDuel(packs[0], undefined, d);
  assert.equal(restored.phase, "paused");
  assert.equal(restored.index, 1);
  assert.equal(restored.team, 1);
  assert.throws(() => decode("{}"));
});
