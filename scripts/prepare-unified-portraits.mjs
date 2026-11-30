import { createRequire } from "node:module";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const require = createRequire(import.meta.url);
const sharp = createRequire(require.resolve("next/package.json"))("sharp");
const root = resolve(import.meta.dirname, "..");
const directors = ["leon-gao", "andrew-hornby", "christ-flint"];
const allPeople = [...directors, "gareth-bibby", "romeo-ye", "ferris-jin", "flora-zhang", "belle-zhang", "dave-yang", "sam-cui", "quinten-li", "yuyan-zhu", "catherian-zhang", "barry-zhang"];
const directory = resolve(root, "public/team");

export async function prepareTeamPortraits(people = allPeople) {
  if (people.some(person => !allPeople.includes(person))) throw new Error("Unknown portrait name");
  for (const person of people) {
    const stem = person === "leon-gao" ? person : person + "-unified";
    const source = resolve(directory, stem + (person === "leon-gao" ? ".jpg" : ".png"));
    const widths = directors.includes(person) ? [240, 480, 960] : [240, 480, 960, 1254];
    for (const width of widths) {
      const output = await sharp(source).rotate().resize({ width, withoutEnlargement: true })
        .sharpen({ sigma: 0.7, m1: 0.35, m2: 1, x1: 2, y2: 6, y3: 8 })
        .webp({ quality: 90, smartSubsample: true })
        .toFile(resolve(directory, stem + "-" + width + ".webp"));
      if (output.width !== width) throw new Error("Source too small for " + stem + " at " + width);
    }
  }
  console.log(`Prepared responsive portraits for ${people.length} team members.`);
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  await prepareTeamPortraits(process.argv.length > 2 ? process.argv.slice(2) : undefined);
}
