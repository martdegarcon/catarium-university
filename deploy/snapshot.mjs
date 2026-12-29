import { createHash } from "node:crypto";
import {
  copyFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative } from "node:path";
import assert from "node:assert/strict";

// Allowlist the application, installer, checks and reader-facing guides.
// A running editor can change the working directory while we copy it.
const roots = [
  "app",
  "components",
  "hooks",
  "lib",
  "processes",
  "public",
  "stores",
  "types",
  "db/catarium",
  "docs",
  ".env.example",
  ".gitignore",
  ".dockerignore",
  ".npmrc",
  ".prettierrc",
  "Dockerfile",
  "README.md",
  "components.json",
  "eslint.config.mjs",
  "instrumentation.ts",
  "next.config.ts",
  "package.json",
  "pnpm-lock.yaml",
  "postcss.config.mjs",
  "proxy.ts",
  "tsconfig.json",
  "output/pdf/catarium-developer-guide.pdf",
  "output/pdf/catarium-teacher-guide.pdf",
];
const allowed = {
  db: /^(?!013_|014_)(?:\d{3}_[a-z_]+\.sql|app-grants\.sql|[a-z-]+\.mjs|course-pilot\.json|scenarios\.txt)$/,
  deploy:
    /^(?:[a-z-]+\.mjs|(?:release|backup)\.sh|catarium@?\.service|production\.env\.example|nginx\.conf|README\.md|teaching\.json\.gz)$/,
  scripts: /^(?:check-(?!local)[a-z-]+\.(?:mjs|ts|py)|demo-semester\.mjs)$/,
};
function list() {
  const paths = [];
  function visit(path) {
    const stat = lstatSync(path);
    if (stat.isDirectory()) {
      for (const part of readdirSync(path)) {
        if (part.startsWith(".") || part === "__pycache__") continue;
        visit(join(path, part));
      }
    } else {
      assert(
        stat.isFile() &&
          !/\.(?:env|key|pem|dump|token|log|bak|zip|pyc)$/i.test(path),
        path,
      );
      paths.push(path);
    }
  }
  for (const path of roots) visit(path);
  for (const [dir, pattern] of Object.entries(allowed))
    for (const file of readdirSync(dir))
      if (pattern.test(file)) visit(join(dir, file));
  if (existsSync("utils")) visit("utils");
  return paths.sort();
}
function inspect(path, dir = ".") {
  const data = readFileSync(join(dir, path));
  const binary =
    data.includes(0) || /\.(?:gz|pdf|png|webp|jpg|ico)$/.test(path);
  if (!binary) {
    const source = data.toString("utf8");
    assert(
      !/(?:-----BE[G]IN [^\n]*PRIVATE KEY|gh[pousr]_[a-zA-Z\d]{32,}|github_pat_\w{40,}|postgres(?:ql)?:\/\/[^: /\n]+:(?!CHANGE_ME@)[^\s/$]{8,}@|^(?:NEXTAUTH_SECRET|SMTP_PASSWORD)=\S+)/m.test(
        source,
      ),
      "Check secrets in " + path,
    );
  }
  const sha = createHash("sha1")
    .update("blob " + data.length + "\0")
    .update(data)
    .digest("hex");
  return { path, sha, binary, size: data.length };
}
const before = list().map((path) => inspect(path));
mkdirSync(".local-pg/snapshots", { recursive: true });
const dir = mkdtempSync(".local-pg/snapshots/demo-");
const tree = join(dir, "source");
for (const { path } of before) {
  const to = join(tree, path);
  mkdirSync(dirname(to), { recursive: true });
  copyFileSync(path, to);
}
assert.deepEqual(
  list().map((path) => inspect(path, tree)),
  before,
);
assert.deepEqual(
  list().map((path) => inspect(path)),
  before,
  "Source changed during export, retry",
);
writeFileSync(
  join(dir, "manifest.json"),
  JSON.stringify(before, null, 2) + "\n",
);
console.log(relative(".", dir));
