export const packs = [
  [
    ["國旗", "Flags"],
    ["這是哪一國的國旗？", "Name the country"],
    ..."br 巴西 Brazil,jp 日本 Japan,ca 加拿大 Canada,kr 南韓 Korea,fr 法國 France,gb 英國 UK,it 義大利 Italy,au 澳洲 Australia"
      .split(",")
      .map((x) => x.split(" ")),
  ],
  [
    ["心算", "Maths"],
    ["答案是多少？", "Solve it"],
    ...["7×8", "36÷4", "9+18", "90−37", "13×3", "16+25", "63÷7", "6×12"].map(
      (x, i) => [x, [56, 9, 27, 53, 39, 41, 9, 72][i]],
    ),
  ],
  [
    ["英文單字", "Words"],
    ["補完這個英文單字", "Complete the word"],
    ...[
      "APP_E APPLE",
      "TI_ER TIGER",
      "CLO_D CLOUD",
      "HO_SE HOUSE",
      "WAT_R WATER",
      "BRE_D BREAD",
      "PIA_O PIANO",
      "_CEAN OCEAN",
    ].map((x) => x.split(" ")),
  ],
];
