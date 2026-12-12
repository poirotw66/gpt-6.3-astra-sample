import { build } from "esbuild";
import fs from "node:fs";
const result = await build({
  entryPoints: ["src/main.ts"],
  bundle: true,
  write: false,
  minify: true,
  legalComments: "inline",
  target: "es2022",
  define: { TEST_BUILD: JSON.stringify(!!process.env.TEST_BUILD) },
});
const data = Object.fromEntries(
  fs
    .readdirSync("assets")
    .filter((n) => n.endsWith(".jpg"))
    .map((n) => [
      n.split(".")[0],
      "data:image/jpeg;base64," +
        fs.readFileSync("assets/" + n).toString("base64"),
    ]),
);
const doc = fs
  .readFileSync("src/page.html", "utf8")
  .replace("/*css*/", () => fs.readFileSync("src/style.css", "utf8"))
  .replace(
    "/*js*/",
    () =>
      "const atlas=" +
      JSON.stringify(data) +
      ";" +
      result.outputFiles[0].text.replaceAll("</script", "<\\/script"),
  );
fs.writeFileSync(
  "Afterglow.html",
  doc +
    "\n<!--" +
    fs.readFileSync("node_modules/three/LICENSE", "utf8") +
    "-->",
);
