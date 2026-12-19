import { test } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { readFileSync } from "node:fs";
globalThis.document = new JSDOM(
  readFileSync("index.html", "utf8"),
).window.document;
let now = 0,
  loop,
  advance;
const click = (a) =>
  document.querySelector('[data-action="' + a + '"]').click();
const read = (id) => document.querySelector(id).textContent;
test("Showtime duel", async (t) => {
  t.mock.method(performance, "now", () => now);
  t.mock.method(globalThis, "setInterval", (fn) => (loop = fn));
  t.mock.method(globalThis, "setTimeout", (fn, ms) => {
    assert.equal(ms, 500);
    advance = fn;
  });
  await import("../src/main.js");
  await t.test("language and topic veto", () => {
    click("toggleLanguage");
    click("reset('pick')");
    click("veto(1)");
    click("veto(2)");
    assert.match(read("h1"), /country/);
  });
  await t.test("answer reveal freezes both clocks then switches sides", () => {
    click("play()");
    now = 1000;
    click("next(true)");
    assert.match(read(".answer"), /Brazil/);
    now += 500;
    loop();
    assert.equal(read("#t0"), "44.0");
    advance();
    now += 1000;
    loop();
    assert.equal(read("#t1"), "44.0");
  });
  await t.test("pass penalty and exhaustion", () => {
    for (let i = 0; i < 7; i++) click("next(false)");
    assert.match(read("h1"), /ATLAS wins/);
  });
  await t.test("timeout", () => {
    click("reset()");
    click("play()");
    now += 45000;
    loop();
    assert.match(read("h1"), /NOVA wins/);
  });
});
