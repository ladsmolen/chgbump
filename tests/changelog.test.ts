import test from "node:test";
import assert from "node:assert/strict";

import { groupCommits, insertSection, renderEntry, renderSection } from "../src/changelog.ts";
import { dropNoise, parseCommit, parseCommits } from "../src/parse.ts";

const BASE = "# Changelog\n\n## v1.2.0 - 2024-01-08\n\n- old entry\n";

test("parseCommit reads type, scope and summary", () => {
  const commit = parseCommit("feat(auth): rotate ssh keys on login");
  assert.deepEqual(commit, {
    type: "feat",
    scope: "auth",
    summary: "rotate ssh keys on login",
    breaking: false,
  });
});

test("parseCommit flags breaking markers", () => {
  assert.equal(parseCommit("feat!: drop node 18 support")?.breaking, true);
  assert.equal(parseCommit("fix: keep BREAKING CHANGE note")?.breaking, true);
});

test("parseCommit ignores prose and blank lines", () => {
  assert.equal(parseCommit(""), null);
  assert.equal(parseCommit("   "), null);
  assert.equal(parseCommit("just a sentence"), null);
});

test("parseCommits keeps order and skips noise lines", () => {
  const commits = parseCommits("fix: one\n\nnonsense\nfeat: two\n");
  assert.deepEqual(commits.map((commit) => commit.summary), ["one", "two"]);
});

test("dropNoise removes chores but keeps breaking ones", () => {
  const commits = parseCommits("chore(deps): bump shim\nchore!: drop legacy flag\nfix: one\n");
  const kept = dropNoise(commits);
  assert.deepEqual(kept.map((commit) => commit.summary), ["drop legacy flag", "one"]);
});

test("renderEntry adds scope and breaking tag", () => {
  const commit = parseCommit("feat(proxy)!: require tls");
  assert.ok(commit);
  assert.equal(renderEntry(commit), "- **proxy:** require tls **BREAKING**");
});

test("groupCommits follows the canonical order", () => {
  const commits = parseCommits("docs: readme\nfeat: one\nfix: two\nwip: three\n");
  const titles = groupCommits(commits).map((group) => group.title);
  assert.deepEqual(titles, ["Features", "Fixes", "Documentation", "Other"]);
});

test("renderSection emits a dated heading", () => {
  const section = renderSection("v1.3.0", "2024-05-02", parseCommits("feat: one\n"));
  assert.match(section, /^## v1\.3\.0 - 2024-05-02\n/);
  assert.match(section, /### Features/);
});

test("renderSection handles an empty set", () => {
  const section = renderSection("v1.3.0", "2024-05-02", []);
  assert.match(section, /_No notable changes\._/);
});

test("insertSection places the block above the anchor", () => {
  const section = renderSection("v1.3.0", "2024-05-02", parseCommits("feat: one\n"));
  const merged = insertSection(BASE, section, "v1.2.0");
  const index = merged.indexOf("## v1.3.0");
  assert.ok(index > 0);
  assert.ok(index < merged.indexOf("## v1.2.0"));
});

test("insertSection falls back to the file title", () => {
  const section = renderSection("v1.3.0", "2024-05-02", parseCommits("fix: two\n"));
  const merged = insertSection(BASE, section, "v9.9.9");
  assert.ok(merged.indexOf("## v1.3.0") < merged.indexOf("## v1.2.0"));
});

test("insertSection leaves the old entry intact", () => {
  const section = renderSection("v1.3.0", "2024-05-02", []);
  const merged = insertSection(BASE, section, "v1.2.0");
  assert.ok(merged.includes("- old entry"));
});
