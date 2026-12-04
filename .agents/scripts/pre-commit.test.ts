import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";
import { runPreCommit } from "./pre-commit.ts";

const BIOME = resolve(import.meta.dirname, "../../node_modules/.bin/biome");

test("runPreCommit skips when nothing is staged and checks staged TypeScript files", () => {
  const dir = mkdtempSync(join(tmpdir(), "life-ai-pre-commit-"));
  try {
    execFileSync("git", ["init", "-q"], { cwd: dir });
    assert.equal(runPreCommit(dir, BIOME).status, 0);

    writeFileSync(join(dir, "ok.ts"), "export const answer = 42;\n");
    execFileSync("git", ["add", "ok.ts"], { cwd: dir });
    assert.equal(runPreCommit(dir, BIOME).status, 0);

    writeFileSync(join(dir, "bad.ts"), "export const   bad=1\n");
    execFileSync("git", ["add", "bad.ts"], { cwd: dir });
    const bad = runPreCommit(dir, BIOME);
    assert.notEqual(bad.status, 0);
    assert.match(bad.output, /bad\.ts/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
