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
        "大聲回答，答對換隊，跳過扣三秒。",
        "Answer aloud. Correct switches sides. Pass costs 3 seconds.",
      ),
    ],
  ];
  return `<div class="welcome">
 <div class="hero"><div><small>▲　${T("派對問答", "PARTY TRIVIA")}　◆</small>
 <h1>${T("你的朋友。<br>你的主題。<br><em>與時間競賽。</em>", "Your friends.<br>Your topics.<br><em>Against the clock.</em>")}</h1>
 <p>${T("共用一個螢幕，挑戰彼此最拿手的題目。", "Gather around one screen and challenge friends on the things they love.")}</p>
 <div class="row">${btn(T("建立遊戲", "Create a game") + " →", "setup", "primary")}${btn(T("國旗快玩", "Quick duel"), "flags")}</div></div>
 <div class="sample"><div class="dial">45<span>.0</span></div><div class="ticket"><small>01 / 03　·　${T("試玩", "PRACTICE")}</small>
 <strong>7 × 8</strong>${btn(T("試玩三題", "Try three questions") + " →", "practice")}</div></div></div>
 <ol id="guide">${steps.map(([title, copy], i) => `<li><b>0${i + 1}</b><div><strong>${title}</strong><p>${copy}</p></div></li>`).join("")}</ol>
 <div hidden id="help" class="setup">
 <h2>${T("玩法", "How to play")}</h2>
 <p>${T("國旗快玩可立即開始。建立遊戲可設定隊名、時間，或讓四或六位玩家各自投稿再分隊。", "Try Quick duel for flags. Create a game to set clocks, name teams or pair up four or six friends after submitting topics.")}</p>
 <p>${T("先開口回答。由裁判按答對，或選擇對手判定模式，按揭曉後由對手確認。核對期間兩邊計時暫停。", "Say your answer first. A referee marks Correct, or choose Opponent judges and tap Reveal. Both clocks stop while the other team checks.")}</p>
 <p>${T("答對換隊。跳過或答錯扣三秒，繼續答題。時間耗盡即落敗，題目用完時剩餘時間較多者勝。", "Correct passes the turn. Pass or Incorrect costs three seconds and keeps the turn. Run out of time and you lose. When questions run out, most time left wins.")}</p>
 ${btn(T("開始試玩", "Start practice"), "practice", "primary")}
 </div></div>`;
}
