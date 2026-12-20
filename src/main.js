import { connected, openRoom } from "./room.js";
import { catalogueView } from "./catalogue.js";
import { welcome } from "./home.js";
import { encode, decode, key, library } from "./save.js";
import { eligible } from "./topics.js";
import { ready, renderLobby, roster } from "./lobby.js";
import { createEvent } from "./event.js";
import { packs } from "./packs.js";
import {
  createDuel,
  createVeto,
  defaults,
  drawTopics,
  penalty,
  revealMs,
} from "./duel.js";

const $ = (id) => document.getElementById(id);
let en = false,
  duel = createDuel(packs[0]),
  setup = false,
  veto,
  delay;
let tournament,
  board = false;
let draft = {
  lobby: [],
  extra: [],
  activeOnly: false,
  nextId: 1,
  event: false,
  opponent: false,
  third: "ORBIT",
  players: ["", "", ""],
  names: [...defaults.names],
  seconds: String(defaults.seconds),
  eligible: new Set(packs),
};
const T = (zh, english) => (en ? english : zh);
const btn = (label, action, cls = "") =>
  `<button class="${cls}" data-action="${action}">${label}</button>`;
const name = (i) => `<bdi data-side="${i}"></bdi>`;

function teamNames() {
  return (draft.event ? [...draft.names, draft.third] : draft.names).map((n) =>
    n.trim(),
  );
}
function configuredDuel(pack) {
  return createDuel(pack, {
    names: tournament
      ? tournament.current.sides.map((id) => tournament.teams[id].name)
      : teamNames(),
    seconds: Number(draft.seconds),
    randomise: draft.randomise,
    opponent: draft.opponent,
  });
}
function reset(pack = duel.pack) {
  clearTimeout(delay);
  setup = false;
  veto = null;
  duel = configuredDuel(pack);
  render();
}

