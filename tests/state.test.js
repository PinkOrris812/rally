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
