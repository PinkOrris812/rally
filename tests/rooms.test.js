import { test } from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { readdirSync, readFileSync } from "node:fs";
test("room roles, hidden answers, stale judgements and full schedule", async () => {
  const db = new PGlite();
  try {
    await db.exec(
      "create role authenticated;create role anon;create schema auth;create function auth.uid() returns uuid language sql as $$ select current_setting('test.uid')::uuid $$;",
    );
    const dir = "supabase/migrations";
    for (const file of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
      await db.exec(readFileSync(`${dir}/${file}`, "utf8"));
    }
    const library = await db.query(`
      select id from rally_private.library
      where lang in (0, 1) and jsonb_array_length(cards) > 0
      group by id having count(distinct lang) = 2
    `);
    assert.equal(library.rows.length, 8);
    await db.exec("set role authenticated");
    let code = "",
      v = -1;
    const call = async (id, action, payload = {}, version = v) => {
      await db.exec(
        "set test.uid='00000000-0000-4000-8000-00000000000" + id + "'",
      );
      const r = (
        await db.query("select public.rally_room($1,$2,$3,$4) as r", [
          action,
          code,
          JSON.stringify(payload),
          version,
        ])
      ).rows[0].r;
      code = r.code;
      v = r.version;
      return r;
    };
    await call(0, "create", { mode: "opponent" });
    await assert.rejects(db.query("select * from rally_private.players"));
    await assert.rejects(call(7, "read"));
    for (let i = 1; i <= 6; i++) {
      await call(i, "join", { name: "Kim " + i });
      await call(i, "submit", {
        title: "Subject " + i,
        cards: [["Q", "secret"]],
      });
    }
    await assert.rejects(call(1, "lock"));
    await call(0, "lock");
    for (let i = 0; i < 3; i++) {
      const first = 2 * i + 1,
        other = ((2 * i + 2) % 6) + 1;
      let r = await call(0, "draw");
      r = await call(first, "veto", { seat: r.choices[0] });
      await call(other, "veto", { seat: r.choices[0] });
      r = await call(0, "play");
      assert.equal(r.answer, null);
      assert.equal((await call(first, "read")).answer, null);
      await assert.rejects(call(other, "reveal"));
      r = await call(first, "reveal");
      assert.equal(r.answer, "secret");
      await assert.rejects(call(first, "correct"));
      await assert.rejects(call(other, "correct", {}, v - 1));
      await call(other, "correct");
      r = await call(0, "record");
      assert.equal(r.results.length, i + 1);
    }
    assert.equal((await call(0, "read")).phase, "final");
    await call(0, "close");
    await call(0, "create", { mode: "referee" });
    for (let i = 1; i <= 4; i++) {
      await call(i, "join", { name: "Player " + i });
      await call(i, "submit", { nominate: i, lang: 1 });
    }
    await call(0, "lock");
    let pick = await call(0, "draw");
    pick = await call(1, "veto", { seat: pick.choices[0] });
    await call(3, "veto", { seat: pick.choices[0] });
    const host = await call(0, "play");
    assert.ok(host.answer);
    assert.equal((await call(1, "read")).answer, null);
    await assert.rejects(call(3, "correct"));
    await call(0, "correct");
    await call(0, "close");
  } finally {
    await db.close();
  }
});