// Bind all player-authored content after building the trusted layout.
const literals = [];
function literal(value) {
  return `<bdi data-literal="${literals.push(value) - 1}"></bdi>`;
}
function bindText() {
  document
    .querySelectorAll("[data-literal]")
    .forEach((el) => (el.textContent = literals[el.dataset.literal]));
  literals.length = 0;
}
function validate() {
  if (draft.event && draft.lobby.length)
    draft.players.forEach(
      (_, i) => ($("players" + i).value = roster(draft.lobby, i)),
    );
  const currentNames = teamNames();
  document.querySelectorAll(".slot select").forEach((select) =>
    Array.from(select.options).forEach((option, i) => {
      option.textContent =
        (currentNames[Math.floor(i / 2)] || "—") + " · " + ((i % 2) + 1);
    }),
  );
  const matches = draft.event
    ? createEvent(teamNames(), draft.returnLeg).fixtures
    : [{ sides: [0, 1] }];
  const counts = matches.map(({ sides }) => eligible(draft, sides).length);
  $("counts").textContent =
    T("每場可選主題 · ", "Topics per match · ") + counts.join(" / ");
  const enough =
    counts.every((n) => n >= 3) && !draft.lobby.some((p) => p.edit);
  $("topicsError").textContent = draft.lobby.some((p) => p.edit)
    ? T(
        "請儲存或移除未完成的主題。",
        "Save or remove unfinished topics in Player lobby.",
      )
    : enough
      ? ""
      : T(
          "請至少選擇三個不同的主題才能抽題。",
          "Select at least three different topics to draw.",
        );
  const names = teamNames();
  const distinct =
    new Set(names.map((n) => n.toLowerCase())).size === names.length;
  const complete = ready(draft.lobby, names.length);
  const valid =
    complete &&
    distinct &&
    names.every(Boolean) &&
    $("seconds").checkValidity();
  $("fieldsError").textContent = !complete
    ? T(
        "請填妥每隊兩位玩家，或移除所有玩家。",
        "Add two named players per team or remove all players.",
      )
    : !distinct
      ? T("隊名須不同。", "Use different team names.")
      : valid
        ? ""
        : T(
            "請填寫雙方名稱，時間須為 1 至 999 的整數。",
            "Enter all names and a whole number from 1 to 999 seconds.",
          );
  $("actions").querySelector("button").disabled = !valid || !enough;
  return valid && enough;
}
function setupScreen() {
  $("stage").innerHTML = `<div class="setup">
 <div class="modes">
 <button data-action="single" aria-pressed="${!draft.event}">${T("單場對決", "Single duel")}</button>
 <button data-action="roundRobin" aria-pressed="${draft.event}">${T("三隊循環賽", "Three-team event")}</button></div>
 <h1>${draft.event ? T("循環賽設定", "Event setup") : T("對決設定", "Duel setup")}</h1>
 ${draft.event ? `<label class="eventName">${T("活動名稱（選填）", "Event name (optional)")}<input id="eventName" maxlength="48"></label>` : ""}
 <div class="fields ${draft.event ? "multi" : ""}">${teamNames()
   .map(
     (
       _,
       i,
     ) => `<label>${["▲", "◆", "●"][i]} ${T("隊名", "Side")} ${i + 1}<input required maxlength="32" id="side${i}"></label>
 ${draft.event ? `<label>${draft.lobby.length ? T("已分配隊員", "Assigned pair") : T("隊員備註（選填）", "Roster note (optional)")}<input maxlength="64" id="players${i}"></label>` : ""}`,
   )
   .join("")}
 <label>${T("每方秒數", "Seconds per side")}<input type="number" required min="1" max="999" id="seconds"></label></div>
 <details id="options"><summary>${T("比賽選項", "Match options")}</summary>
 ${[["countdown", T("倒數三秒", "3-second countdown")], ["sound", T("音效", "Sound")], ["lifelines", T("每隊各一次重抽與借人", "One redraw and one loan per team")], ...(draft.event ? [["returnLeg", T("主客兩輪", "Play reverse fixtures too")]] : [])].map(([id, label]) => `<label class="judging"><input id="${id}" type="checkbox" ${draft[id] ? "checked" : ""}>${label}</label>`).join("")}</details>
 <details id="lobby"></details>
 <p class="privacy">${T("進度與答案儲存在此瀏覽器。重新載入後選擇「捨棄」即可清除。", "Progress and answers stay in this browser. Reload and choose Discard to clear them.")}</p>
 <label class="judging"><input id="opponent" type="checkbox" ${draft.opponent ? "checked" : ""}> ${T("由對手判定 · 揭曉後暫停計時，直到對手確認", "Opponent judges · Reveal stops both clocks until confirmed")}</label>
 <div role="alert" id="fieldsError"></div>
 <fieldset><legend>${T("可抽選的主題", "Eligible topics")}</legend>
 ${packs.map((pack, i) => `<label><input type="checkbox" data-pack="${i}" ${draft.eligible.has(pack) ? "checked" : ""}> ${T(...pack[0])}</label>`).join("")}
 <label><input type="checkbox" id="activeOnly" ${draft.activeOnly ? "checked" : ""}>${T("只用出賽隊員的投稿", "Playing teams’ submissions only")}</label>
 ${draft.event ? `<label><input type="checkbox" id="idleOnly" ${draft.idleOnly ? "checked" : ""}>${T("僅用休息隊伍投稿", "Resting team’s submissions only")}</label>` : ""}
 <label><input type="checkbox" id="randomise" ${draft.randomise ? "checked" : ""}>${T("隨機題序", "Shuffle questions")}</label><details id="catalogue"></details><div id="counts"></div>
 <div role="alert" id="topicsError"></div></fieldset>
 ${draft.event && draft.opponent ? T("每場由對手判定。", "Opponents judge each match.") : draft.event ? T("休息隊伍擔任裁判。", "The idle team referees each match.") : T("第一隊先淘汰主題並先答題。", "Side 1 vetoes first and answers first.")}
 </div>`;
  draft.names.forEach((n, i) => ($("side" + i).value = n));
  if (draft.event) {
    $("side2").value = draft.third;
    $("eventName").value = draft.eventName ?? "";
    draft.players.forEach((v, i) => ($("players" + i).value = v));
  }
  $("seconds").value = draft.seconds;
  catalogueView($("catalogue"), draft, T, validate);
  renderLobby($("lobby"), draft, teamNames(), T, render, validate);
  if (draft.lobby.length && draft.event)
    draft.players.forEach((_, i) => {
      const input = $("players" + i);
      input.disabled = true;
      input.value = roster(draft.lobby, i);
    });
  $("actions").innerHTML = btn(
    draft.event
      ? T("查看賽程", "View fixtures")
      : T("抽出三個主題", "Draw three topics"),
    draft.event ? "schedule" : "draw",
    "primary",
  );
  validate();
}
$("stage").addEventListener("input", ({ target }) => {
  if (!setup) return;
  if (target.id === "eventName") {
    draft.eventName = target.value;
    return;
  }
  if (target.closest("#options")) {
    draft[target.id] = target.checked;
    validate();
    return;
  }
  if (target.closest("#catalogue")) return;
  if (target.id === "idleOnly") {
    draft.idleOnly = target.checked;
    if (target.checked) draft.activeOnly = $("activeOnly").checked = false;
    validate();
    return;
  }
  if (target.closest("#lobby")) {
    validate();
    return;
  }
  if (target.id === "randomise") {
    draft.randomise = target.checked;
    return;
  }
  if (target.id === "activeOnly") {
    draft.activeOnly = target.checked;
    if (target.checked && $("idleOnly"))
      draft.idleOnly = $("idleOnly").checked = false;
    validate();
    return;
  }
  if (target.id === "opponent") draft.opponent = target.checked;
  else if (target.type === "checkbox") {
    const pack = packs[target.dataset.pack];
    if (target.checked) draft.eligible.add(pack);
    else draft.eligible.delete(pack);
  } else if (target.id === "seconds") draft.seconds = target.value;
  else if (target.id === "side2") draft.third = target.value;
  else if (target.id.startsWith("players"))
    draft.players[Number(target.id.slice(-1))] = target.value;
  else draft.names[Number(target.id.slice(-1))] = target.value;
  validate();
});

