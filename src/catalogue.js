// Each pair can be played in either language. The first two entries in
// each pack remain the topic and the shared question prompt.
function pairs(title, prompt, data) {
  return [
    title,
    prompt,
    ...data.split(";").map((line) => {
      const [zh, en, answer, translation] = line.split("/");
      return [zh, answer, translation || answer, en];
    }),
  ];
}
export const catalogue = [
  pairs(
    ["首都", "Capitals"],
    ["首都是哪裡？", "Name the capital"],
    "法國/France/巴黎/Paris;日本/Japan/東京/Tokyo;泰國/Thailand/曼谷/Bangkok;澳洲/Australia/坎培拉/Canberra;加拿大/Canada/渥太華/Ottawa;埃及/Egypt/開羅/Cairo;意大利/Italy/羅馬/Rome;南韓/South Korea/首爾/Seoul;葡萄牙/Portugal/里斯本/Lisbon;希臘/Greece/雅典/Athens;肯亞/Kenya/奈洛比/Nairobi;印度/India/新德里/New Delhi",
  ),
  pairs(
    ["地標", "Landmarks"],
    ["位於哪個國家？", "Which country?"],
    "萬里長城/Great Wall/中國/China;大笨鐘/Big Ben/英國/UK;泰姬陵/Taj Mahal/印度/India;吳哥窟/Angkor Wat/柬埔寨/Cambodia;比薩斜塔/Leaning Tower of Pisa/意大利/Italy;聖家堂/Sagrada Família/西班牙/Spain;馬丘比丘/Machu Picchu/秘魯/Peru;富士山/Mount Fuji/日本/Japan;自由女神像/Statue of Liberty/美國/USA;艾菲爾鐵塔/Eiffel Tower/法國/France",
  ),
  pairs(
    ["化學元素", "Elements"],
    ["說出元素名稱", "Name the element"],
    "H/H/氫/Hydrogen;He/He/氦/Helium;K/K/鉀/Potassium;O/O/氧/Oxygen;Fe/Fe/鐵/Iron;Au/Au/金/Gold;Ag/Ag/銀/Silver;Cu/Cu/銅/Copper;Na/Na/鈉/Sodium;Zn/Zn/鋅/Zinc;C/C/碳/Carbon;N/N/氮/Nitrogen",
  ),
  pairs(
    ["太陽系", "Solar system"],
    ["是哪顆行星？", "Which planet?"],
    "紅色行星/The red planet/火星/Mars;最大行星/Largest planet/木星/Jupiter;離太陽最近/Closest to the Sun/水星/Mercury;表面最熱/Hottest surface/金星/Venus;人類的家園/Home of humanity/地球/Earth;以巨大光環聞名/Famous for its wide rings/土星/Saturn;距太陽最遠的行星/Furthest planet from the Sun/海王星/Neptune;第七顆行星/Seventh from the Sun/天王星/Uranus",
  ),
  pairs(
    ["運動", "Sports"],
    ["這是哪種運動？", "Name the sport"],
    "溫布頓錦標賽/Wimbledon singles/網球/Tennis;三分球與灌籃/Three-pointers and dunks/籃球/Basketball;自由人與扣球/Libero and spike/排球/Volleyball;小鳥球與老鷹球/Birdie and eagle/高爾夫球/Golf;全壘打與好球/Home runs and strikes/棒球/Baseball;羽毛球拍與球網/Shuttlecock and net/羽毛球/Badminton;冰球桿與冰鞋/Puck and skates/冰上曲棍球/Ice hockey;三柱門與投球手/Wickets and bowlers/板球/Cricket;自由式與蛙式/Freestyle and breaststroke/游泳/Swimming;黃色領騎衫與環法賽/Yellow jersey in the Tour de France/單車/Cycling",
  ),
  pairs(
    ["世界美食", "World food"],
    ["這道菜與哪個國家最相關？", "Which country is it associated with?"],
    "壽司/Sushi/日本/Japan;冬蔭功/Tom yum/泰國/Thailand;越南河粉/Phở/越南/Vietnam;墨西哥捲餅/Tacos/墨西哥/Mexico;意式燉飯/Risotto/意大利/Italy;西班牙海鮮飯/Paella/西班牙/Spain;韓式拌飯/Bibimbap/南韓/South Korea;法式燉菜/Ratatouille/法國/France;葡式蛋撻/Pastel de nata/葡萄牙/Portugal;德式酸菜豬腳/Schweinshaxe/德國/Germany",
  ),
  pairs(
    ["動物", "Animals"],
    ["猜猜我是誰", "Name the animal"],
    "最快的陸地動物/Fastest land animal/獵豹/Cheetah;最高的陸地動物/Tallest land animal/長頸鹿/Giraffe;最大的動物/Largest animal/藍鯨/Blue whale;黑白相間，愛吃竹子/Black and white bamboo lover/大熊貓/Giant panda;八條腕的頭足類/Cephalopod with eight arms/章魚/Octopus;唯一能主動飛行的哺乳類/Only mammals capable of powered flight/蝙蝠/Bats;帶袋跳躍的澳洲動物/Australian hopper with a pouch/袋鼠/Kangaroo;披著黑白條紋的馬科動物/Striped African equine/斑馬/Zebra",
  ),
  pairs(
    ["音樂", "Music"],
    ["說出樂器名稱", "Name the instrument"],
    "通常有 88 個黑白鍵/Usually 88 black and white keys/鋼琴/Piano;六弦，有琴格/Six strings and frets/結他/Guitar;四弦，放在下巴下用弓拉/Four strings, bowed under the chin/小提琴/Violin;有伸縮管的銅管樂器/Brass with a long slide/長號/Trombone;常用腳踏板敲擊的鼓/Drum struck with a foot pedal/大鼓/Bass drum;用風箱和琴鍵演奏/Bellows and piano keys/手風琴/Accordion;夏威夷四弦小結他/Small four-string Hawaiian instrument/烏克麗麗/Ukulele;三角形金屬打擊樂器/Triangular metal percussion/三角鐵/Triangle",
  ),
];
export function catalogueView(root, draft, T, validate) {
  root.innerHTML = `<summary>${T("題庫", "Question library")} · ${catalogue.length}</summary><input type="search" aria-label="${T("搜尋", "Search")}" placeholder="${T("搜尋主題", "Search topics")}"><div></div>`;
  const search = root.querySelector("input");
  function show() {
    const list = root.querySelector("div");
    list.replaceChildren();
    catalogue.forEach((pack, i) => {
      if (
        !pack[0]
          .join(" ")
          .toLowerCase()
          .includes(search.value.trim().toLowerCase())
      )
        return;
      const row = document.createElement("div");
      row.innerHTML = `<label><input type="checkbox">${T(...pack[0])} · ${pack.length - 2}</label><details><summary>${T("預覽", "Preview")}</summary></details>`;
      const box = row.querySelector("input");
      box.checked = draft.extra.includes(i);
      box.oninput = () => {
        draft.extra = box.checked
          ? [...draft.extra, i]
          : draft.extra.filter((x) => x !== i);
        validate();
      };
      for (const [zh, a, b, en] of pack.slice(2)) {
        const line = document.createElement("p");
        line.textContent = T(zh, en) + " → " + T(a, b);
        row.querySelector("details").append(line);
      }
      list.append(row);
    });
    if (!list.children.length)
      list.textContent = T("找不到主題", "No matching topics");
  }
  search.oninput = show;
  show();
}
