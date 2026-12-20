import { catalogue } from "./catalogue.js";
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
  if (new Set(rows.map((row) => row[0].toLowerCase())).size !== rows.length)
    return null;
  return [[label, label], ["請回答", "Answer aloud"], ...rows];
}

export function eligible(draft, sides) {
  const pool = [
    ...draft.eligible,
    ...(draft.extra ?? []).map((i) => catalogue[i]),
  ];
  draft.lobby.forEach((player, i) => {
    if (
      player.pack &&
      (draft.idleOnly
        ? !sides.includes(Math.floor(i / 2))
        : !draft.activeOnly || sides.includes(Math.floor(i / 2)))
    )
      pool.push(player.pack);
  });
  return pool;
}

export function packEditor(player, T, redraw) {
  const editor = document.createElement("details");
  editor.className = "editor";
  editor.innerHTML = `<summary></summary><label>${T("主題名稱", "Topic title")}<input maxlength="32"></label>
 <label>${T("每行一題：題目 | 答案", "One per line · Clue | Answer")}<textarea rows="4" placeholder="7 × 8 | 56"></textarea></label>
 <label>CSV · ${T("題目、答案兩欄", "Clue, answer (two columns)")}<input type="file" accept=".csv"></label>
 <label>${T("第一題圖片（選填）", "First clue image (optional)")}<input type="file" accept="image/png,image/jpeg,image/webp"></label>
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
  const [csv, image] = editor.querySelectorAll("input[type=file]");
  const error = editor.querySelector("[role=alert]");
  let photo = player.edit?.photo ?? player.pack?.[2]?.[4];
  csv.onchange = async () => {
    const file = csv.files[0];
    if (!file) return;
    try {
      if (file.size > 100000) throw Error();
      const value = csvRows(await file.text());
      lines.value = value;
      lines.dispatchEvent(new Event("input", { bubbles: true }));
    } catch {
      error.textContent = T(
        "請選擇兩欄的 CSV 檔（100 KB 以下）。",
        "Choose a two-column CSV under 100 KB.",
      );
    }
  };
  image.onchange = async () => {
    const file = image.files[0];
    if (!file) return;
    save.disabled = true;
    try {
      if (file.size > 3000000) throw Error();
      const bitmap = await createImageBitmap(file);
      const canvas = document.createElement("canvas"),
        ratio = Math.min(1, 640 / Math.max(bitmap.width, bitmap.height));
      canvas.width = bitmap.width * ratio;
      canvas.height = bitmap.height * ratio;
      canvas
        .getContext("2d")
        .drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();
      photo = canvas.toDataURL("image/jpeg", 0.8);
      lines.dispatchEvent(new Event("input", { bubbles: true }));
      error.textContent = T("圖片已就緒", "Image ready");
    } catch {
      error.textContent = T(
        "圖片無效或超過 3 MB",
        "Invalid image or over 3 MB",
      );
    } finally {
      save.disabled = false;
    }
  };
  editor.oninput = () => {
    player.edit = { title: title.value, lines: lines.value, photo };
  };
  const [save, remove] = editor.querySelectorAll("button");
  save.onclick = () => {
    const pack = parsePack(title.value, lines.value);
    if (!pack) {
      editor.querySelector("[role=alert]").textContent = T(
        "請輸入名稱及每行一組不重複的題目 | 答案，每欄最多 80 字。",
        "Enter a title and one unique clue | answer per line, up to 80 characters each.",
      );
      return;
    }
    if (photo) pack[2][4] = photo;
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

export function csvRows(text) {
  const rows = text
    .trim()
    .split(/\r?\n/)
    .map((line) => {
      const fields = [];
      let cell = "",
        quoted = false;
      for (let i = 0; i < line.length; i++) {
        const c = line[i];
        if (c === '"') {
          if (quoted && line[i + 1] === '"') {
            cell += '"';
            i++;
          } else quoted = !quoted;
        } else if (!quoted && c === ",") {
          fields.push(cell);
          cell = "";
        } else cell += c;
      }
      fields.push(cell);
      if (quoted || fields.length !== 2 || fields.some((f) => f.includes("|")))
        throw Error("Invalid row");
      return fields.join(" | ");
    });
  if (/^clue\s*\|\s*answer$/i.test(rows[0])) rows.shift();
  return rows.join("\n");
}