function clocks() {
  duel.time.forEach((ms, i) => {
    $("t" + i).textContent = (Math.ceil(ms / 100) / 10).toFixed(1);
    $("r" + i).style.strokeDasharray = (ms / duel.duration) * 100 + " 100";
  });
}
function side(i) {
  const active = duel.team === i;
  return `<div class="team ${(duel.phase === "review" ? !active : active) ? "" : "idle"}" style="--t:var(--${i ? "b" : "a"})">
 <div class="name">${i ? "◆" : "▲"} ${name(i)}</div>
 <div class="clock"><svg viewBox="0 0 110 110" fill="none" stroke="currentColor" stroke-width="4">
 <circle cx="55" cy="55" r="50" opacity=".15"/>
 <circle id="r${i}" cx="55" cy="55" r="50" pathLength="100" stroke-linecap="round"/></svg><b id="t${i}"></b></div>
 <div class="turn">${duel.phase === "review" ? (active ? T("已作答", "Answered") : T("請判定", "Please judge")) : active ? T("答題方", "Your turn") : T("等待中", "Waiting")}</div></div>`;
}
function showBoard() {
  const { teams, fixtures, results, current } = tournament;
  const title = current
    ? T("對戰賽程", "Fixtures")
    : T("最終戰績", "Final standings");
  const ranking = tournament.standings();
  const leaders = ranking.filter(
    (r) => r.points === ranking[0].points && r.margin === ranking[0].margin,
  );
  const label = (id) => `<bdi data-team="${id}"></bdi>`;
  $("stage").innerHTML = `<div class="board">
 <small>${draft.eventName ? literal(draft.eventName) + " · " : ""}${T("循環賽", "ROUND ROBIN")} · ${results.length} / ${fixtures.length}</small>
 <h1>${title}</h1>
 ${current ? "" : `<div class="champion">★ ${leaders.length > 1 ? T("並列冠軍", "Joint winners") : T("冠軍", "Champions")} · ${leaders.map((r) => label(r.id)).join(" / ")}</div>`}
 <div class="panels">
 <ol>${fixtures
   .map((match, i) => {
     const [a, b] = match.sides;
     const result = results[i];
     return `<li class="${match === current ? "up" : ""}">
 <small>${i + 1} · ${result ? literal(T(...result.topic)) : match === current ? T("下一場", "UP NEXT") : T("待賽", "LATER")}</small>
 <strong>${label(a)} × ${label(b)}</strong>
 ${result ? `${result.time.map((ms) => (ms / 1000).toFixed(2)).join(" / ")} s · ${result.winner === null ? T("平手", "Draw") : label(match.sides[result.winner]) + T(" 勝", " wins")}` : draft.opponent ? T("休息 · ", "Resting · ") + label(match.referee) : T("裁判 · ", "Referee · ") + label(match.referee)}</li>`;
   })
   .join("")}</ol>
 <table><caption>${T("各隊戰績", "Standings")}</caption>
 <thead><tr><th>${T("隊伍", "Team")}</th><th>${T("勝", "Won")}</th><th>${T("和", "Drew")}</th><th>${T("負", "Lost")}</th><th>${T("分", "Pts")}</th></tr></thead>
 <tbody>${tournament
   .standings()
   .map(
     ({ id, wins, draws, losses, points, margin }) =>
       `<tr><th>${label(id)}<span data-roster="${id}"></span></th><td>${wins}</td><td>${draws}</td><td>${losses}</td><td><b>${points}</b><span>${(margin / 1000).toFixed(2)}s</span></td></tr>`,
   )
   .join(
     "",
   )}</tbody></table></div><p>${T("勝 3 分，和 1 分。同分比較累計剩餘時間差。", "3 per win, 1 per draw. Ties use cumulative time difference.")}</p></div>`;
  document
    .querySelectorAll("[data-team]")
    .forEach((el) => (el.textContent = teams[el.dataset.team].name));
  document
    .querySelectorAll("[data-roster]")
    .forEach((el) => (el.textContent = teams[el.dataset.roster].players));
  $("actions").innerHTML = current
    ? btn(T("抽出三個主題", "Draw three topics"), "draw", "primary")
    : btn(T("分享戰績", "Share results"), "share") +
      btn(T("再戰", "Rematch"), "rematch", "primary") +
      btn(T("重新分隊", "Edit teams"), "setup") +
      btn(T("結束遊戲", "Finish"), "finish");
  bindText();
  $("status").textContent = title;
}
let home = true,
  practice = false;
