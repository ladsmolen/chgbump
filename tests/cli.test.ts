import test from "node:test";
import assert from "node:assert/strict";

import { parseArgs } from "../src/cli.ts";

test("parseArgs fills defaults", () => {
  const options = parseArgs(["CHANGELOG.md"]);
  assert.equal(options.version, "unreleased");
  assert.equal(options.since, null);
  assert.equal(options.input, null);
  assert.equal(options.dryRun, false);
  assert.equal(options.keepNoise, false);
});

test("parseArgs reads flag values", () => {
  const options = parseArgs([
    "--version", "v2.0.0",
    "--since", "v1.9.0",
    "--date", "2024-05-02",
    "--input", "commits.txt",
    "CHANGELOG.md",
  ]);
  assert.equal(options.version, "v2.0.0");
  assert.equal(options.since, "v1.9.0");
  assert.equal(options.date, "2024-05-02");
  assert.equal(options.input, "commits.txt");
  assert.equal(options.changelog, "CHANGELOG.md");
});

test("parseArgs rejects unknown flags", () => {
  assert.throws(() => parseArgs(["--nope", "CHANGELOG.md"]), /unknown flag/);
});

test("parseArgs requires one path", () => {
  assert.throws(() => parseArgs([]), /exactly one changelog path/);
});
