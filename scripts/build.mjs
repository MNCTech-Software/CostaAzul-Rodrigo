import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const rootDir = process.cwd();
const isGithubActions = process.env.GITHUB_ACTIONS === "true";
const apiDir = path.join(rootDir, "src", "app", "api");
const stashRoot = path.join(rootDir, ".next-static-stash");
const stashedApiDir = path.join(stashRoot, "api");
const nextTypesDir = path.join(rootDir, ".next", "types");
const outDir = path.join(rootDir, "out");

function runCommand(command, args) {
  const result = spawnSync(command, args, {
    cwd: rootDir,
    stdio: "inherit",
    shell: process.platform === "win32",
    env: process.env,
  });

  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

let apiStashed = false;

try {
  // Em build estático (GitHub Pages), rotas dinâmicas em src/app/api não são suportadas por `output: "export"`.
  // Movemos temporariamente src/app/api fora de src/app durante o build e restauramos ao final.
  if (isGithubActions && fs.existsSync(apiDir)) {
    fs.mkdirSync(stashRoot, { recursive: true });
    if (fs.existsSync(stashedApiDir)) {
      fs.rmSync(stashedApiDir, { recursive: true, force: true });
    }
    fs.renameSync(apiDir, stashedApiDir);
    apiStashed = true;
  }

  // Limpa tipos gerados anteriormente pelo Next para evitar referências obsoletas entre builds full-stack e static export.
  if (fs.existsSync(nextTypesDir)) {
    fs.rmSync(nextTypesDir, { recursive: true, force: true });
  }

  runCommand("npx", ["prisma", "generate"]);
  runCommand("npx", ["next", "build"]);

  if (isGithubActions && fs.existsSync(outDir)) {
    fs.writeFileSync(path.join(outDir, ".nojekyll"), "");
  }
} finally {
  if (apiStashed && fs.existsSync(stashedApiDir)) {
    fs.renameSync(stashedApiDir, apiDir);
    fs.rmSync(stashRoot, { recursive: true, force: true });
  }
}
