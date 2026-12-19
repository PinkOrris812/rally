import { packEditor } from "./topics.js";
export function shuffle(players, random = Math.random) {
  for (let i = players.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [players[i], players[j]] = [players[j], players[i]];
  }
}
export function roster(players, team) {
  return players
    .slice(team * 2, team * 2 + 2)
    .map((p) => p.name.trim() + " · " + p.id)
    .join(" / ");
}
export function ready(players, count) {
  return (
    !players.length ||
    (players.length === 2 * count && players.every((p) => p.name.trim()))
  );
}

export function renderLobby(root, draft, teams, T, refresh, validate) {
  const players = draft.lobby;
  const count = teams.length * 2;
  root.innerHTML = `<summary>${T("玩家、分隊與投稿", "Player lobby & topics")} · ${players.length} / ${count}</summary>
 <p>${T("每隊兩人。選擇位置互換。每人可新增一個主題，輸入答案時請其他玩家避開。", "Add two players per team. Choose a slot to swap. Each player can add one topic while the others look away.")}</p>
 <div class="slots"></div><div class="row"><button id="addPlayer">${T("新增玩家", "Add player")}</button>
 <button id="shuffle">${T("隨機分隊", "Shuffle teams")}</button></div>`;
  const redraw = () => {
    refresh();
    document.getElementById("lobby").open = true;
  };
  const add = root.querySelector("#addPlayer");
  add.disabled = players.length >= count;
  add.onclick = () => {
    players.push({ id: draft.nextId++, name: "" });
    redraw();
    document.querySelector("#lobby .slot:last-child > input").focus();
  };
  const mix = root.querySelector("#shuffle");
  mix.disabled = players.length !== count;
  mix.onclick = () => {
    shuffle(players);
    redraw();
  };
  players.forEach((player, i) => {
    const row = document.createElement("div");
    row.className = "slot";
    row.innerHTML = `<span></span><input maxlength="24"><select></select><button>×</button>`;
    row.querySelector("span").textContent = "#" + player.id;
    const input = row.querySelector("input");
    input.placeholder = T("玩家姓名", "Player name");
    input.setAttribute("aria-label", input.placeholder + " " + player.id);
    input.value = player.name;
    input.oninput = () => {
      player.name = input.value;
      validate();
    };
    const select = row.querySelector("select");
    select.setAttribute(
      "aria-label",
      T("交換位置", "Swap slot") + " " + player.id,
    );
    players.forEach((_, j) => {
      const option = document.createElement("option");
      option.textContent =
        (teams[Math.floor(j / 2)] || "—") + " · " + ((j % 2) + 1);
      select.append(option);
    });
    select.selectedIndex = i;
    select.onchange = () => {
      const j = select.selectedIndex;
      [players[i], players[j]] = [players[j], players[i]];
      redraw();
    };
    const remove = row.querySelector("button");
    remove.setAttribute(
      "aria-label",
      T("移除玩家", "Remove player") + " " + player.id,
    );
    remove.onclick = () => {
      if (
        (player.pack || player.edit) &&
        !confirm(
          T("同時移除玩家及主題？", "Remove this player and their topic?"),
        )
      )
        return;
      players.splice(i, 1);
      redraw();
    };
    row.append(packEditor(player, T, redraw));
    root.querySelector(".slots").append(row);
  });
}
