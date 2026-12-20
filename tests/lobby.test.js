import { test } from "node:test";
import assert from "node:assert/strict";
import { ready, shuffle, roster } from "../src/lobby.js";
test("shuffle preserves identities and pairs for duplicate names", () => {
  for (const n of [4, 6]) {
    const players = Array.from({ length: n }, (_, id) => ({ name: "Kim", id }));
    assert.ok(ready(players, n / 2));
    shuffle(players, () => 0);
    assert.equal(roster(players, 0), "Kim · 1 / Kim · 2");
    assert.equal(new Set(players.map((p) => p.id)).size, n);
    players[0].name = " ";
    assert.ok(!ready(players, n / 2));
    players.pop();
    assert.ok(!ready(players, n / 2));
  }
});

import { parsePack, eligible } from "../src/topics.js";
import { createVeto, drawTopics } from "../src/duel.js";
test("packs move with authors, built-ins remain eligible and a draw can use six submissions", () => {
  for (const invalid of ["", "only clue", " |answer", "clue|", "a|b|c"])
    assert.equal(parsePack("A", invalid), null);
  const lobby = Array.from({ length: 6 }, (_, id) => ({
    id,
    pack: parsePack(String(id), "<em>|<img>\na|b"),
  }));
  const draft = { eligible: new Set(), lobby, activeOnly: false };
  const pool = eligible(draft, [0, 1]);
  assert.equal(pool.length, 6);
  const veto = createVeto(drawTopics(pool, () => 0));
  veto.remove(pool[0]);
  assert.equal(veto.remove(pool[2]), pool[1]);
  draft.activeOnly = true;
  draft.eligible.add("flags");
  shuffle(lobby, () => 0);
  assert.deepEqual(eligible(draft, [0, 1]), ["flags", ...pool.slice(1, 5)]);
  assert.deepEqual(pool[0][2], ["<em>", "<img>"]);
});
import { csvRows } from "../src/topics.js";
import { catalogue } from "../src/catalogue.js";
test("CSV preserves quoted commas and duplicate clues are refused", () => {
  assert.equal(csvRows('Clue,Answer\n"Red, white",Blue'), "Red, white | Blue");
  assert.throws(() => csvRows("one,two,three"));
  assert.equal(parsePack("ABC", "x|y\nX|b"), null);
  for (const pack of catalogue) {
    assert.ok(pack.length >= 10);
    for (const row of pack.slice(2))
      assert.ok(row.length === 4 && row.every(Boolean));
  }
});
