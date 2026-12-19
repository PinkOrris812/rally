import { test } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { readFileSync } from "node:fs";

test("six player submissions survive team changes and three complete matches", async (t) => {
  const { window } = new JSDOM(readFileSync("index.html", "utf8"));
  globalThis.document = window.document;
  t.mock.method(globalThis, "setInterval", () => 0);
  t.mock.method(performance, "now", () => 0);
  t.mock.method(Math, "random", () => 0);
  await import("../src/main.js");
  const find = (selector) => document.querySelector(selector);
  const click = (action) => find(`[data-action="${action}"]`).click();
  const fill = (selector, value) => {
    const el = find(selector);
    el.value = value;
    el.dispatchEvent(new window.Event("input", { bubbles: true }));
  };
  click("toggleLanguage");
  click("setup");
  click("roundRobin");
  for (let i = 0; i < 6; i++) {
    find("#addPlayer").click();
    const last = ".slot:last-child ";
    fill(last + "> input", "Kim");
    fill(last + ".editor input", "Pack " + i);
    fill(last + "textarea", "<em>Clue</em> | <img src=x>");
    assert.ok(find("[data-action=schedule]").disabled);
    find(last + ".primary").click();
  }
  find("#shuffle").click();
  find("#opponent").click();
  find("#activeOnly").click();
  for (const el of document.querySelectorAll("[data-pack]")) el.click();
  assert.match(find("#counts").textContent, /4 \/ 4 \/ 4/);
  click("schedule");
  for (let i = 0; i < 3; i++) {
    click("draw");
    assert.equal(document.querySelectorAll(".pick").length, 3);
    find(".pick:enabled").click();
    find(".pick:enabled").click();
    click("play");
    assert.doesNotMatch(find("#stage").textContent, /src=x/);
    assert.match(find(".card").textContent, /<em>Clue/);
    click("reveal");
    click("toggleLanguage");
    assert.match(find(".answer").textContent, /<img src=x>/);
    assert.equal(find(".card img,.card em"), null);
    click("accept");
    click("record");
  }
  assert.equal(find(".up"), null);
  assert.deepEqual(
    Array.from(
      document.querySelectorAll("tbody tr"),
      (tr) => tr.cells[2].textContent,
    ),
    ["2", "2", "2"],
  );
});
