import type { Commit } from "./parse.ts";

export type Group = {
  type: string;
  title: string;
};

export const GROUPS: Group[] = [
  { type: "feat", title: "Features" },
  { type: "fix", title: "Fixes" },
  { type: "perf", title: "Performance" },
  { type: "refactor", title: "Refactoring" },
  { type: "docs", title: "Documentation" },
];

const OTHER: Group = { type: "other", title: "Other" };

export function renderEntry(commit: Commit): string {
  const scope = commit.scope === null ? "" : `**${commit.scope}:** `;
  const bang = commit.breaking ? " **BREAKING**" : "";
  return `- ${scope}${commit.summary}${bang}`;
}

export function groupCommits(commits: Commit[]): Array<{ title: string; entries: string[] }> {
  const buckets = new Map<string, string[]>();
  for (const group of [...GROUPS, OTHER]) {
    buckets.set(group.type, []);
  }
  for (const commit of commits) {
    const known = GROUPS.some((group) => group.type === commit.type);
    const key = known ? commit.type : OTHER.type;
    const bucket = buckets.get(key);
    if (bucket !== undefined) {
      bucket.push(renderEntry(commit));
    }
  }
  const result: Array<{ title: string; entries: string[] }> = [];
  for (const group of [...GROUPS, OTHER]) {
    const entries = buckets.get(group.type) ?? [];
    if (entries.length > 0) {
      result.push({ title: group.title, entries });
    }
  }
  return result;
}

export function renderSection(version: string, date: string, commits: Commit[]): string {
  const lines: string[] = [`## ${version} - ${date}`, ""];
  const groups = groupCommits(commits);
  if (groups.length === 0) {
    lines.push("_No notable changes._", "");
  }
  for (const group of groups) {
    lines.push(`### ${group.title}`, "");
    for (const entry of group.entries) {
      lines.push(entry);
    }
    lines.push("");
  }
  return `${lines.join("\n").replace(/\n+$/, "")}\n`;
}

export function insertSection(changelog: string, section: string, anchor: string | null): string {
  const lines = changelog.split(/\r?\n/);
  let index = -1;
  if (anchor !== null) {
    const needle = anchor.replace(/^v/, "");
    index = lines.findIndex((line) => line.startsWith("## ") && line.includes(needle));
  }
  if (index < 0) {
    const title = lines.findIndex((line) => line.startsWith("# "));
    index = title >= 0 ? title + 1 : 0;
  }
  const head = lines.slice(0, index);
  const tail = lines.slice(index);
  while (head.length > 0 && head[head.length - 1].trim() === "") {
    head.pop();
  }
  while (tail.length > 0 && tail[0].trim() === "") {
    tail.shift();
  }
  const block = section.replace(/\n+$/, "").split("\n");
  const merged = [...head, "", ...block, "", ...tail].join("\n");
  return `${merged.replace(/\n{3,}/g, "\n\n").trimEnd()}\n`;
}
