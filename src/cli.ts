import { readFileSync, writeFileSync } from "node:fs";

import { insertSection, renderSection } from "./changelog.ts";
import { dropNoise, parseCommits } from "./parse.ts";

export type Options = {
  changelog: string;
  version: string;
  since: string | null;
  date: string;
  input: string | null;
  dryRun: boolean;
  keepNoise: boolean;
};

export const USAGE = [
  "usage: chgbump CHANGELOG.md [options]",
  "",
  "  --version <label>  heading text for the new section (default: unreleased)",
  "  --since <heading>  insert above this existing heading",
  "  --date <iso>       date shown in the heading (default: today, UTC)",
  "  --input <path>     read commit titles from a file instead of stdin",
  "  --keep-noise       keep chore, ci, build, test and style entries",
  "  --dry-run          print the merged file instead of writing it",
].join("\n");

export function todayUtc(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

function takeValue(argv: string[], index: number, flag: string): string {
  const value = argv[index + 1];
  if (value === undefined || value.startsWith("--")) {
    throw new Error(`${flag} needs a value`);
  }
  return value;
}

export function parseArgs(argv: string[]): Options {
  const options: Options = {
    changelog: "",
    version: "unreleased",
    since: null,
    date: todayUtc(),
    input: null,
    dryRun: false,
    keepNoise: false,
  };
  const paths: string[] = [];
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--dry-run") {
      options.dryRun = true;
    } else if (arg === "--keep-noise") {
      options.keepNoise = true;
    } else if (arg === "--version") {
      options.version = takeValue(argv, index, arg);
      index += 1;
    } else if (arg === "--since") {
      options.since = takeValue(argv, index, arg);
      index += 1;
    } else if (arg === "--date") {
      options.date = takeValue(argv, index, arg);
      index += 1;
    } else if (arg === "--input") {
      options.input = takeValue(argv, index, arg);
      index += 1;
    } else if (arg.startsWith("--")) {
      throw new Error(`unknown flag: ${arg}`);
    } else {
      paths.push(arg);
    }
  }
  if (paths.length !== 1) {
    throw new Error("expected exactly one changelog path");
  }
  options.changelog = paths[0];
  return options;
}

export function main(argv: string[]): number {
  let options: Options;
  try {
    options = parseArgs(argv);
  } catch (error) {
    process.stderr.write(`chgbump: ${(error as Error).message}\n\n${USAGE}\n`);
    return 1;
  }

  let changelog: string;
  let input: string;
  try {
    changelog = readFileSync(options.changelog, "utf8");
    input = options.input === null
      ? readFileSync(0, "utf8")
      : readFileSync(options.input, "utf8");
  } catch (error) {
    process.stderr.write(`chgbump: cannot read input: ${(error as Error).message}\n`);
    return 2;
  }

  const parsed = parseCommits(input);
  const commits = options.keepNoise ? parsed : dropNoise(parsed);
  const section = renderSection(options.version, options.date, commits);
  const updated = insertSection(changelog, section, options.since);

  if (options.dryRun) {
    process.stdout.write(updated);
    return 0;
  }

  writeFileSync(options.changelog, updated);
  process.stdout.write(`chgbump: wrote ${commits.length} entries to ${options.changelog}\n`);
  return 0;
}

if ((process.argv[1] ?? "").endsWith("cli.ts")) {
  process.exitCode = main(process.argv.slice(2));
}
