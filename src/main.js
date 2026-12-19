import { packs } from "./packs.js";

const $ = (id) => document.getElementById(id),
  T = (z, e) => (en ? e : z);
let en = false,
  state = "ready",
  team = 0,
  time = [45, 45],
  q = 0,
  pack = 0,
  out = [],
  last = 0,
  delay;
const btn = (a, f, c = "") =>
  '<button class="' + c + '" data-action="' + f + '">' + a + "</button>";
function reset(s = "ready") {
  clearTimeout(delay);
  state = s;
  time = [45, 45];
  team = q = 0;
  out = [];
  render();
}
function veto(i) {
  if (out.includes(i)) return;
  out.push(i);
  if (out.length === 2) {
    pack = 3 - out[0] - out[1];
    reset();
  } else render();
}
function tick() {
  if (state !== "run") return;
  let now = performance.now();
  time[team] = Math.max(0, time[team] - (now - last) / 1000);
  last = now;
  if (!time[team]) {
    state = "end";
    render();
  } else clocks();
}
function play() {
  last = performance.now();
  state = "run";
  render();
}
function pause() {
  tick();
  if (state === "run") {
    state = "paused";
    render();
  }
}
function next(correct) {
  tick();
  if (state !== "run") return;
  if (!correct) time[team] = Math.max(0, time[team] - 3);
  function advance() {
    q++;
    if (correct) team = 1 - team;
    if (!Math.min(...time) || q >= packs[pack].length - 2) {
      state = "end";
      render();
    } else play();
  }
  if (correct) {
    state = "show";
    render();
    delay = setTimeout(advance, 500);
  } else advance();
}
function clocks() {
  time.forEach((v, i) => {
    if ($("t" + i)) {
      $("t" + i).textContent = (Math.ceil(v * 10) / 10).toFixed(1);
      $("r" + i).style.strokeDasharray = (v / 45) * 100 + " 100";
    }
  });
}
function side(i) {
  return (
    '<div class="team ' +
    (team === i ? "" : "idle") +
    '" style="--t:var(--' +
    (i ? "b" : "a") +
    ')"><div class=name>' +
    (i ? "◆ NOVA" : "▲ ATLAS") +
    '</div><div class=clock><svg viewBox="0 0 110 110"><circle cx="55" cy="55" r="50" stroke="currentColor" fill="none" opacity=".15" stroke-width="4"/><circle id="r' +
    i +
    '" cx="55" cy="55" r="50" pathLength="100" stroke="currentColor" fill="none" stroke-width="' +
    4 +
    '" stroke-linecap="round"/></svg><b id="t' +
    i +
    '"></b></div><div class=turn>' +
    (team === i ? T("答題方", "Your turn") : T("等待中", "Waiting")) +
    "</div></div>"
  );
}
function render() {
  document.documentElement.lang = en ? "en" : "zh-Hant";
  $("tools").innerHTML =
    btn(T("選題", "Topics"), "reset('pick')") +
    btn(T("重來", "Reset"), "reset()") +
    btn(en ? "繁中" : "EN", "toggleLanguage");
  let p = packs[pack],
    x = p[q + 2],
    name = team ? "NOVA" : "ATLAS",
    h = "",
    f = "";
  if (state === "pick") {
    h =
      "<small>01 / 03 · VETO</small><h1>" +
      (out.length ? "NOVA" : "ATLAS") +
      T("，請淘汰一個主題", ", veto one topic") +
      "</h1><div class=row>" +
      packs
        .map(
          (a, i) =>
            "<button class=pick " +
            (out.includes(i) ? "disabled" : "") +
            ' data-action="veto(' +
            i +
            ')"><span>' +
            ["⚑", "×", "Aa"][i] +
            "</span>" +
            T(...a[0]) +
            "</button>",
        )
        .join("") +
      "</div>";
    f = T(
      "雙方各淘汰一次，剩下的主題就是本場題目。",
      "One veto each. Play the remaining topic.",
    );
  } else if (state === "end") {
    h =
      "<small>RESULT</small><h1>" +
      (time[0] === time[1]
        ? T("平手", "Draw")
        : (time[0] > time[1] ? "ATLAS" : "NOVA") + T(" 獲勝", " wins")) +
      "</h1>ATLAS　" +
      time[0].toFixed(2) +
      " s　 /　 NOVA　" +
      time[1].toFixed(2) +
      " s";
    f =
      btn(T("再玩一次", "Play again"), "reset()", "primary") +
      btn(T("重新選題", "Topics"), "reset('pick')");
  } else {
    h =
      "<small>" +
      T(...p[0]).toUpperCase() +
      "　 /　 0" +
      (q + 1) +
      " OF 08</small><h1>" +
      T(...p[1]) +
      "</h1><article>" +
      side(0) +
      "<div class=card>" +
      (pack ? x[0] : '<img alt="" src="' + x[0] + '.svg">') +
      (state === "show"
        ? "<div class=answer>✓ " + ((en && x[2]) || x[1]) + "</div>"
        : "") +
      "</div>" +
      side(1) +
      "</article>";
    f =
      state === "run"
        ? btn(T("暫停", "Pause"), "pause()") +
          btn(T("跳過", "Pass") + " −3s", "next(false)") +
          btn("✓ " + T("答對", "Correct"), "next(true)", "primary")
        : state === "show"
          ? "<button disabled>✓ " + T("答對", "Correct") + "</button>"
          : btn(
              state === "paused"
                ? T("繼續", "Resume")
                : T("開始對決", "Start duel") + "　→",
              "play()",
              "primary",
            );
  }
  $("stage").innerHTML = h;
  $("actions").innerHTML = f;
  clocks();
}
const actions = {
  toggleLanguage: () => {
    en = !en;
    render();
  },
  "reset()": () => reset(),
  "reset('pick')": () => reset("pick"),
  "next(true)": () => next(true),
  "next(false)": () => next(false),
  "pause()": pause,
  "play()": play,
};
packs.forEach((_, i) => (actions["veto(" + i + ")"] = () => veto(i)));
document.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (button && !button.disabled) actions[button.dataset.action]?.();
});
render();
setInterval(tick, 40);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause();
});
