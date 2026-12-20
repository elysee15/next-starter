import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";

const SHARED_DIRS = ["src/lib", "src/models", "src/hooks", "src/components"];
export const INDEX_PATH = "docs/agents/shared-index.md";

// shortcut: regex, not a TS parser; switch to the TS API if exports get missed
const EXPORT = /export (async )?(function|const|class|type|interface) (\w+)/g;

function sourceFiles(root: string, dir: string): string[] {
  const abs = join(root, dir);
  let entries;
  try {
    entries = readdirSync(abs, { recursive: true, withFileTypes: true });
  } catch {
    return []; // src/hooks and src/models are created at the first real need
  }
  return entries
    .filter((e) => e.isFile() && /\.tsx?$/.test(e.name) && !/\.(test|stories)\./.test(e.name))
    .map((e) => relative(root, join(e.parentPath, e.name)))
    .filter((p) => !p.startsWith("src/components/ui/"));
}

export function buildSharedIndex(root: string): string {
  const files = SHARED_DIRS.flatMap((dir) => sourceFiles(root, dir)).toSorted();
  const sections = files.flatMap((file) => {
    const names = [...readFileSync(join(root, file), "utf8").matchAll(EXPORT)].map((m) => m[3]);
    return names.length ? [`## ${file}\n\n${names.map((n) => `- \`${n}\``).join("\n")}\n`] : [];
  });
  return [
    "# Inventaire du code partagé",
    "",
    "Généré par `bun run map` : ne pas éditer. Vérifier ici avant d'écrire une fonction.",
    "",
    ...sections,
  ].join("\n");
}

if (import.meta.main) {
  writeFileSync(join(process.cwd(), INDEX_PATH), buildSharedIndex(process.cwd()));
}