let pending,
  storageFailed = false,
  started = false;
const initialDraft = { ...draft, eligible: new Set(packs) };
function save() {
  if (
    practice ||
    home ||
    typeof window === "undefined" ||
    pending ||
    !started ||
    storageFailed
  )
    return;
  try {
    localStorage.setItem(
      key,
      encode({ draft, en, setup, board, tournament, veto, duel }),
    );
  } catch {
    storageFailed = true;
    warn();
  }
}
function warn() {
  let notice = $("storage");
  if (!notice) {
    notice = document.createElement("div");
    notice.id = "storage";
    document.querySelector("header").after(notice);
  }
  notice.textContent = T(
    "無法在此瀏覽器儲存進度。",
    "Progress cannot be saved in this browser.",
  );
}
function render() {
  if (storageFailed) warn();
  if (connected && new URL(location.href).searchParams.has("room")) {
    actions.room();
    return;
  }
  if (pending) {
    document.documentElement.lang = en ? "en-GB" : "zh-Hant";
    $("tools").innerHTML = btn(en ? "繁中" : "EN", "toggleLanguage");
    $("stage").innerHTML =
      `<small>RALLY</small><h1>${T("繼續上次的遊戲？", "Resume your game?")}</h1>${T("進度只儲存在此瀏覽器。", "Progress is stored in this browser only.")}`;
    $("actions").innerHTML =
      btn(T("捨棄", "Discard"), "discard") +
      btn(T("繼續", "Resume"), "restore", "primary");
    return;
  }
  if (home) {
    document.documentElement.lang = en ? "en-GB" : "zh-Hant";
    $("tools").innerHTML =
      btn(T("玩法", "How to play"), "guide") +
      btn(en ? "繁中" : "EN", "toggleLanguage");
    $("stage").innerHTML = welcome(T, btn);
    if (connected)
      document
        .querySelector(".hero .row")
        .insertAdjacentHTML(
          "beforeend",
          btn(T("手機加入或主持", "Join or host"), "room"),
        );
    $("actions").innerHTML = "";
    $("status").textContent = "";
    return;
  }
  save();

  document.documentElement.lang = en ? "en-GB" : "zh-Hant";
  $("tools").innerHTML =
    (practice
      ? btn(T("首頁", "Home"), "home")
      : setup
        ? btn(T("國旗快玩", "Quick flags"), "flags") +
          btn(T("首頁", "Home"), "finish")
        : btn(T("設定", "Setup"), "setup") +
          (board ? "" : btn(T("重來", "Reset"), "reset"))) +
    btn(en ? "繁中" : "EN", "toggleLanguage");
  if (setup) return setupScreen();
  if (board) return showBoard();
  const { phase, questions, index, pack, winner, time } = duel;
  let h, f;
  if (veto) {
    h = `<small>${name(0)} · ${name(1)}</small><h1>${name(veto.turn)}${T("，請淘汰一個主題", ", veto one topic")}</h1>
 <div class="row">${veto.topics
   .map((p) => {
     const i = library(draft).indexOf(p);
     const owner = draft.lobby.find((player) => player.pack === p);
     return `<button class="pick" ${veto.remaining.has(p) ? "" : "disabled"} data-pack="${i}" data-action="veto"><span>${["⚑", "×", "Aa"][i] ?? "✦"}</span>${literal(T(...p[0]))}${owner ? `<small>${literal(owner.name + " · " + owner.id)}</small>` : ""}</button>`;
   })
   .join("")}</div>`;
    const sides = tournament?.current.sides ?? [0, 1];
    const line = sides
      .map(
        (id, i) =>
          name(i) +
          " " +
          literal(
            draft.lobby.length
              ? roster(draft.lobby, id)
              : draft.event
                ? draft.players[id]
                : "",
          ),
      )
      .join(" × ");
    h = `<div class="matchup">${line}</div>` + h;
    f = T(
      "雙方各淘汰一次，剩下的主題就是本場題目。",
      "One veto each. Play the remaining topic.",
    );
  } else if (phase === "end") {
    h = `<small>${T("對決結果", "DUEL RESULT")}</small><h1>${winner === null ? T("平手", "Draw") : name(winner) + T(" 獲勝", " wins")}</h1>
 ${time.map((ms, i) => name(i) + " " + (ms / 1000).toFixed(2) + T(" 秒", " s")).join(" / ")}`;
    h += `<div class="summary">${duel.stats.map((s, i) => `<p>${name(i)} · ${T("答對", "Correct")} ${Number(s.correct)} · ${T("跳過", "Pass")} ${Number(s.passes)} · ${T("答錯", "Incorrect")} ${Number(s.incorrect)}</p>`).join("")}</div>`;
    f = practice
      ? btn(T("建立遊戲", "Create a game"), "setup", "primary") +
        btn(T("首頁", "Home"), "home")
      : tournament
        ? btn(T("記錄賽果", "Record result"), "record", "primary")
        : btn(T("再玩一次", "Play again"), "reset", "primary");
  } else {
    const [clue, zh, english, translated, photo] = questions[index];
    h = `<small>${literal(T(...pack[0]).toUpperCase())} · ${index + 1} / ${questions.length}</small>
 <h1>${phase === "review" ? name(1 - duel.team) + T("，答案正確嗎？", ", was that correct?") : literal(T(...pack[1]))}</h1><article>${side(0)}
 <div class="card ${packs.includes(pack) ? "" : "written"}">${pack === packs[0] ? `<img alt="" src="${clue}.svg">` : photo ? `<img id="photo" alt="">` : literal(T(clue, translated ?? clue))}
 ${phase === "show" || phase === "review" ? `<div class="answer">${phase === "show" ? "✓ " : ""}${literal(T(zh, english ?? zh))}</div>` : ""}</div>${side(1)}</article>`;
    if (practice)
      h += `<p>${phase === "review" ? T("核對答案，再選答對或答錯。", "Check the answer, then choose Correct or Incorrect.") : T("大聲回答，再按揭曉。", "Answer aloud, then press Reveal.")}</p>`;
    if (phase === "ready" && !practice) {
      const judge = draft.opponent
        ? T(
            "由對手判定，作答後按揭曉。",
            "Opponent judges. Answer aloud, then reveal.",
          )
        : tournament
          ? T("裁判 · ", "Referee · ") +
            literal(tournament.teams[tournament.current.referee].name)
          : T("裁判按答對或跳過。", "Referee selects Correct or Pass.");
      h += `<div class="matchup">${name(0)}${T(" 先答 · ", " opens · ")}${judge}</div>`;
    }
    f =
      phase === "run"
        ? btn(T("暫停", "Pause"), "pause") +
          btn(T("跳過", "Pass") + " −" + penalty + "s", "pass") +
          (duel.opponent
            ? btn(T("揭曉答案", "Reveal"), "reveal", "primary")
            : btn("✓ " + T("答對", "Correct"), "correct", "primary"))
        : phase === "review"
          ? btn(T("答錯", "Incorrect") + " −" + penalty + "s", "reject") +
            btn(T("答對", "Correct"), "accept", "primary")
          : phase === "show"
            ? `<button disabled>✓ ${T("答對", "Correct")}</button>`
            : btn(
                phase === "paused"
                  ? T("繼續", "Resume")
                  : T("開始對決", "Start duel") + " →",
                "play",
                "primary",
              );
  }
  if (!veto && !practice && !tournament && phase === "end")
    f +=
      btn(T("分享", "Share"), "share") + btn(T("結束遊戲", "Finish"), "finish");
  if (!veto && duel.canUndo && ["paused", "review", "end"].includes(phase))
    $("tools").insertAdjacentHTML(
      "afterbegin",
      btn("↶ " + T("復原判定", "Undo decision"), "undo"),
    );
  if (veto && draft.lifelines) {
    const id = tournament?.current.sides[veto.turn] ?? veto.turn;
    if (replacements().length && !draft.redrawn?.includes(id))
      f += btn(T("換一題組", "Redraw last topic"), "redraw");
  }
  if (
    !veto &&
    phase === "ready" &&
    tournament &&
    draft.lifelines &&
    draft.lobby.length
  ) {
    const idle = tournament.current.referee;
    if (!draft.opponent && Object.keys(draft.loans ?? {}).length)
      h += `<p>${T("另一位隊員留任裁判。", "The other player stays on referee duty.")}</p>`;
    tournament.current.sides.forEach((id, i) => {
      const loan = draft.loans?.[id];
      if (loan) h += `<p>${name(i)} + ${literal(loan)}</p>`;
      else if (
        !draft.borrowed?.includes(id) &&
        (draft.opponent || !Object.keys(draft.loans ?? {}).length)
      ) {
        const available = draft.lobby
          .slice(idle * 2, idle * 2 + 2)
          .filter(
            (p) =>
              !Object.values(draft.loans ?? {}).includes(p.name + " #" + p.id),
          );
        h += `<p>${name(i)} · ${T("借用", "Borrow")} ${available.map((p) => `<button data-action="borrow" data-team="${id}" data-id="${p.id}">${literal(p.name + " #" + p.id)}</button>`).join(" ")}</p>`;
      }
    });
  }
  $("stage").innerHTML = h;
  if ($("photo")) {
    const data = questions[index][4];
    if (typeof data === "string" && data.startsWith("data:image/jpeg;base64,"))
      $("photo").src = data;
  }
  $("actions").innerHTML = f;
  bindText();
  document
    .querySelectorAll("[data-side]")
    .forEach((el) => (el.textContent = duel.names[el.dataset.side]));
  if (!veto && phase !== "end") clocks();
  $("status").textContent =
    veto || phase === "end" || phase === "review"
      ? $("stage").querySelector("h1").textContent
      : duel.names[duel.team] + T(" 答題", " to answer");
}

