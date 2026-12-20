// Regenerate with node scripts/seed-library.js after adding curated topics.
import { writeFileSync } from "node:fs";
import { catalogue } from "../src/catalogue.js";
const rows = catalogue.flatMap(([title, prompt, ...cards], id) =>
  [0, 1].map((lang) => {
    const items = cards.map(([zh, a, b, en]) => [
      prompt[lang] + " · " + (lang ? en : zh),
      lang ? b : a,
    ]);
    const quote = (value) => "'" + value.replaceAll("'", "''") + "'";
    return `(${id},${lang},${quote(title[lang])},${quote(JSON.stringify(items))}::jsonb)`;
  }),
);
writeFileSync(
  "supabase/seed.sql",
  `-- Generated from src/catalogue.js
insert into rally_private.library (id,lang,title,cards) values
${rows.join(",\n")}
on conflict(id,lang) do update set title=excluded.title,cards=excluded.cards;
`,
);
