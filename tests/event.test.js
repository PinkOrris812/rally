import { test } from "node:test";
import assert from "node:assert/strict";
import { createEvent } from "../src/event.js";

test("round robin rotates opening side and referee, and records each finished fixture once", () => {
  const event = createEvent(["A", "B", "C"]);
  const duel = {
    phase: "run",
    winner: 0,
    time: [1000, 0],
    pack: [["國旗", "Flags"]],
  };
  assert.equal(event.record(event.current, duel), false);
  duel.phase = "end";
  for (const i of [0, 1, 2]) {
    const fixture = event.current;
    assert.deepEqual(fixture.sides, [i, (i + 1) % 3]);
    assert.equal(fixture.referee, (i + 2) % 3);
    assert.ok(event.record(fixture, duel));
    assert.equal(event.record(fixture, duel), false);
  }
  duel.time[0] = 0;
  assert.equal(event.results[0].time[0], 1000);
  assert.equal(event.current, undefined);
  assert.equal(event.record(undefined, duel), false);
  assert.deepEqual(
    event.standings().map((r) => [r.wins, r.draws, r.losses]),
    [
      [1, 0, 1],
      [1, 0, 1],
      [1, 0, 1],
    ],
  );
});
test("a draw counts for both sides and a side-two win follows the team", () => {
  const event = createEvent(["A", "B", "C"]);
  for (const winner of [null, 1])
    event.record(event.current, {
      phase: "end",
      winner,
      time: [1, 1],
      pack: [[]],
    });
  assert.deepEqual(event.standings(), [
    { id: 2, wins: 1, draws: 0, losses: 0, points: 3, margin: 0 },
    { id: 0, wins: 0, draws: 1, losses: 0, points: 1, margin: 0 },
    { id: 1, wins: 0, draws: 1, losses: 1, points: 1, margin: 0 },
  ]);
});
test("reverse legs swap opening teams, tied points rank by time difference", () => {
  const e = createEvent(["A", "B", "C"], true);
  assert.equal(e.fixtures.length, 6);
  assert.deepEqual(e.fixtures[3].sides, [1, 0]);
  for (const ms of [400, 600, 1000])
    e.record(e.current, { phase: "end", time: [ms, 0], winner: 0, pack: [[]] });
  assert.deepEqual(
    e.standings().map((r) => [r.id, r.points, r.margin]),
    [
      [2, 3, 400],
      [1, 3, 200],
      [0, 3, -600],
    ],
  );
});
