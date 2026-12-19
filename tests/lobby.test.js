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
