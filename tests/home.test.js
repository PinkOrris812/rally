import { test } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { readFileSync } from "node:fs";
test("practice can finish without a timer callback and exit to quick play", async (t) => {
  globalThis.document = new JSDOM(
    readFileSync("index.html", "utf8"),
  ).window.document;
  t.mock.method(globalThis, "setInterval", () => 0);
  await import("../src/main.js");
  const click = (a) =>
    document.querySelector('[data-action="' + a + '"]').click();
  click("toggleLanguage");
  click("practice");
  click("play");
  for (let i = 0; i < 3; i++) {
    click("reveal");
    assert.equal(
      document.querySelector("#actions button:last-child").dataset.action,
      "accept",
    );
    if (i > 0) assert.ok(document.querySelector("#tools [data-action=undo]"));
    click("accept");
  }
  assert.match(document.body.textContent, /RESULT/);
  click("home");
  click("flags");
  assert.ok(document.querySelector("img"));
});
