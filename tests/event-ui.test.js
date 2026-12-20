import { test } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { readFileSync } from "node:fs";

test("event setup through final standings preserves teams, rosters and scores", async (t) => {
  const { window } = new JSDOM(readFileSync("index.html", "utf8"));
  globalThis.document = window.document;
  t.mock.method(globalThis, "setInterval", () => 0);
  t.mock.method(performance, "now", () => 0);
  await import("../src/main.js");
  const find = (selector) => document.querySelector(selector);
  const click = (action) => find(`[data-action="${action}"]`).click();
  function fill(selector, value) {
    const el = find(selector);
    el.value = value;
    el.dispatchEvent(new window.Event("input", { bubbles: true }));
  }
  click("setup");
  click("roundRobin");
  fill("#side2", " atlas ");
  assert.ok(find("[data-action=schedule]").disabled);
  fill("#side2", "南方");
  fill("#players2", "<img> + Kim");
  fill("#seconds", "3");
  click("schedule");
  for (const team of ["ATLAS", "NOVA", "南方"]) {
    assert.equal(find("[data-roster='2']").textContent, "<img> + Kim");
    assert.equal(find(".board img"), null);
    click("draw");
    find("[data-pack='0']").click();
    find("[data-pack='1']").click();
    click("reset");
    assert.equal(find(".name bdi").textContent, team);
    click("play");
    click("pass");
    click("record");
    click("toggleLanguage");
  }
  assert.equal(find("h1").textContent, "Final standings");
  assert.deepEqual(
    [...document.querySelectorAll("tbody td:not(:last-child)")].map(
      (cell) => cell.textContent,
    ),
    ["1", "0", "1", "1", "0", "1", "1", "0", "1"],
  );
  assert.equal(find("[data-action=draw]"), null);
});
