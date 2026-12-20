export function welcome(T, btn) {
  const steps = [
    [
      T("組隊", "Team up"),
      T("兩隊對決或三隊循環賽。", "Play a duel or a three-team round robin."),
    ],
    [
      T("淘汰主題", "Veto a topic"),
      T(
        "抽三選一，每隊淘汰一個。",
        "Draw three topics. Each team strikes one.",
      ),
    ],
    [
      T("搶時間", "Beat the clock"),
      T(
        "題目答完時，剩餘時間較多的一隊勝出。",
        "When the questions run out, the team with more time left wins.",
      ),
    ],
  ];
  return `<div class="welcome">
 <div class="hero"><div><small>▲　${T("派對問答", "PARTY TRIVIA")}　◆</small>
 <h1>${T("兩隊輪流答，<br><em>時間先用完<br>就輸了！</em>", "Take turns.<br>Answer fast.<br><em>Beat the clock.</em>")}</h1>
 <p>${T("大聲說出答案。答對就換對方倒數，跳過扣 3 秒。", "Answer correctly to start the other team’s clock. Pass and lose 3 seconds.")}</p>
 <div class="row">${btn(T("共用螢幕", "Shared screen") + " →", "setup", "primary")}${btn(T("國旗快玩", "Quick flags"), "flags")}</div></div>
 <div class="sample"><div class="dial">45<span>.0</span></div><div class="ticket"><small>01 / 03　·　${T("試玩", "PRACTICE")}</small>
 <strong>7 × 8</strong>${btn(T("試玩三題", "Try three questions") + " →", "practice")}</div></div></div>
 <ol id="guide">${steps.map(([title, copy], i) => `<li><b>0${i + 1}</b><div><strong>${title}</strong><p>${copy}</p></div></li>`).join("")}</ol>
 <div hidden id="help" class="setup">
 <h2>${T("玩法", "How to play")}</h2>
 <p>${T("國旗快玩可立即開始。選「共用螢幕」可設定隊名、時間，或讓四或六位玩家各自投稿再分隊。", "Try Quick flags for flags. Choose Shared screen to set clocks, name teams or pair up four or six friends after submitting topics.")}</p>
 <p>${T("先開口回答。由裁判按答對，或選擇對手判定模式，按揭曉後由對手確認。核對期間兩邊計時暫停。", "Say your answer first. A referee marks Correct, or choose Opponent judges and tap Reveal. Both clocks stop while the other team checks.")}</p>
 <p>${T("答對換隊。跳過或答錯扣三秒，繼續答題。時間耗盡即落敗，題目用完時剩餘時間較多者勝。", "Correct passes the turn. Pass or Incorrect costs three seconds and keeps the turn. Run out of time and you lose. When questions run out, most time left wins.")}</p>
 ${btn(T("開始試玩", "Start practice"), "practice", "primary")}
 </div></div>`;
}
