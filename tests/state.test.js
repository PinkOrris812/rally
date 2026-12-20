import { test } from "node:test";
import assert from "node:assert/strict";
import { createDuel, createVeto, drawTopics } from "../src/duel.js";
import { packs } from "../src/packs.js";

test("draw distinct eligible topics and veto by identity", () => {
  assert.deepEqual(drawTopics([2, 2, 7]), []);
  const topics = drawTopics([7, 2, 2, 9, 5], () => 0.99);
  assert.deepEqual(topics, [5, 9, 2]);
  const veto = createVeto(topics);
  veto.remove(9);
  veto.remove(9);
  veto.remove(0);
  assert.equal(veto.turn, 1);
  assert.equal(veto.remove(2), 5);
  assert.equal(veto.remove(5), undefined);
});

test("two questions, pause, repeated input and final reveal with exact balances", () => {
  const d = createDuel(packs[1].slice(0, 4), {
    names: ["A", "B"],
    seconds: 12,
  });
  d.play(10);
  d.play(510);
  d.pause(1210);
  d.play(5000);
  d.judge(true, 5100);
  d.judge(false, 5200);
  d.judge(true, 5400);
  d.tick(5600);
  assert.deepEqual(d.time, [10700, 12000]);
  d.finishReveal(5600);
  d.finishReveal(5700);
  assert.equal(d.team, 1);
  assert.equal(d.index, 1);
  d.judge(true, 6901);
  assert.equal(d.phase, "show");
  d.finishReveal(7401);
  assert.equal(d.phase, "end");
  assert.equal(d.winner, 0);
});

test("timeout takes precedence over input and penalties clamp at zero", () => {
  for (const [correct, now] of [
    [true, 45001],
    [false, 45000],
    [false, 42500],
  ]) {
    const d = createDuel(packs[0]);
    d.play(0);
    d.judge(correct, now);
    d.play(now);
    d.judge(true, now);
    assert.equal(d.phase, "end");
    assert.equal(d.index, 0);
    assert.deepEqual(d.time, [0, 45000]);
  }
});

test("opponent review holds both clocks until a single verdict", () => {
  const d = createDuel(packs[1].slice(0, 5), {
    names: ["One", "Two"],
    seconds: 10,
    opponent: true,
  });
  d.play(0);
  d.judge(true, 100);
  d.reveal(1250);
  d.tick(60000);
  d.finishReveal(60001);
  d.judge(false, 60002);
  assert.equal(d.phase, "review");
  assert.deepEqual(d.time, [8750, 10000]);
  d.confirm(true, 70000);
  d.confirm(false, 70001);
  assert.equal(d.team, 1);
  assert.equal(d.index, 1);
  d.reveal(72000);
  d.confirm(false, 90000);
  assert.deepEqual(d.time, [8750, 5000]);
  assert.equal(d.team, 1);
  d.reveal(91000);
  assert.equal(d.phase, "review");
  d.confirm(true, 95000);
  assert.equal(d.phase, "end");
  assert.equal(d.winner, 0);
});
test("late reveals cannot rescue a timeout", () => {
  const d = createDuel(packs[0], {
    names: ["A", "B"],
    seconds: 1,
    opponent: true,
  });
  d.play(0);
  d.reveal(1000);
  d.confirm(true, 2000);
  assert.equal(d.phase, "end");
  assert.equal(d.winner, 1);
});
test("shuffle uses every question once and recovers the same order", (t) => {
  t.mock.method(Math, "random", () => 0);
  const d = createDuel(packs[0], {
    seconds: 10,
    names: ["A", "B"],
    randomise: true,
  });
  assert.equal(d.questions[0][0], "jp");
  assert.equal(new Set(d.questions).size, 8);
  assert.deepEqual(createDuel(packs[0], undefined, d).questions, d.questions);
});
test("one undo restores the verdict, team, stats and pre-penalty balance", () => {
  const d = createDuel(packs[1], {
    names: ["A", "B"],
    seconds: 3,
    opponent: true,
  });
  d.play(0);
  d.reveal(100);
  d.confirm(false, 3000);
  assert.equal(d.phase, "end");
  assert.equal(d.stats[0].incorrect, 1);
  d.undo();
  assert.equal(d.phase, "review");
  assert.equal(d.stats[0].incorrect, 0);
  assert.equal(d.time[0], 2900);
  assert.equal(d.canUndo, false);
  d.confirm(true, 5000);
  assert.equal(d.stats[0].correct, 1);
  d.judge(false, 5100);
  d.undo();
  assert.equal(d.phase, "paused");
  assert.equal(d.team, 1);
});
