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
    click("setup");
    click("draw");
    document.querySelector('[data-pack="1"]').click();
    document.querySelector('[data-pack="2"]').click();
    assert.match(read("h1"), /country/);
  });
  await t.test("answer reveal freezes both clocks then switches sides", () => {
    click("play");
    now = 1000;
    click("correct");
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
    for (let i = 0; i < 7; i++) click("pass");
    assert.match(read("h1"), /ATLAS wins/);
  });
  await t.test("timeout", () => {
    click("reset");
    click("play");
    now += 45000;
    loop();
    assert.match(read("h1"), /NOVA wins/);
  });

  await t.test(
    "invalid settings block draw and language preserves literal names and vetoes",
    () => {
      click("setup");
      const set = (id, value) => {
        const input = document.getElementById(id);
        input.value = value;
        input.dispatchEvent(
          new document.defaultView.Event("input", { bubbles: true }),
        );
      };
      const draw = () => document.querySelector('[data-action="draw"]');
      const topic = (i) => document.querySelector('[data-pack="' + i + '"]');
      set("side0", "<img src=x>");
      set("side1", "星星");
      set("seconds", "0");
      assert.ok(draw().disabled);
      set("seconds", "20");
      topic(1).click();
      assert.ok(draw().disabled);
      assert.match(read("#topicsError"), /at least three/);
      click("toggleLanguage");
      assert.equal(document.getElementById("side0").value, "<img src=x>");
      assert.ok(draw().disabled);
      topic(1).click();
      click("draw");
      assert.ok(read("h1").includes("<img src=x>"));
      topic(0).click();
      click("toggleLanguage");
      assert.ok(topic(0).disabled);
      assert.match(read("h1"), /星星/);
      topic(2).click();
      assert.equal(document.querySelector("img"), null);
      assert.match(read(".name"), /<img src=x>/);
      assert.equal(read("#t0"), "20.0");
      click("play");
      now += 5000;
      loop();
      assert.equal(
        parseFloat(document.querySelector("#r0").style.strokeDasharray),
        75,
      );
      click("correct");
      click("toggleLanguage");
      assert.match(read(".answer"), /56/);
      assert.equal(read("#t0"), "15.0");
    },
  );
  await t.test(
    "reset invalidates an already queued reveal even during a new reveal",
    () => {
      const stale = advance;
      click("reset");
      assert.equal(read("#t0"), "20.0");
      click("play");
      click("correct");
      now += 500;
      stale();
      assert.match(read(".answer"), /56/);
      advance();
      assert.match(read(".card"), /36÷4/);
      now += 20000;
      click("correct");
      assert.match(read("h1"), /<img src=x>/);
      assert.equal(document.querySelector("img"), null);
    },
  );
});
