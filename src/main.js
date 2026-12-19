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
const draft = {
  names: [...defaults.names],
  seconds: String(defaults.seconds),
  eligible: new Set(packs),
};
const T = (zh, english) => (en ? english : zh);
const btn = (label, action, cls = "") =>
  `<button class="${cls}" data-action="${action}">${label}</button>`;
const name = (i) => `<bdi data-side="${i}"></bdi>`;

function configuredDuel(pack) {
  return createDuel(pack, {
    names: draft.names.map((n) => n.trim()),
    seconds: Number(draft.seconds),
  });
}
function reset(pack = duel.pack) {
  clearTimeout(delay);
  setup = false;
  veto = null;
  duel = configuredDuel(pack);
  render();
}

function validate() {
  const enough = draft.eligible.size >= 3;
  $("topicsError").textContent = enough
    ? ""
    : T(
        "請至少選擇三個不同的主題才能抽題。",
        "Select at least three different topics to draw.",
      );
  const valid =
    draft.names.every((n) => n.trim()) && $("seconds").checkValidity();
  $("fieldsError").textContent = valid
    ? ""
    : T(
        "請填寫雙方名稱，時間須為 1 至 999 的整數。",
        "Enter both names and a whole number from 1 to 999 seconds.",
      );
  $("actions").querySelector("button").disabled = !valid || !enough;
  return valid && enough;
}
function setupScreen() {
  $("stage").innerHTML = `<div class="setup">
 <h1>${T("對決設定", "Duel setup")}</h1>
 <div class="fields">${draft.names.map((_, i) => `<label>${i ? "◆" : "▲"} ${T("隊名", "Side")} ${i + 1}<input required maxlength="32" id="side${i}"></label>`).join("")}
 <label>${T("每方秒數", "Seconds per side")}<input type="number" required min="1" max="999" id="seconds"></label></div>
 <div role="alert" id="fieldsError"></div>
 <fieldset><legend>${T("可抽選的主題", "Eligible topics")}</legend>
 ${packs.map((pack, i) => `<label><input type="checkbox" data-pack="${i}" ${draft.eligible.has(pack) ? "checked" : ""}> ${T(...pack[0])}</label>`).join("")}
 <div role="alert" id="topicsError"></div></fieldset>
 ${T("第一隊先淘汰主題並先答題。", "Side 1 vetoes first and answers first.")}
 </div>`;
  draft.names.forEach((n, i) => ($("side" + i).value = n));
  $("seconds").value = draft.seconds;
  $("actions").innerHTML = btn(
    T("抽出三個主題", "Draw three topics"),
    "draw",
    "primary",
  );
  validate();
}
$("stage").addEventListener("input", ({ target }) => {
  if (!setup) return;
  if (target.type === "checkbox") {
    const pack = packs[target.dataset.pack];
    if (target.checked) draft.eligible.add(pack);
    else draft.eligible.delete(pack);
  } else if (target.id === "seconds") draft.seconds = target.value;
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
  return `<div class="team ${active ? "" : "idle"}" style="--t:var(--${i ? "b" : "a"})">
 <div class="name">${i ? "◆" : "▲"} ${name(i)}</div>
 <div class="clock"><svg viewBox="0 0 110 110" fill="none" stroke="currentColor" stroke-width="4">
 <circle cx="55" cy="55" r="50" opacity=".15"/>
 <circle id="r${i}" cx="55" cy="55" r="50" pathLength="100" stroke-linecap="round"/></svg><b id="t${i}"></b></div>
 <div class="turn">${active ? T("答題方", "Your turn") : T("等待中", "Waiting")}</div></div>`;
}
function render() {
  document.documentElement.lang = en ? "en-GB" : "zh-Hant";
  $("tools").innerHTML =
    (setup
      ? btn(T("國旗快玩", "Quick flags"), "flags")
      : btn(T("設定", "Setup"), "setup") + btn(T("重來", "Reset"), "reset")) +
    btn(en ? "繁中" : "EN", "toggleLanguage");
  if (setup) return setupScreen();
  const { phase, questions, index, pack, winner, time } = duel;
  let h, f;
  if (veto) {
    h = `<small>${name(0)} · ${name(1)}</small><h1>${name(veto.turn)}${T("，請淘汰一個主題", ", veto one topic")}</h1>
 <div class="row">${veto.topics
   .map((p) => {
     const i = packs.indexOf(p);
     return `<button class="pick" ${veto.remaining.has(p) ? "" : "disabled"} data-pack="${i}" data-action="veto"><span>${["⚑", "×", "Aa"][i] ?? "?"}</span>${T(...p[0])}</button>`;
   })
   .join("")}</div>`;
    f = T(
      "雙方各淘汰一次，剩下的主題就是本場題目。",
      "One veto each. Play the remaining topic.",
    );
  } else if (phase === "end") {
    h = `<small>${T("對決結果", "DUEL RESULT")}</small><h1>${winner === null ? T("平手", "Draw") : name(winner) + T(" 獲勝", " wins")}</h1>
 ${time.map((ms, i) => name(i) + " " + (ms / 1000).toFixed(2) + T(" 秒", " s")).join(" / ")}`;
    f = btn(T("再玩一次", "Play again"), "reset", "primary");
  } else {
    const [clue, zh, english] = questions[index];
    h = `<small>${T(...pack[0]).toUpperCase()} · ${index + 1} / ${questions.length}</small>
 <h1>${T(...pack[1])}</h1><article>${side(0)}
 <div class="card">${pack === packs[0] ? `<img alt="" src="${clue}.svg">` : clue}
 ${phase === "show" ? `<div class="answer">✓ ${T(zh, english ?? zh)}</div>` : ""}</div>${side(1)}</article>`;
    f =
      phase === "run"
        ? btn(T("暫停", "Pause"), "pause") +
          btn(T("跳過", "Pass") + " −" + penalty + "s", "pass") +
          btn("✓ " + T("答對", "Correct"), "correct", "primary")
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
  $("stage").innerHTML = h;
  $("actions").innerHTML = f;
  document
    .querySelectorAll("[data-side]")
    .forEach((el) => (el.textContent = duel.names[el.dataset.side]));
  if (!veto && phase !== "end") clocks();
  $("status").textContent =
    veto || phase === "end"
      ? $("stage").querySelector("h1").textContent
      : duel.names[duel.team] + T(" 答題", " to answer");
}

function judge(correct) {
  if (duel.phase !== "run") return;
  duel.judge(correct, performance.now());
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
const actions = {
  toggleLanguage() {
    en = !en;
    render();
  },
  setup() {
    clearTimeout(delay);
    setup = true;
    render();
  },
  draw() {
    if (!validate()) return;
    veto = createVeto(drawTopics(draft.eligible));
    setup = false;
    duel = configuredDuel(duel.pack);
    render();
  },
  veto(button) {
    const survivor = veto.remove(packs[button.dataset.pack]);
    if (survivor) reset(survivor);
    else render();
  },
  flags() {
    draft.names = [...defaults.names];
    draft.seconds = String(defaults.seconds);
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
    duel.play(performance.now());
    render();
  },
  pause() {
    duel.pause(performance.now());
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
    !(event.detail > 1 && button.dataset.action === "pass")
  )
    actions[button.dataset.action]?.(button);
});
render();
setInterval(() => {
  if (setup || duel.phase !== "run") return;
  duel.tick(performance.now());
  if (duel.phase === "end") render();
  else clocks();
}, 40);
document.addEventListener("visibilitychange", () => {
  if (!setup && document.hidden && duel.phase === "run") actions.pause();
});
