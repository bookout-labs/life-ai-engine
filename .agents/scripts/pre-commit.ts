// Runs the repository's pinned Biome binary on staged files before commit.

import { execFileSync, spawnSync } from "node:child_process";
import { resolve } from "node:path";

export function runPreCommit(cwd: string = process.cwd(), biomeBin?: string): { status: number; output: string } {
  const staged = execFileSync("git", ["diff", "--cached", "--name-only", "--diff-filter=ACMR"], {
    cwd,
    encoding: "utf8",
  })
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  if (!staged.length) return { status: 0, output: "" };

  const bin = biomeBin ?? resolve(import.meta.dirname, "../../node_modules/.bin/biome");
  const result = spawnSync(bin, ["check", "--staged", "--no-errors-on-unmatched"], {
    cwd,
    encoding: "utf8",
  });
  return {
    status: result.status ?? 1,
    output: `${result.stdout ?? ""}${result.stderr ?? ""}`,
  };
}

if (import.meta.main) {
  const { status, output } = runPreCommit();
  if (output) process.stderr.write(output);
  process.exitCode = status;
}
