import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { buildSharedIndex, INDEX_PATH } from "./map-shared";

type Doc = { path: string; content: string };

const PATH = /^[@\w.\-/[\]()]+\.(ts|tsx|md|json|pkl|yml|css)$/;
const BUN_SCRIPT = /^bun (run )?([a-z][\w:-]*)(?![\w./-])/;
const BUN_BUILTINS = new Set(
  "add audit build create exec info init install link outdated patch pm publish remove repl run test update upgrade why x".split(
    " ",
  ),
);

export function findBrokenRefs(docs: Doc[], exists: (p: string) => boolean, scripts: string[]) {
  const problems: string[] = [];
  for (const { path, content } of docs) {
    for (const [, ref = ""] of content.matchAll(/`([^`\n]+)`/g)) {
      if (ref.includes("*") || ref.includes("<")) continue;
      const bun = BUN_SCRIPT.exec(ref);
      if (bun) {
        const [, run, name = ""] = bun;
        if (!scripts.includes(name) && (run || !BUN_BUILTINS.has(name))) {
          problems.push(`${path}: unknown script \`${name}\``);
        }
      } else if (PATH.test(ref) || (ref.endsWith("/") && !ref.includes(" "))) {
        if (!exists(ref.replace(/^@\//, "src/"))) problems.push(`${path}: missing path \`${ref}\``);
      }
    }
  }
  return problems;
}

if (import.meta.main) {
  const root = process.cwd();
  const agentDocs = ["recipes", "reference"].flatMap((dir) =>
    readdirSync(join(root, "docs/agents", dir))
      .filter((f) => f.endsWith(".md"))
      .map((f) => `docs/agents/${dir}/${f}`),
  );
  const docs = ["AGENTS.md", ...agentDocs].map((path) => ({
    path,
    content: readFileSync(join(root, path), "utf8"),
  }));
  const scripts = Object.keys(JSON.parse(readFileSync(join(root, "package.json"), "utf8")).scripts);
  const problems = findBrokenRefs(docs, (p) => existsSync(join(root, p)), scripts);
  const indexPath = join(root, INDEX_PATH);
  if (!existsSync(indexPath) || readFileSync(indexPath, "utf8") !== buildSharedIndex(root)) {
    problems.push(`${INDEX_PATH} is stale: run \`bun run map\``);
  }
  for (const problem of problems) process.stderr.write(`${problem}\n`);
  process.exit(problems.length ? 1 : 0);
}
