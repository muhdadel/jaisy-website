/**
 * GitHub Pages cannot host Route Handlers or cookie-gated admin pages.
 * Park `/api` and `/admin` for the static export, then restore them.
 */
import { spawnSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const root = process.cwd();
const backupRoot = mkdtempSync(join(tmpdir(), "jaisy-pages-"));
const parked = ["api", "admin"].map((name) => ({
  dir: join(root, "src", "app", name),
  backup: join(backupRoot, name),
}));

function park() {
  for (const item of parked) {
    if (!existsSync(item.dir)) continue;
    cpSync(item.dir, item.backup, { recursive: true });
    rmSync(item.dir, { recursive: true, force: true });
  }
}

function restore() {
  for (const item of parked) {
    if (!existsSync(item.backup)) continue;
    rmSync(item.dir, { recursive: true, force: true });
    cpSync(item.backup, item.dir, { recursive: true });
  }
  rmSync(backupRoot, { recursive: true, force: true });
}

let status = 1;
try {
  park();
  const result = spawnSync("npx", ["next", "build"], {
    stdio: "inherit",
    shell: true,
    env: { ...process.env, GITHUB_PAGES: "true", NEXT_PUBLIC_STATIC_EXPORT: "true" },
  });
  status = result.status ?? 1;
} finally {
  restore();
}

if (status !== 0) process.exit(status);

writeFileSync(join(root, "out", ".nojekyll"), "");
