import { catalogue } from "./catalogue.js";
import { createClient } from "@supabase/supabase-js";
import QRCode from "qrcode";
import { parsePack } from "./topics.js";

const endpoint = import.meta.env?.VITE_SUPABASE_URL;
const publicKey = import.meta.env?.VITE_SUPABASE_PUBLISHABLE_KEY;
export const connected = Boolean(
  endpoint && publicKey?.startsWith("sb_publishable_"),
);

function node(tag, text, cls) {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  if (cls) element.className = cls;
  return element;
}
function field(label, limit, tag = "input") {
  const input = node(tag);
  input.setAttribute("aria-label", label);
  input.placeholder = label;
  input.maxLength = limit;
  return input;
}

let client;
export function openRoom(T, leave) {
  client ??= createClient(endpoint, publicKey);
  const query = new URL(location.href);
  let code = query.searchParams.get("room") || "";
  let current,
    stopped = false,
    busy = false,
    last = "",
    timer;
  const root = document.getElementById("stage");
  const body = node("div", undefined, "setup remote");
  const notice = node("p");
  notice.setAttribute("role", "status");
  const controls = document.getElementById("tools");
  const footer = document.getElementById("actions");
  const team = (i) => T("隊伍 ", "Team ") + (i + 1);
  function button(text, fn, primary = false) {
    const b = node("button", text, primary ? "primary" : "");
    b.onclick = fn;
    return b;
  }
  function exit() {
    stopped = true;
    clearTimeout(timer);
    query.searchParams.delete("room");
    history.replaceState(null, "", query);
    leave();
  }
  controls.replaceChildren(button(T("返回首頁", "Home"), exit));
  root.replaceChildren(body, notice);
  footer.replaceChildren();
  const input = field(T("房間代碼", "Room code"), 8);
  const nickname = field(T("名字", "Your name"), 24);
  input.value = code;
  const mode = node("select");
  mode.setAttribute("aria-label", T("裁判", "Judge"));
  for (const [id, label] of [
    ["opponent", T("對手判定", "Opponent judges")],
    ["referee", T("休息隊伍或私人主持人", "Idle team or private host")],
  ]) {
    const option = node("option", label);
    option.value = id;
    mode.append(option);
  }
  const title = field(T("主題", "Topic title"), 32),
    lines = field(
      T("每行一題：題目 | 答案", "One per line · Clue | Answer"),
      7000,
      "textarea",
    );
  lines.rows = 4;
  const shuffle = node("input");
  shuffle.type = "checkbox";
  shuffle.checked = true;
  const nomination = node("select");
  nomination.setAttribute("aria-label", T("提名主題", "Nominate a topic"));
  nomination.append(node("option", T("自訂題目", "Write questions")));
  catalogue.forEach((pack) => nomination.append(node("option", T(...pack[0]))));
  nomination.onchange = () => {
    title.hidden = lines.hidden = nomination.selectedIndex > 0;
  };
  const invite = node("canvas");
  function go() {
    body.replaceChildren(
      node("h1", T("連線遊戲", "Play on phones")),
      input,
      nickname,
      button(
        T("加入", "Join"),
        () => {
          code = input.value.trim().toUpperCase();
          if (!/^[A-F0-9]{8}$/.test(code) || !nickname.value.trim()) {
            notice.textContent = T(
              "請輸入代碼和姓名",
              "Enter the code and your name",
            );
            return;
          }
          send("join", { name: nickname.value.trim() });
        },
        true,
      ),
      node("hr"),
      node("h2", T("主持遊戲", "Host a room")),
      node(
        "p",
        T(
          "四或六位玩家，每人投稿一組題目。四人裁判模式請主持人使用私人裝置。",
          "Four or six players each submit a pack. With four players in referee mode the host must use a private screen.",
        ),
      ),
      mode,
      button(T("建立房間", "Create room"), () => {
        code = "";
        send("create", { mode: mode.value });
      }),
    );
  }
  async function send(action, payload = {}) {
    if (busy || stopped) return;
    busy = true;
    clearTimeout(timer);
    try {
      const {
        data: { session },
      } = await client.auth.getSession();
      if (!session) {
        const { error } = await client.auth.signInAnonymously();
        if (error) throw error;
      }
      const { data, error } = await client.rpc("rally_room", {
        action,
        room_code: code,
        payload,
        expected: current?.version ?? -1,
      });
      if (stopped) return;
      if (error) throw error;
      if (data.closed) return exit();
      if (!current) {
        code = data.code;
        query.searchParams.set("room", code);
        history.replaceState(null, "", query);
        await QRCode.toCanvas(invite, query.href, { width: 156 });
      }
      current = data;
      notice.textContent = "";
      const stamp = JSON.stringify([data.version, data.players, data.phase]);
      if (stamp !== last || action !== "read") {
        paint(data);
        last = stamp;
      }
      body
        .querySelectorAll("[data-clock]")
        .forEach(
          (el, i) => (el.textContent = (data.time[i] / 1000).toFixed(1)),
        );
    } catch (error) {
      if (stopped) return;
      if (error.message === "Room unavailable") current = null;
      if (!current) go();
      notice.textContent =
        error.message === "Room unavailable"
          ? T(
              "房間已關閉或代碼不符。請輸入名字加入。",
              "Room unavailable. Check the code and join with your name.",
            )
          : T(
              "無法完成操作，請重試。",
              "Could not complete that action. Please retry.",
            );
    } finally {
      busy = false;
      if (current && !stopped)
        timer = setTimeout(
          () => send("read"),
          current.phase === "run" ? 650 : 2000,
        );
    }
  }
  function paint(r) {
    const { host, phase, players, sides, side } = r;
    const control = (text, action, payload = {}, primary = false) =>
      button(text, () => send(action, payload), primary);
    const heading = node("small", T("房間 ", "ROOM ") + code);
    body.replaceChildren(heading);
    if (host)
      footer.replaceChildren(
        button(T("關閉房間", "Close room"), () => {
          if (
            confirm(
              T(
                "清除所有投稿與結果？",
                "Delete this room, submissions and scores?",
              ),
            )
          )
            send("close");
        }),
      );
    if (phase === "lobby") {
      if (host)
        body.append(
          invite,
          button(T("複製邀請", "Copy invitation"), async () => {
            try {
              await navigator.clipboard.writeText(query.href);
              notice.textContent = T("已複製", "Copied");
            } catch {
              prompt(T("邀請", "Invite"), query.href);
            }
          }),
        );
      body.append(
        node("h2", T("玩家", "Players") + " · " + players.length + " / 6"),
      );
      for (const p of players) {
        const row = node(
          "div",
          (p.online ? "● " : "○ ") +
            p.name +
            " #" +
            p.seat +
            (p.ready ? " ✓" : ""),
        );
        if (host)
          row.append(control(T("移除", "Remove"), "remove", { seat: p.seat }));
        body.append(row);
      }
      if (host) {
        const label = node("label", T("隨機分隊", "Shuffle pairs"));
        label.prepend(shuffle);
        const start = button(
          T("確認隊伍", "Lock teams"),
          () => send("lock", { shuffle: shuffle.checked ? "yes" : "no" }),
          true,
        );
        start.disabled =
          ![4, 6].includes(players.length) || !players.every((p) => p.ready);
        body.append(label, start);
      } else {
        body.append(
          node("h2", T("投稿", "Your pack")),
          nomination,
          title,
          lines,
          button(
            T("提交", "Submit"),
            () => {
              if (nomination.selectedIndex > 0)
                return send("submit", {
                  nominate: nomination.selectedIndex - 1,
                  lang: T(0, 1),
                });
              const pack = parsePack(title.value, lines.value);
              if (!pack || pack.length > 42) {
                notice.textContent = T(
                  "請填主題與 1–40 題",
                  "Add a title and 1–40 unique clue | answer pairs",
                );
                return;
              }
              send("submit", { title: pack[0][0], cards: pack.slice(2) });
            },
            true,
          ),
        );
      }
      return;
    }
    const active = sides[side],
      isJudge = host ? r.judge === -1 : r.judge === r.team;
    if (phase !== "final") {
      body.append(node("h1", sides.map(team).join(" × ")));
      for (const id of new Set(players.map((p) => p.team))) {
        body.append(
          node(
            "p",
            team(id) +
              " · " +
              players
                .filter((p) => p.team === id)
                .map((p) => p.name + " #" + p.seat)
                .join(" / "),
          ),
        );
      }
      body.append(
        node(
          "p",
          T("裁判 · ", "Judge · ") +
            (r.judge === -1 ? T("主持人", "Private host") : team(r.judge)),
        ),
      );
    }
    if (phase === "draw")
      body.append(
        host
          ? control(T("抽題", "Draw topics"), "draw", {}, true)
          : node("p", T("等候主持人抽題", "Waiting for host")),
      );
    if (phase === "veto") {
      const acting = sides[3 - r.choices.length];
      body.append(node("h2", team(acting) + T(" 請淘汰一題", " · veto one")));
      for (const seat of r.choices) {
        const p = players.find((p) => p.seat === seat);
        const b = control(p.title + " · " + p.name, "veto", { seat });
        b.disabled = !host && acting !== r.team;
        body.append(b);
      }
    }
    if (["ready", "run", "review", "paused", "end"].includes(phase)) {
      body.append(node("h2", players.find((p) => p.title)?.title));
      const row = node("div", undefined, "row");
      for (const id of sides) {
        const clock = node("b");
        clock.dataset.clock = id;
        row.append(node("span", team(id)), clock);
      }
      body.append(row);
      if (phase !== "end")
        body.append(node("p", team(active) + T(" 答題", " to answer")));
      if (r.clue) body.append(node("strong", r.clue, "remoteClue"));
      if (r.answer)
        body.append(node("h2", T("答案 · ", "Answer · ") + r.answer));
      if (["ready", "paused"].includes(phase))
        body.append(
          host
            ? control(T("開始", "Start"), "play", {}, true)
            : node("p", T("等候主持人", "Waiting for host")),
        );
      if (phase === "run") {
        if (host) body.append(control(T("暫停", "Pause"), "pause"));
        if (r.team === active || (isJudge && r.mode === "referee"))
          body.append(control(T("跳過", "Pass"), "pass"));
        if (r.team === active && r.mode === "opponent")
          body.append(control(T("揭曉", "Reveal"), "reveal", {}, true));
      }
      if (
        isJudge &&
        (phase === "review" || (phase === "run" && r.mode === "referee"))
      ) {
        if (phase === "review")
          body.append(control(T("答錯", "Incorrect"), "incorrect"));
        body.append(control(T("答對", "Correct"), "correct", {}, true));
      }
      if (phase === "end") {
        body.append(
          node(
            "h2",
            r.time[0] === r.time[1]
              ? T("平手", "Draw")
              : team(sides[Number(r.time[1] > r.time[0])]) + T(" 勝", " wins"),
          ),
        );
        if (host)
          body.append(
            control(T("記錄賽果", "Record result"), "record", {}, true),
          );
      }
    }
    if (r.results.length) {
      body.append(node("h2", T("戰績", "Standings")));
      const rows = Array.from({ length: players.length / 2 }, (_, i) => ({
        id: i,
        points: 0,
        margin: 0,
      }));
      for (const result of r.results)
        result.sides.forEach((id, i) => {
          const delta = result.time[i] - result.time[1 - i];
          rows[id].margin += delta;
          rows[id].points += delta > 0 ? 3 : delta === 0 ? 1 : 0;
        });
      for (const row of rows.sort(
        (a, b) => b.points - a.points || b.margin - a.margin,
      ))
        body.append(
          node(
            "p",
            team(row.id) +
              " · " +
              row.points +
              T(" 分", " pts") +
              " · " +
              (row.margin / 1000).toFixed(2) +
              "s",
          ),
        );
    }
  }
  go();
  if (code) send("read");
}
