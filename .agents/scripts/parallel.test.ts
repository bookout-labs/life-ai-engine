import assert from "node:assert/strict";
import test from "node:test";
import { parseScript, runParallel } from "./parallel.ts";

test("parseScript accepts only npm run script references", () => {
  assert.equal(parseScript("npm run check:lint"), "check:lint");
  assert.equal(parseScript("npm run check:types:mcp"), "check:types:mcp");
  assert.throws(() => parseScript("echo hi"));
  assert.throws(() => parseScript("npm run bad; rm -rf /"));
});

test("runParallel executes all scripts concurrently and preserves failures", async () => {
  const order: string[] = [];
  const results = await runParallel(["npm run a", "npm run b"], async (script) => {
    order.push(script);
    return { script, code: script === "b" ? 1 : 0, output: script === "b" ? "boom" : "ok", ms: 10 };
  });
  assert.deepEqual(order, ["a", "b"]);
  assert.deepEqual(
    results.map(({ script, code }) => ({ script, code })),
    [
      { script: "a", code: 0 },
      { script: "b", code: 1 },
    ],
  );
});
