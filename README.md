# chgbump

`chgbump` reads conventional commit titles, groups them, and writes a dated section
into `CHANGELOG.md`. Single file in, single file out, no dependencies.

```sh
node --experimental-strip-types src/cli.ts CHANGELOG.md \
  --version v1.3.0 --since v1.2.0 --input commits.txt
```

`commits.txt`, one title per line:

```
feat(auth): rotate ssh keys on login
fix(proxy): stop dropping keepalive sockets
perf(parser): skip repeated header scans
feat!: drop node 18 support
```

The section lands above the `v1.2.0` heading:

```markdown
## v1.3.0 - 2024-05-02

### Features

- **auth:** rotate ssh keys on login
- drop node 18 support **BREAKING**

### Fixes

- **proxy:** stop dropping keepalive sockets

### Performance

- **parser:** skip repeated header scans
```

## How it works

`src/parse.ts` matches each line against `type(scope)!: summary`. Anything that does
not match is skipped silently, so pasted `git log` output is fine.

`src/changelog.ts` buckets commits into Features, Fixes, Performance, Refactoring,
Documentation and Other, then splices the rendered block above the `--since` heading.
If that heading is missing the block goes directly under the file title.

## Options

| Flag | Default | Meaning |
| --- | --- | --- |
| `--version` | `unreleased` | heading text for the new section |
| `--since` | none | existing heading to insert above |
| `--date` | today (UTC) | date printed after the version |
| `--input` | stdin | file with one commit title per line |
| `--keep-noise` | off | keep chore, ci, build, test and style entries |
| `--dry-run` | off | print the merged file, write nothing |

Exit codes: `0` written, `1` bad usage, `2` unreadable file.

## Output rules

- Breaking markers (`!` or `BREAKING CHANGE`) always survive the noise filter.
- Empty groups are omitted; an empty section renders `_No notable changes._`.
- The file is rewritten once, so a failed run leaves `CHANGELOG.md` untouched.

## Project layout

```
src/cli.ts         argument parsing and file IO
src/parse.ts       conventional commit line parser
src/changelog.ts   grouping, rendering, insertion
tests/             node:test suites
```

## Development

```sh
node --experimental-strip-types --test tests/*.test.ts
```

Node 22 or newer. TypeScript is stripped, not compiled, so keep the syntax erasable:
no enums, no namespaces, no parameter properties.

## Limits

Anchors are matched by substring, so `v1.2.0` also matches `v1.2.0-rc.1`. Pass the
longer label when both headings exist. License: MIT.
