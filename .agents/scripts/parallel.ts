// Runs independent npm check scripts concurrently and fails closed if any script exits non-zero.

import { spawn } from "node:child_process";

const SPEC = /^npm run ([\w:-]+)$/;

export type StepResult = {
  script: string;
  code: number;
  output: string;
  ms: number;
};

export function parseScript(spec: string): string {
  const match = SPEC.exec(spec.trim());
  const script = match?.[1];
  if (!script) throw new Error(`Expected "npm run <script>", got: ${spec}`);
  return script;
}

function runScript(script: string): Promise<StepResult> {
  const started = performance.now();
  return new Promise((resolve) => {
    const child = spawn("npm", ["run", "--silent", script], {
      env: process.env,
      stdio: ["ignore", "pipe", "pipe"],
    });
    const chunks: Buffer[] = [];
    child.stdout.on("data", (chunk: Buffer) => chunks.push(chunk));
    child.stderr.on("data", (chunk: Buffer) => chunks.push(chunk));
    child.on("error", (error) => {
      resolve({
        script,
        code: 1,
        output: `${Buffer.concat(chunks).toString("utf8")}\n${error.message}`,
        ms: Math.round(performance.now() - started),
      });
    });
    child.on("close", (code, signal) => {
      const output = Buffer.concat(chunks).toString("utf8");
      const status = code ?? (signal ? 1 : 0);
      resolve({
        script,
        code: status,
        output: signal ? `${output}\nTerminated by ${signal}` : output,
        ms: Math.round(performance.now() - started),
      });
    });
  });
}

export async function runParallel(
  specs: string[],
  runner: (script: string) => Promise<StepResult> = runScript,
): Promise<StepResult[]> {
  if (!specs.length) throw new Error("Expected at least one npm script.");
  const scripts = specs.map(parseScript);
  return Promise.all(scripts.map((script) => runner(script)));
}

if (import.meta.main) {
  const results = await runParallel(process.argv.slice(2));
  let failed = false;
  for (const result of results) {
    const label = result.code === 0 ? "PASS" : "FAIL";
    console.log(`${label} ${result.script} (${(result.ms / 1000).toFixed(2)}s)`);
    if (result.code !== 0) {
      failed = true;
      if (result.output.trim()) console.error(result.output.trimEnd());
    }
  }
  if (failed) process.exitCode = 1;
}
