export type Commit = {
  type: string;
  scope: string | null;
  summary: string;
  breaking: boolean;
};

const HEADER = /^([a-zA-Z]+)(?:\(([^)]+)\))?(!)?:\s+(\S.*)$/;

const NOISE = new Set(["chore", "ci", "build", "test", "style"]);

export function parseCommit(line: string): Commit | null {
  const trimmed = line.trim();
  if (trimmed === "" || trimmed.startsWith("#")) {
    return null;
  }
  const match = HEADER.exec(trimmed);
  if (match === null) {
    return null;
  }
  const breaking = match[3] === "!" || /BREAKING[ -]CHANGE/i.test(trimmed);
  return {
    type: match[1].toLowerCase(),
    scope: match[2] === undefined ? null : match[2].trim(),
    summary: match[4].trim(),
    breaking,
  };
}

export function parseCommits(text: string): Commit[] {
  const commits: Commit[] = [];
  for (const line of text.split(/\r?\n/)) {
    const commit = parseCommit(line);
    if (commit !== null) {
      commits.push(commit);
    }
  }
  return commits;
}

export function isNoise(commit: Commit): boolean {
  return NOISE.has(commit.type) && !commit.breaking;
}

export function dropNoise(commits: Commit[]): Commit[] {
  return commits.filter((commit) => !isNoise(commit));
}