function judge(correct) {
  if (duel.phase !== "run") return;
  duel.judge(correct, performance.now());
  beep(correct ? 880 : 220);
  render();
  if (duel.phase === "show") {
    const current = duel;
    delay = setTimeout(() => {
      if (current !== duel || setup) return;
      current.finishReveal(performance.now());
      if (document.visibilityState === "hidden")
        current.pause(performance.now());
      render();
    }, revealMs);
  }
}
function replacements() {
  return eligible(draft, tournament?.current.sides ?? [0, 1]).filter(
    (p) => !veto.topics.includes(p),
  );
}
let countdownTimer, audio;
function beep(hz) {
  if (!draft.sound || !globalThis.AudioContext) return;
  audio ??= new AudioContext();
  const osc = audio.createOscillator(),
    gain = audio.createGain();
  osc.frequency.value = hz;
  gain.gain.value = 0.06;
  osc.connect(gain).connect(audio.destination);
  osc.start();
  osc.stop(audio.currentTime + 0.12);
}
function newSeries() {
  draft.loans = {};
  draft.redrawn = [];
  draft.borrowed = [];
}
const actions = {
  room() {
    openRoom(T, render);
  },
  undo() {
    clearTimeout(delay);
    duel.undo();
    render();
  },
  redraw() {
    const id = tournament?.current.sides[veto.turn] ?? veto.turn;
    const pool = replacements();
    if (!pool.length || draft.redrawn?.includes(id)) return;
    const old = [...veto.remaining].at(-1),
      fresh = pool[Math.floor(Math.random() * pool.length)];
    const next = createVeto(veto.topics.map((p) => (p === old ? fresh : p)));
    for (const p of veto.topics) if (!veto.remaining.has(p)) next.remove(p);
    veto = next;
    (draft.redrawn ??= []).push(id);
    render();
  },
  borrow(button) {
    const id = Number(button.dataset.team),
      player = draft.lobby.find((p) => p.id === Number(button.dataset.id));
    if (
      !confirm(
        T(
          "借用須經本人同意，另一位隊員負責裁判。",
          "Confirm the player agrees. Their teammate covers referee duties.",
        ),
      )
    )
      return;
    (draft.loans ??= {})[id] = player.name + " #" + player.id;
    (draft.borrowed ??= []).push(id);
    render();
  },
  async share(button) {
    const text = "Rally · " + $("stage").innerText;
    try {
      if (navigator.share) await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(text);
        button.textContent = T("已複製", "Copied");
      }
    } catch (e) {
      if (e.name !== "AbortError") prompt(T("複製戰績", "Copy results"), text);
    }
  },
  rematch() {
    newSeries();
    tournament = createEvent(tournament.teams, draft.returnLeg);
    render();
  },

  guide() {
    const help = $("help");
    help.hidden = !help.hidden;
    if (!help.hidden) help.scrollIntoView({ block: "center" });
  },
  finish() {
    if (
      !confirm(
        T(
          "結束並清除此遊戲與投稿？",
          "Finish and clear this game and its submissions?",
        ),
      )
    )
      return;
    started = false;
    setup = false;
    board = false;
    veto = null;
    tournament = null;
    home = true;
    duel = createDuel(packs[0]);
    actions.discard();
  },
  home() {
    clearTimeout(delay);
    practice = false;
    home = true;
    duel = createDuel(packs[0]);
    render();
  },
  practice() {
    home = false;
    practice = true;
    duel = createDuel(packs[1].slice(0, 5), { ...defaults, opponent: true });
    render();
  },
  restore() {
    home = false;
    ({ draft, setup, board, tournament, veto, duel } = pending);
    pending = null;
    started = true;
    render();
    if (setup && draft.lobby.length) $("lobby").open = true;
  },
  discard() {
    pending = null;
    started = false;
    draft = {
      ...initialDraft,
      lobby: [],
      extra: [],
      names: [...defaults.names],
      players: ["", "", ""],
      eligible: new Set(packs),
    };
    try {
      localStorage.removeItem(key);
    } catch {
      storageFailed = true;
    }
    render();
  },
  single() {
    draft.event = false;
    draft.idleOnly = false;
    render();
  },
  roundRobin() {
    draft.event = true;
    render();
  },
  schedule() {
    if (!validate()) return;
    newSeries();
    tournament = createEvent(
      teamNames().map((name, i) => ({
        name,
        players: draft.lobby.length
          ? roster(draft.lobby, i)
          : draft.players[i].trim(),
      })),
      draft.returnLeg,
    );
    setup = false;
    board = true;
    render();
  },
  record() {
    if (tournament.record(tournament.current, duel)) {
      board = true;
      render();
    }
  },
  toggleLanguage() {
    const details = Array.from(
      document.querySelectorAll(".setup details[id][open]"),
      (el) => el.id,
    );
    const open = $("lobby")?.open;
    const editors = Array.from(
      document.querySelectorAll(".editor"),
      (el) => el.open,
    );
    en = !en;
    render();
    if (open) $("lobby").open = true;
    for (const id of details) if ($(id)) $(id).open = true;
    document
      .querySelectorAll(".editor")
      .forEach((el, i) => (el.open = editors[i]));
  },
  setup() {
    home = false;
    practice = false;
    started = true;
    if (
      tournament &&
      (!board || tournament.results.length) &&
      !confirm(
        T("離開並清除本次賽果？", "Leave this event and clear its results?"),
      )
    )
      return;
    tournament = null;
    board = false;
    clearTimeout(delay);
    setup = true;
    render();
  },
  draw() {
    if (setup && !validate()) return;
    if (setup) newSeries();
    draft.loans = {};
    board = false;
    veto = createVeto(
      drawTopics(eligible(draft, tournament?.current.sides ?? [0, 1])),
    );
    setup = false;
    duel = configuredDuel(duel.pack);
    render();
  },
  veto(button) {
    const survivor = veto.remove(library(draft)[button.dataset.pack]);
    if (survivor) reset(survivor);
    else render();
  },
  flags() {
    if (
      draft.lobby.length &&
      !confirm(
        T(
          "清除玩家與投稿並開始國旗快玩？",
          "Clear the lobby and submitted topics for Quick flags?",
        ),
      )
    )
      return;
    home = false;
    draft.players = ["", "", ""];
    draft.third = "ORBIT";
    draft.activeOnly = false;
    draft.lobby = [];
    draft.opponent = false;
    draft.event = false;
    draft.idleOnly = false;
    draft.names = [...defaults.names];
    draft.seconds = String(defaults.seconds);
    draft.countdown = false;
    draft.lifelines = false;
    draft.randomise = false;
    draft.extra = [];
    draft.eligible = new Set(packs);
    reset(packs[0]);
  },
  reset() {
    if (veto) {
      veto = createVeto(veto.topics);
      render();
    } else reset();
  },
  play() {
    if (!practice) started = true;
    if (draft.countdown && duel.phase === "ready" && !practice) {
      let n = 3;
      $("tools").innerHTML = "";
      $("stage").innerHTML = '<h1 class="count">3</h1>';
      $("actions").innerHTML = btn(T("取消", "Cancel"), "cancelCount");
      beep(440);
      countdownTimer = setInterval(() => {
        if (document.visibilityState === "hidden") return actions.cancelCount();
        n--;
        beep(n ? 440 : 880);
        if (n) document.querySelector(".count").textContent = n;
        else {
          clearInterval(countdownTimer);
          duel.play(performance.now());
          render();
        }
      }, 1000);
      return;
    }
    duel.play(performance.now());
    render();
  },
  cancelCount() {
    clearInterval(countdownTimer);
    render();
  },
  pause() {
    duel.pause(performance.now());
    render();
  },
  reveal() {
    duel.reveal(performance.now());
    render();
  },
  accept() {
    duel.confirm(true, performance.now());
    render();
  },
  reject() {
    duel.confirm(false, performance.now());
    render();
  },
  correct: () => judge(true),
  pass: () => judge(false),
};
document.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (
    button &&
    !button.disabled &&
    !(
      event.detail > 1 &&
      ["pass", "reveal", "accept", "reject"].includes(button.dataset.action)
    )
  )
    actions[button.dataset.action]?.(button);
});
if (typeof window !== "undefined") {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      pending = decode(raw);
      en = pending.en;
    }
  } catch {
    try {
      localStorage.removeItem(key);
    } catch {
      storageFailed = true;
    }
  }
  window.addEventListener("pagehide", () => {
    if (!setup && !board) duel.tick(performance.now());
    save();
  });
  document.addEventListener("input", () => {
    if (setup) save();
  });
  setInterval(() => {
    if (!setup && !board && duel.phase === "run") save();
  }, 1000);
}
render();
setInterval(() => {
  if (setup || board || duel.phase !== "run") return;
  duel.tick(performance.now());
  if (duel.phase === "end") render();
  else clocks();
}, 40);
document.addEventListener("visibilitychange", () => {
  if (!setup && !board && document.hidden && duel.phase === "run")
    actions.pause();
});
