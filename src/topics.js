export function parsePack(title, lines) {
  const label = title.trim();
  const rows = lines
    .trim()
    .split("\n")
    .map((line) => line.split("|").map((x) => x.trim()));
  if (
    !label ||
    rows.some((row) => row.length !== 2 || row.some((v) => !v || v.length > 80))
  )
    return null;
  return [[label, label], ["請回答", "Answer aloud"], ...rows];
}

export function eligible(draft, sides) {
  const pool = [...draft.eligible];
  draft.lobby.forEach((player, i) => {
    if (player.pack && (!draft.activeOnly || sides.includes(Math.floor(i / 2))))
      pool.push(player.pack);
  });
  return pool;
}

export function packEditor(player, T, redraw) {
  const editor = document.createElement("details");
  editor.className = "editor";
  editor.innerHTML = `<summary></summary><label>${T("主題名稱", "Topic title")}<input maxlength="32"></label>
 <label>${T("每行一題：題目 | 答案", "One per line · Clue | Answer")}<textarea rows="4" placeholder="7 × 8 | 56"></textarea></label>
 <div role="alert"></div>
 <button class="primary">${T("儲存主題", "Save topic")}</button>
 <button>${T("移除主題", "Remove topic")}</button>`;
  const summary = editor.querySelector("summary");
  summary.textContent = player.pack
    ? player.pack[0][0] + " · " + (player.pack.length - 2)
    : T("新增主題", "Add topic");
  const title = editor.querySelector("input"),
    lines = editor.querySelector("textarea");
  title.value = player.edit?.title ?? player.pack?.[0][0] ?? "";
  lines.value =
    player.edit?.lines ??
    player.pack
      ?.slice(2)
      .map((row) => row.join(" | "))
      .join("\n") ??
    "";
  editor.oninput = () => {
    player.edit = { title: title.value, lines: lines.value };
  };
  const [save, remove] = editor.querySelectorAll("button");
  save.onclick = () => {
    const pack = parsePack(title.value, lines.value);
    if (!pack) {
      editor.querySelector("[role=alert]").textContent = T(
        "請輸入名稱及每行一組題目 | 答案，每欄最多 80 字。",
        "Enter a title and one clue | answer per line, up to 80 characters each.",
      );
      return;
    }
    player.pack = pack;
    delete player.edit;
    redraw();
  };
  remove.onclick = () => {
    if (player.pack && !confirm(T("移除此主題？", "Remove this topic?")))
      return;
    delete player.pack;
    delete player.edit;
    redraw();
  };
  return editor;
}
